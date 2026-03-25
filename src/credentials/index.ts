/**
 * credentials/index.ts
 *
 * eIDAS 2.0 compliant Verifiable Credential handling.
 *
 * This module provides:
 *  - VC issuance (self-signed or via OID4VCI from Talao/Altme)
 *  - VP creation for OID4VP presentation flows
 *  - VC verification
 *
 * Credential types relevant to Gaia-X:
 *  - GaiaXParticipantCredential  (legal person identity)
 *  - GaiaXComplianceCredential   (compliance attestation)
 *  - DataServiceOfferingCredential (service description)
 */

import {
  createVerifiableCredentialJwt,
  createVerifiablePresentationJwt,
  verifyCredential,
  type JwtCredentialPayload,
  type JwtPresentationPayload,
} from "did-jwt-vc";
import { EdDSASigner } from "did-jwt";
import { Resolver } from "did-resolver";
import { getResolver as getEthrResolver } from "ethr-did-resolver";
import { pontusx, vcConfig } from "../config/index.js";
import type { AgentWallet } from "../wallet/index.js";

// ---------------------------------------------------------------------------
// DID Resolver (ethr-did for Pontus-X chain)
// ---------------------------------------------------------------------------

const resolver = new Resolver(
  getEthrResolver({
    networks: [
      {
        name: `0x${pontusx.chainId.toString(16)}`,
        rpcUrl: pontusx.rpcUrl,
      },
    ],
  })
);

// ---------------------------------------------------------------------------
// Credential types
// ---------------------------------------------------------------------------

export interface GaiaXParticipantClaim {
  type: "GaiaXParticipantCredential";
  legalName: string;
  registrationNumber: string;
  headquarterAddress: { countryCode: string };
}

export interface DataServiceOfferingClaim {
  type: "DataServiceOfferingCredential";
  serviceName: string;
  serviceDescription: string;
  dataAssetDid: string;
  termsAndConditions: string;
}

export type CredentialClaim = GaiaXParticipantClaim | DataServiceOfferingClaim;

// ---------------------------------------------------------------------------
// Issue a Verifiable Credential (self-signed by the agent)
// ---------------------------------------------------------------------------

export async function issueCredential(
  issuerWallet: AgentWallet,
  subjectDid: string,
  claim: CredentialClaim
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  const vcPayload: JwtCredentialPayload = {
    sub: subjectDid,
    iss: issuerWallet.did,
    nbf: now,
    exp: now + 86400 * 365, // 1 year
    vc: {
      "@context": [
        "https://www.w3.org/2018/credentials/v1",
        "https://registry.lab.gaia-x.eu/development/api/trusted-shape-registry/v1/shapes/jsonld",
      ],
      type: ["VerifiableCredential", claim.type],
      credentialSubject: {
        id: subjectDid,
        ...claim,
      },
    },
  };

  // Use the ethers wallet as the signer (ES256K via secp256k1)
  const signer = EdDSASigner(
    Buffer.from(issuerWallet.ethers.privateKey.slice(2), "hex")
  );

  // For the PoC we sign with did-jwt-vc using the ethers signer
  const issuer = {
    did: issuerWallet.did,
    signer: issuerWallet.ethers.signMessage.bind(issuerWallet.ethers) as any,
    alg: "ES256K" as const,
  };

  const jwt = await createVerifiableCredentialJwt(vcPayload, issuer);
  return jwt;
}

// ---------------------------------------------------------------------------
// Create a Verifiable Presentation (for OID4VP flows)
// ---------------------------------------------------------------------------

export async function createPresentation(
  holderWallet: AgentWallet,
  vcJwts: string[],
  verifierDid?: string
): Promise<string> {
  const vpPayload: JwtPresentationPayload = {
    vp: {
      "@context": ["https://www.w3.org/2018/credentials/v1"],
      type: ["VerifiablePresentation"],
      verifiableCredential: vcJwts,
    },
    ...(verifierDid ? { aud: verifierDid } : {}),
  };

  const holder = {
    did: holderWallet.did,
    signer: holderWallet.ethers.signMessage.bind(holderWallet.ethers) as any,
    alg: "ES256K" as const,
  };

  const jwt = await createVerifiablePresentationJwt(vpPayload, holder);
  return jwt;
}

// ---------------------------------------------------------------------------
// Verify a Verifiable Credential
// ---------------------------------------------------------------------------

export async function verifyVC(vcJwt: string): Promise<{
  valid: boolean;
  issuer: string;
  subject: string;
  type: string[];
  error?: string;
}> {
  try {
    const result = await verifyCredential(vcJwt, resolver);
    const payload = result.payload;
    return {
      valid: true,
      issuer: payload.iss ?? "unknown",
      subject: (payload.sub as string) ?? "unknown",
      type: payload.vc?.type ?? [],
    };
  } catch (err) {
    return {
      valid: false,
      issuer: "unknown",
      subject: "unknown",
      type: [],
      error: (err as Error).message,
    };
  }
}

// ---------------------------------------------------------------------------
// OID4VCI – Request credential from external issuer (Talao/Altme)
// ---------------------------------------------------------------------------

export async function requestCredentialFromIssuer(
  wallet: AgentWallet,
  credentialType: string
): Promise<{ credentialOffer: string; status: string }> {
  // In a real implementation, this would:
  // 1. Discover issuer metadata at vcConfig.issuerUrl/.well-known/openid-credential-issuer
  // 2. Request a pre-authorized code
  // 3. Exchange for a credential token
  // 4. Receive and store the VC

  console.log(
    `[OID4VCI] Requesting ${credentialType} from ${vcConfig.issuerUrl} for ${wallet.did}`
  );

  return {
    credentialOffer: `${vcConfig.issuerUrl}/credential-offer?type=${credentialType}&subject=${wallet.did}`,
    status: "pending",
  };
}
