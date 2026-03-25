/**
 * tools/data-product-tools.ts
 *
 * Mastra tools for Data Product operations:
 *  - Publish the Data Product descriptor to the data space
 *  - Negotiate access (contractual workflow)
 *  - Evaluate ODRL policies
 *  - Inspect Data Product metadata (ports, contracts, policies)
 */

import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import {
  buildSolarisProvenceDataProduct,
  requestAccess,
  sendOffer,
  acceptOffer,
  finalizeAgreement,
  verifyAndTransfer,
  evaluatePolicy,
} from "../data-product/index.js";
import type {
  DataProductDescriptor,
  ContractNegotiation,
  ConsumerContext,
} from "../data-product/index.js";

// ---------------------------------------------------------------------------
// In-memory store for PoC (would be Pontus-X catalog + on-chain in production)
// ---------------------------------------------------------------------------

const dataProducts = new Map<string, DataProductDescriptor>();
const negotiations = new Map<string, ContractNegotiation>();

// ---------------------------------------------------------------------------
// Tool: Publish Data Product Descriptor
// ---------------------------------------------------------------------------

export const publishDataProduct = createTool({
  id: "publish-data-product",
  description: `Publish a Data Product descriptor to the Gaia-X data space.

This registers the full Data Product — with all output ports, ODRL policies,
data contracts (SLAs, quality rules, retention), and Gaia-X Self-Description —
in the catalog. Other agents can then discover, negotiate access, and consume
individual datasets (output ports).

Currently supports the Solaris Provence solar farm Data Product.`,

  inputSchema: z.object({
    ownerDid: z
      .string()
      .describe("DID of the Data Product owner (the Project agent)"),
  }),

  outputSchema: z.object({
    dataProductId: z.string(),
    name: z.string(),
    outputPortCount: z.number(),
    ports: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        pricingModel: z.string(),
        priceEuroe: z.number(),
        license: z.string(),
        policyCount: z.number(),
      })
    ),
    selfDescriptionType: z.string(),
    status: z.string(),
  }),

  execute: async ({ context: { ownerDid } }) => {
    const dp = buildSolarisProvenceDataProduct(ownerDid);
    dataProducts.set(dp.id, dp);

    return {
      dataProductId: dp.id,
      name: dp.info.name,
      outputPortCount: dp.outputPorts.length,
      ports: dp.outputPorts.map((p) => ({
        id: p.id,
        name: p.name,
        pricingModel: p.pricing.model,
        priceEuroe: p.pricing.priceEuroe,
        license: p.contract.license,
        policyCount: p.policies.length,
      })),
      selfDescriptionType: dp.selfDescription["@type"],
      status: "published",
    };
  },
});

// ---------------------------------------------------------------------------
// Tool: Inspect Data Product
// ---------------------------------------------------------------------------

export const inspectDataProduct = createTool({
  id: "inspect-data-product",
  description: `Inspect a Data Product's metadata: output ports, data contracts, ODRL policies, SLAs, and Gaia-X Self-Description.

Use this to understand what datasets are available, who can access them,
under what terms, and at what price.`,

  inputSchema: z.object({
    dataProductId: z.string().describe("ID of the Data Product to inspect"),
    detail: z
      .enum(["summary", "ports", "policies", "contracts", "self-description", "lineage"])
      .default("summary")
      .describe("Level of detail to return"),
  }),

  outputSchema: z.any(),

  execute: async ({ context: { dataProductId, detail } }) => {
    const dp = dataProducts.get(dataProductId);
    if (!dp) {
      return { error: `Data Product ${dataProductId} not found` };
    }

    switch (detail) {
      case "summary":
        return {
          id: dp.id,
          name: dp.info.name,
          domain: dp.info.domain,
          owner: dp.owner.legalName,
          ownerDid: dp.owner.did,
          version: dp.info.version,
          outputPorts: dp.outputPorts.map((p) => ({
            id: p.id,
            name: p.name,
            pricing: `${p.pricing.model} (${p.pricing.priceEuroe} EUROe)`,
            license: p.contract.license,
          })),
          inputPorts: dp.inputPorts.map((p) => ({
            id: p.id,
            name: p.name,
            source: p.sourceDid,
          })),
          globalPolicies: dp.globalPolicies,
        };

      case "ports":
        return {
          outputPorts: dp.outputPorts.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            pricing: p.pricing,
            schema: p.schema,
          })),
        };

      case "policies":
        return {
          outputPorts: dp.outputPorts.map((p) => ({
            portId: p.id,
            portName: p.name,
            policies: p.policies.map((pol) => ({
              uid: pol.uid,
              type: pol["@type"],
              permissions: pol.permission.map((perm) => ({
                action: perm.action,
                constraints: perm.constraint,
                duties: perm.duty,
              })),
              prohibitions: pol.prohibition.map((pr) => ({
                action: pr.action,
                constraints: pr.constraint,
              })),
              obligations: pol.obligation.map((ob) => ({
                action: ob.action,
                constraints: ob.constraint,
              })),
            })),
          })),
        };

      case "contracts":
        return {
          outputPorts: dp.outputPorts.map((p) => ({
            portId: p.id,
            portName: p.name,
            contract: p.contract,
          })),
        };

      case "self-description":
        return dp.selfDescription;

      case "lineage":
        return {
          inputPorts: dp.inputPorts,
          lineage: dp.observability.lineage,
          slos: dp.observability.slos,
        };

      default:
        return { error: `Unknown detail level: ${detail}` };
    }
  },
});

// ---------------------------------------------------------------------------
// Tool: Negotiate Access (contractual workflow)
// ---------------------------------------------------------------------------

export const negotiateAccess = createTool({
  id: "negotiate-access",
  description: `Negotiate access to a Data Product output port.

Implements the Gaia-X / IDSA contract negotiation lifecycle:
  Request → Offer → Accept → Agree → Verify → Transfer

The consumer requests access, the provider evaluates their credentials
and sends an ODRL Offer, the consumer accepts, both sign the Agreement,
credentials and payment are verified, and data access is granted.`,

  inputSchema: z.object({
    dataProductId: z.string().describe("ID of the Data Product"),
    outputPortId: z.string().describe("ID of the output port to access"),
    consumerDid: z.string().describe("DID of the consuming agent"),
    consumerRoles: z
      .array(z.string())
      .describe("Roles of the consumer (e.g. ['regulator'], ['investor'])"),
    hasNda: z
      .boolean()
      .default(false)
      .describe("Whether the consumer has signed an NDA"),
    paymentCapable: z
      .boolean()
      .default(true)
      .describe("Whether the consumer can make X402 payments"),
  }),

  outputSchema: z.object({
    negotiationId: z.string(),
    state: z.string(),
    policyEvaluation: z.object({
      satisfied: z.boolean(),
      results: z.array(z.any()),
    }),
    agreement: z.any().optional(),
    accessGranted: z.boolean(),
    paymentRequired: z.boolean(),
    priceEuroe: z.number(),
    status: z.string(),
  }),

  execute: async ({
    context: {
      dataProductId,
      outputPortId,
      consumerDid,
      consumerRoles,
      hasNda,
      paymentCapable,
    },
  }) => {
    const dp = dataProducts.get(dataProductId);
    if (!dp) {
      return {
        negotiationId: "",
        state: "FAILED",
        policyEvaluation: { satisfied: false, results: [] },
        accessGranted: false,
        paymentRequired: false,
        priceEuroe: 0,
        status: `Data Product ${dataProductId} not found`,
      };
    }

    const port = dp.outputPorts.find((p) => p.id === outputPortId);
    if (!port) {
      return {
        negotiationId: "",
        state: "FAILED",
        policyEvaluation: { satisfied: false, results: [] },
        accessGranted: false,
        paymentRequired: false,
        priceEuroe: 0,
        status: `Output port ${outputPortId} not found`,
      };
    }

    // Step 1: Request access
    let negotiation = requestAccess(dp, outputPortId, consumerDid);

    // Step 2: Provider evaluates and sends offer
    negotiation = sendOffer(negotiation, port);

    // Step 3: Evaluate ODRL policy against consumer context
    const consumerCtx: ConsumerContext = {
      did: consumerDid,
      roles: consumerRoles,
      credentials: ["GaiaXParticipantCredential"],
      country: "FR",
      hasNda,
      paymentCapable,
    };

    // Try each policy (some ports have multiple — e.g., free for regulators, paid for others)
    let policyResult = evaluatePolicy(port.policies[0], consumerCtx);
    if (!policyResult.satisfied && port.policies.length > 1) {
      for (let i = 1; i < port.policies.length; i++) {
        const alt = evaluatePolicy(port.policies[i], consumerCtx);
        if (alt.satisfied) {
          policyResult = alt;
          break;
        }
      }
    }

    if (!policyResult.satisfied) {
      return {
        negotiationId: negotiation.negotiationId,
        state: "DECLINED",
        policyEvaluation: {
          satisfied: false,
          results: policyResult.constraintResults,
        },
        accessGranted: false,
        paymentRequired: port.pricing.priceEuroe > 0,
        priceEuroe: port.pricing.priceEuroe,
        status: "Access denied: consumer does not meet ODRL policy constraints",
      };
    }

    // Step 4: Consumer accepts
    negotiation = acceptOffer(negotiation);

    // Step 5: Finalize agreement
    negotiation = finalizeAgreement(
      negotiation,
      `vc:provider-sig:${Date.now()}`,
      `vc:consumer-sig:${Date.now()}`
    );

    // Step 6: Verify and transfer
    const paymentRequired = port.pricing.priceEuroe > 0;
    const paymentProof = paymentRequired
      ? {
          txHash: `0x${Date.now().toString(16).padStart(64, "0")}`,
          paymentId: `pay:${Date.now()}`,
        }
      : undefined;

    negotiation = verifyAndTransfer(negotiation, true, paymentProof);

    // Store negotiation
    negotiations.set(negotiation.negotiationId, negotiation);

    return {
      negotiationId: negotiation.negotiationId,
      state: negotiation.state,
      policyEvaluation: {
        satisfied: true,
        results: policyResult.constraintResults,
      },
      agreement: negotiation.agreement
        ? {
            agreementId: negotiation.agreement.agreementId,
            effectiveDate: negotiation.agreement.effectiveDate,
            expiryDate: negotiation.agreement.expiryDate,
            policyType: negotiation.agreement.policy["@type"],
          }
        : undefined,
      accessGranted: true,
      paymentRequired,
      priceEuroe: port.pricing.priceEuroe,
      status: paymentRequired
        ? `Access granted. Payment of ${port.pricing.priceEuroe} EUROe processed.`
        : "Access granted (free tier).",
    };
  },
});

// ---------------------------------------------------------------------------
// Tool: List Active Contracts
// ---------------------------------------------------------------------------

export const listContracts = createTool({
  id: "list-contracts",
  description:
    "List all active contract negotiations for a given Data Product or consumer.",

  inputSchema: z.object({
    filterBy: z.enum(["dataProduct", "consumer"]).default("dataProduct"),
    filterValue: z.string().describe("Data Product ID or consumer DID to filter by"),
  }),

  outputSchema: z.object({
    contracts: z.array(
      z.object({
        negotiationId: z.string(),
        state: z.string(),
        dataProductId: z.string(),
        outputPortId: z.string(),
        consumerDid: z.string(),
        agreementId: z.string().optional(),
      })
    ),
    count: z.number(),
  }),

  execute: async ({ context: { filterBy, filterValue } }) => {
    const results = [...negotiations.values()].filter((n) =>
      filterBy === "dataProduct"
        ? n.dataProductId === filterValue
        : n.consumerDid === filterValue
    );

    return {
      contracts: results.map((n) => ({
        negotiationId: n.negotiationId,
        state: n.state,
        dataProductId: n.dataProductId,
        outputPortId: n.outputPortId,
        consumerDid: n.consumerDid,
        agreementId: n.agreement?.agreementId,
      })),
      count: results.length,
    };
  },
});
