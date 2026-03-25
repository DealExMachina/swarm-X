/**
 * tools/credential-tools.ts
 *
 * Mastra tools for eIDAS-compliant Verifiable Credential operations.
 */

import { createTool } from "@mastra/core/tools";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Issue a Gaia-X Participant Credential
// ---------------------------------------------------------------------------

export const issueParticipantCredential = createTool({
  id: "issue-participant-credential",
  description:
    "Issue an eIDAS-compliant GaiaXParticipantCredential for a legal entity. " +
    "This credential attests the identity of a participant in the Gaia-X ecosystem.",
  inputSchema: z.object({
    subjectDid: z.string().describe("DID of the credential subject"),
    legalName: z.string().describe("Legal name of the organization"),
    registrationNumber: z
      .string()
      .describe("Business registration number (e.g. SIRET, VAT ID)"),
    countryCode: z
      .string()
      .length(2)
      .describe("ISO 3166-1 alpha-2 country code"),
  }),
  outputSchema: z.object({
    vcJwt: z.string(),
    type: z.string(),
    issuerDid: z.string(),
  }),
  execute: async ({ context }) => {
    const { issueCredential } = await import("../credentials/index.js");
    const { createAgentWallet } = await import("../wallet/index.js");

    // For the PoC, create a temporary issuer wallet
    const issuerWallet = createAgentWallet();

    const vcJwt = await issueCredential(issuerWallet, context.subjectDid, {
      type: "GaiaXParticipantCredential",
      legalName: context.legalName,
      registrationNumber: context.registrationNumber,
      headquarterAddress: { countryCode: context.countryCode },
    });

    return {
      vcJwt,
      type: "GaiaXParticipantCredential",
      issuerDid: issuerWallet.did,
    };
  },
});

// ---------------------------------------------------------------------------
// Create a Verifiable Presentation
// ---------------------------------------------------------------------------

export const presentCredentials = createTool({
  id: "present-credentials",
  description:
    "Create a Verifiable Presentation (VP) containing one or more VCs. " +
    "Used for OID4VP flows to prove identity and compliance to a verifier.",
  inputSchema: z.object({
    vcJwts: z
      .array(z.string())
      .describe("Array of VC JWTs to include in the presentation"),
    verifierDid: z
      .string()
      .optional()
      .describe("DID of the intended verifier"),
  }),
  outputSchema: z.object({
    vpJwt: z.string(),
    holderDid: z.string(),
  }),
  execute: async ({ context }) => {
    const { createPresentation } = await import("../credentials/index.js");
    const { createAgentWallet } = await import("../wallet/index.js");

    const holderWallet = createAgentWallet();
    const vpJwt = await createPresentation(
      holderWallet,
      context.vcJwts,
      context.verifierDid
    );

    return { vpJwt, holderDid: holderWallet.did };
  },
});

// ---------------------------------------------------------------------------
// Verify a Verifiable Credential
// ---------------------------------------------------------------------------

export const verifyCredential = createTool({
  id: "verify-credential",
  description:
    "Verify an eIDAS-compliant Verifiable Credential. " +
    "Checks signature validity, issuer identity, and credential type.",
  inputSchema: z.object({
    vcJwt: z.string().describe("The VC JWT to verify"),
  }),
  outputSchema: z.object({
    valid: z.boolean(),
    issuer: z.string(),
    subject: z.string(),
    type: z.array(z.string()),
    error: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const { verifyVC } = await import("../credentials/index.js");
    return await verifyVC(context.vcJwt);
  },
});

// ---------------------------------------------------------------------------
// Request credential from Talao/Altme issuer (OID4VCI)
// ---------------------------------------------------------------------------

export const requestExternalCredential = createTool({
  id: "request-external-credential",
  description:
    "Request a Verifiable Credential from an external OID4VCI issuer (Talao/Altme). " +
    "Returns a credential offer URL that can be used to obtain the VC.",
  inputSchema: z.object({
    credentialType: z
      .string()
      .describe(
        "Type of credential to request (e.g. GaiaXParticipantCredential, EuropeanIdentityCredential)"
      ),
  }),
  outputSchema: z.object({
    credentialOffer: z.string(),
    status: z.string(),
  }),
  execute: async ({ context }) => {
    const { requestCredentialFromIssuer } = await import(
      "../credentials/index.js"
    );
    const { createAgentWallet } = await import("../wallet/index.js");

    const wallet = createAgentWallet();
    return await requestCredentialFromIssuer(wallet, context.credentialType);
  },
});
