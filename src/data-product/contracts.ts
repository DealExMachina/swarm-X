/**
 * data-product/contracts.ts
 *
 * Contractual Workflow Engine for Data Product access.
 *
 * Implements the Gaia-X / IDSA contract negotiation lifecycle:
 *
 *   Discovery → Negotiation → Agreement → Transfer → Enforcement → Audit
 *
 * Each step is anchored to:
 *  - ODRL policies (what's allowed)
 *  - Verifiable Credentials (who's trusted)
 *  - X402 payments (how it's paid)
 *  - Pontus-X assets (where data lives)
 *
 * References:
 *  - IDSA Data Space Protocol: Contract Negotiation Protocol
 *  - Gaia-X Trust Framework: Policy Rules
 *  - ODRL 2.2: https://www.w3.org/TR/odrl-model/
 */

import type {
  OdrlPolicy,
  OdrlConstraint,
  OutputPort,
  DataProductDescriptor,
} from "./descriptor.js";

// ---------------------------------------------------------------------------
// Contract Negotiation States (IDSA DSP compatible)
// ---------------------------------------------------------------------------

export type ContractState =
  | "REQUESTED"    // Consumer requests access
  | "OFFERED"      // Provider sends offer (ODRL Offer)
  | "ACCEPTED"     // Consumer accepts the offer
  | "AGREED"       // Both parties agree — Agreement signed
  | "VERIFIED"     // Credentials verified, payment confirmed
  | "TRANSFERRED"  // Data access granted
  | "COMPLETED"    // Transfer completed successfully
  | "TERMINATED"   // Contract terminated (expired, violated, or withdrawn)
  | "DECLINED";    // Offer declined by consumer

// ---------------------------------------------------------------------------
// Contract Negotiation Record
// ---------------------------------------------------------------------------

export interface ContractNegotiation {
  /** Unique negotiation ID */
  negotiationId: string;
  /** Current state */
  state: ContractState;
  /** Data Product ID */
  dataProductId: string;
  /** Output port being negotiated */
  outputPortId: string;
  /** Provider DID (Data Product owner) */
  providerDid: string;
  /** Consumer DID */
  consumerDid: string;
  /** The ODRL policy being negotiated */
  offer: OdrlPolicy;
  /** The finalized agreement (once AGREED) */
  agreement?: ContractAgreement;
  /** Timestamps */
  timestamps: NegotiationTimestamps;
  /** Audit trail */
  events: ContractEvent[];
}

export interface NegotiationTimestamps {
  requested: string;
  offered?: string;
  accepted?: string;
  agreed?: string;
  verified?: string;
  transferred?: string;
  completed?: string;
  terminated?: string;
}

export interface ContractEvent {
  timestamp: string;
  state: ContractState;
  actor: string;
  action: string;
  details?: string;
}

// ---------------------------------------------------------------------------
// Contract Agreement (signed by both parties)
// ---------------------------------------------------------------------------

export interface ContractAgreement {
  /** Agreement ID */
  agreementId: string;
  /** The ODRL Agreement policy (type: "Agreement") */
  policy: OdrlPolicy;
  /** Provider signature (VC JWT) */
  providerSignature: string;
  /** Consumer signature (VC JWT) */
  consumerSignature: string;
  /** Effective date (ISO 8601) */
  effectiveDate: string;
  /** Expiry date (ISO 8601) */
  expiryDate: string;
  /** Payment details (if applicable) */
  payment?: PaymentTerms;
}

export interface PaymentTerms {
  /** Amount in EUROe */
  amount: number;
  /** Payment model */
  model: "one-time" | "per-access" | "subscription";
  /** X402 payment ID (once paid) */
  paymentId?: string;
  /** Transaction hash (once paid) */
  txHash?: string;
}

// ---------------------------------------------------------------------------
// Contract Negotiation Engine
// ---------------------------------------------------------------------------

/**
 * Create a new contract negotiation request.
 * Consumer → Provider: "I want access to this output port"
 */
export function requestAccess(
  dataProduct: DataProductDescriptor,
  outputPortId: string,
  consumerDid: string
): ContractNegotiation {
  const port = dataProduct.outputPorts.find((p) => p.id === outputPortId);
  if (!port) {
    throw new Error(`Output port ${outputPortId} not found in Data Product ${dataProduct.id}`);
  }

  const negotiationId = `urn:negotiation:${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  return {
    negotiationId,
    state: "REQUESTED",
    dataProductId: dataProduct.id,
    outputPortId,
    providerDid: dataProduct.owner.did,
    consumerDid,
    offer: port.policies[0] ?? buildDefaultOffer(port, dataProduct.owner.did),
    timestamps: { requested: now },
    events: [
      {
        timestamp: now,
        state: "REQUESTED",
        actor: consumerDid,
        action: "request_access",
        details: `Consumer requests access to port "${port.name}"`,
      },
    ],
  };
}

/**
 * Provider evaluates the request and sends an offer.
 * Provider → Consumer: "Here are the terms (ODRL Offer)"
 */
export function sendOffer(
  negotiation: ContractNegotiation,
  port: OutputPort
): ContractNegotiation {
  const now = new Date().toISOString();
  const offer = buildOdrlOffer(port, negotiation.providerDid, negotiation.consumerDid);

  return {
    ...negotiation,
    state: "OFFERED",
    offer,
    timestamps: { ...negotiation.timestamps, offered: now },
    events: [
      ...negotiation.events,
      {
        timestamp: now,
        state: "OFFERED",
        actor: negotiation.providerDid,
        action: "send_offer",
        details: `Provider sends ODRL Offer for port "${port.name}"`,
      },
    ],
  };
}

/**
 * Consumer accepts the offer.
 */
export function acceptOffer(negotiation: ContractNegotiation): ContractNegotiation {
  if (negotiation.state !== "OFFERED") {
    throw new Error(`Cannot accept: negotiation is in state ${negotiation.state}`);
  }

  const now = new Date().toISOString();
  return {
    ...negotiation,
    state: "ACCEPTED",
    timestamps: { ...negotiation.timestamps, accepted: now },
    events: [
      ...negotiation.events,
      {
        timestamp: now,
        state: "ACCEPTED",
        actor: negotiation.consumerDid,
        action: "accept_offer",
      },
    ],
  };
}

/**
 * Finalize the agreement — both parties sign.
 */
export function finalizeAgreement(
  negotiation: ContractNegotiation,
  providerSignature: string,
  consumerSignature: string,
  durationDays: number = 365
): ContractNegotiation {
  if (negotiation.state !== "ACCEPTED") {
    throw new Error(`Cannot finalize: negotiation is in state ${negotiation.state}`);
  }

  const now = new Date().toISOString();
  const expiry = new Date(Date.now() + durationDays * 86400000).toISOString();

  // Convert ODRL Offer → ODRL Agreement
  const agreementPolicy: OdrlPolicy = {
    ...negotiation.offer,
    "@type": "Agreement",
    uid: `urn:agreement:${crypto.randomUUID()}`,
  };

  const agreement: ContractAgreement = {
    agreementId: agreementPolicy.uid,
    policy: agreementPolicy,
    providerSignature,
    consumerSignature,
    effectiveDate: now,
    expiryDate: expiry,
  };

  return {
    ...negotiation,
    state: "AGREED",
    agreement,
    timestamps: { ...negotiation.timestamps, agreed: now },
    events: [
      ...negotiation.events,
      {
        timestamp: now,
        state: "AGREED",
        actor: "both",
        action: "sign_agreement",
        details: `Agreement ${agreementPolicy.uid} signed by both parties`,
      },
    ],
  };
}

/**
 * Verify credentials and payment before granting access.
 */
export function verifyAndTransfer(
  negotiation: ContractNegotiation,
  credentialValid: boolean,
  paymentProof?: { txHash: string; paymentId: string }
): ContractNegotiation {
  if (negotiation.state !== "AGREED") {
    throw new Error(`Cannot verify: negotiation is in state ${negotiation.state}`);
  }

  if (!credentialValid) {
    return terminateNegotiation(negotiation, "Credential verification failed");
  }

  const now = new Date().toISOString();

  // Update payment terms if payment was made
  const agreement = negotiation.agreement
    ? {
        ...negotiation.agreement,
        payment: negotiation.agreement.payment
          ? {
              ...negotiation.agreement.payment,
              paymentId: paymentProof?.paymentId,
              txHash: paymentProof?.txHash as `0x${string}`,
            }
          : undefined,
      }
    : undefined;

  return {
    ...negotiation,
    state: "TRANSFERRED",
    agreement,
    timestamps: {
      ...negotiation.timestamps,
      verified: now,
      transferred: now,
    },
    events: [
      ...negotiation.events,
      {
        timestamp: now,
        state: "VERIFIED",
        actor: negotiation.providerDid,
        action: "verify_credentials",
        details: "Consumer credentials verified",
      },
      {
        timestamp: now,
        state: "TRANSFERRED",
        actor: negotiation.providerDid,
        action: "grant_access",
        details: paymentProof
          ? `Access granted. Payment: ${paymentProof.txHash}`
          : "Access granted (free tier)",
      },
    ],
  };
}

/**
 * Terminate a negotiation (decline, expire, or policy violation).
 */
export function terminateNegotiation(
  negotiation: ContractNegotiation,
  reason: string
): ContractNegotiation {
  const now = new Date().toISOString();
  return {
    ...negotiation,
    state: "TERMINATED",
    timestamps: { ...negotiation.timestamps, terminated: now },
    events: [
      ...negotiation.events,
      {
        timestamp: now,
        state: "TERMINATED",
        actor: "system",
        action: "terminate",
        details: reason,
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Policy Evaluation
// ---------------------------------------------------------------------------

/**
 * Evaluate whether a consumer meets all constraints in a policy.
 */
export function evaluatePolicy(
  policy: OdrlPolicy,
  consumerContext: ConsumerContext
): PolicyEvaluation {
  const results: ConstraintResult[] = [];
  let allSatisfied = true;

  for (const permission of policy.permission) {
    for (const constraint of permission.constraint) {
      const result = evaluateConstraint(constraint, consumerContext);
      results.push(result);
      if (!result.satisfied) allSatisfied = false;
    }
  }

  return {
    policyUid: policy.uid,
    satisfied: allSatisfied,
    constraintResults: results,
    evaluatedAt: new Date().toISOString(),
  };
}

export interface ConsumerContext {
  did: string;
  roles: string[];
  credentials: string[];
  country: string;
  hasNda: boolean;
  paymentCapable: boolean;
}

export interface PolicyEvaluation {
  policyUid: string;
  satisfied: boolean;
  constraintResults: ConstraintResult[];
  evaluatedAt: string;
}

export interface ConstraintResult {
  constraint: OdrlConstraint;
  satisfied: boolean;
  reason?: string;
}

function evaluateConstraint(
  constraint: OdrlConstraint,
  ctx: ConsumerContext
): ConstraintResult {
  const { leftOperand, operator, rightOperand } = constraint;

  switch (leftOperand) {
    case "gx:participant.role":
      return {
        constraint,
        satisfied: operator === "isAnyOf"
          ? ctx.roles.some((r) => String(rightOperand).split(",").includes(r))
          : ctx.roles.includes(String(rightOperand)),
        reason: `Consumer roles: [${ctx.roles.join(", ")}]`,
      };

    case "gx:participant.credential":
      return {
        constraint,
        satisfied: ctx.credentials.includes(String(rightOperand)),
        reason: `Consumer credentials checked`,
      };

    case "gx:participant.country":
      return {
        constraint,
        satisfied: operator === "eq"
          ? ctx.country === String(rightOperand)
          : operator === "isAnyOf"
            ? String(rightOperand).split(",").includes(ctx.country)
            : false,
        reason: `Consumer country: ${ctx.country}`,
      };

    case "gx:nda.signed":
      return {
        constraint,
        satisfied: ctx.hasNda === Boolean(rightOperand),
        reason: ctx.hasNda ? "NDA signed" : "NDA not signed",
      };

    case "odrl:payAmount":
      return {
        constraint,
        satisfied: ctx.paymentCapable,
        reason: `Payment of ${rightOperand} EUROe required`,
      };

    default:
      return {
        constraint,
        satisfied: false,
        reason: `Unknown constraint: ${leftOperand}`,
      };
  }
}

// ---------------------------------------------------------------------------
// ODRL Policy Builders
// ---------------------------------------------------------------------------

function buildDefaultOffer(port: OutputPort, providerDid: string): OdrlPolicy {
  return {
    uid: `urn:policy:${port.id}:default`,
    "@context": "http://www.w3.org/ns/odrl.jsonld",
    "@type": "Set",
    profile: "https://w3id.org/gaia-x/odrl-profile",
    permission: [
      {
        action: "odrl:read",
        target: port.assetDid ?? port.id,
        assigner: providerDid,
        constraint: [],
        duty: [],
      },
    ],
    prohibition: [],
    obligation: [],
  };
}

function buildOdrlOffer(
  port: OutputPort,
  providerDid: string,
  consumerDid: string
): OdrlPolicy {
  const permissions = port.policies[0]?.permission ?? [];

  // Bind the offer to the specific consumer
  const boundPermissions = permissions.map((p) => ({
    ...p,
    assignee: consumerDid,
    assigner: providerDid,
    target: port.assetDid ?? port.id,
  }));

  return {
    uid: `urn:offer:${port.id}:${Date.now()}`,
    "@context": "http://www.w3.org/ns/odrl.jsonld",
    "@type": "Offer",
    profile: "https://w3id.org/gaia-x/odrl-profile",
    permission: boundPermissions,
    prohibition: port.policies[0]?.prohibition ?? [],
    obligation: port.policies[0]?.obligation ?? [],
  };
}
