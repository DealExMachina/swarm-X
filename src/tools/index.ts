/**
 * tools/index.ts – Re-exports all Mastra tools
 */

export {
  searchDataAssets,
  publishDataAsset,
  consumeDataAsset,
} from "./nautilus-tools.js";

export {
  issueParticipantCredential,
  presentCredentials,
  verifyCredential,
  requestExternalCredential,
} from "./credential-tools.js";

export {
  checkBalance,
  executeX402Payment,
  registerAgentOnChain,
  findAgentsByCapability,
} from "./wallet-tools.js";

export {
  publishDataProduct,
  inspectDataProduct,
  negotiateAccess,
  listContracts,
} from "./data-product-tools.js";
