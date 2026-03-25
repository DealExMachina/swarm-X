import "dotenv/config";

// ---------------------------------------------------------------------------
// Pontus-X network configuration
// ---------------------------------------------------------------------------

export const pontusx = {
  chainId: Number(process.env.PONTUS_X_CHAIN_ID ?? 32456),
  rpcUrl: process.env.PONTUS_X_RPC_URL ?? "https://rpc.dev.pontus-x.eu",
  providerUrl:
    process.env.PONTUS_X_PROVIDER_URL ?? "https://provider.dev.pontus-x.eu",
  aquariusUrl:
    process.env.PONTUS_X_AQUARIUS_URL ?? "https://aquarius.pontus-x.eu",
  subgraphUrl:
    process.env.PONTUS_X_SUBGRAPH_URL ?? "https://subgraph.dev.pontus-x.eu",
} as const;

// ---------------------------------------------------------------------------
// Agent wallet private keys
// ---------------------------------------------------------------------------

export const walletKeys = {
  project: process.env.PROJECT_AGENT_PRIVATE_KEY as `0x${string}` | undefined,
  emitter: process.env.EMITTER_AGENT_PRIVATE_KEY as `0x${string}` | undefined,
  regulator: process.env.REGULATOR_AGENT_PRIVATE_KEY as `0x${string}` | undefined,
  auditor: process.env.AUDITOR_AGENT_PRIVATE_KEY as `0x${string}` | undefined,
  portfolio: process.env.PORTFOLIO_AGENT_PRIVATE_KEY as `0x${string}` | undefined,
};

// ---------------------------------------------------------------------------
// Verifiable Credential endpoints (Talao / Altme OID4VC)
// ---------------------------------------------------------------------------

export const vcConfig = {
  issuerUrl: process.env.OID4VC_ISSUER_URL ?? "https://talao.co/issuer",
  verifierUrl: process.env.OID4VP_VERIFIER_URL ?? "https://talao.co/verifier",
};

// ---------------------------------------------------------------------------
// ERC-8004 Agent Registry
// ---------------------------------------------------------------------------

export const registryConfig = {
  address: process.env.AGENT_REGISTRY_ADDRESS as `0x${string}` | undefined,
};
