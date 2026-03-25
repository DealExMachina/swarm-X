/**
 * data-product/index.ts – Data Product layer exports
 *
 * This module provides:
 *  1. Type definitions (Data Mesh + Gaia-X + ODRL)
 *  2. Contractual workflow engine (negotiation → agreement → enforcement)
 *  3. Concrete Data Product descriptor for Solaris Provence
 */

// Types
export type {
  DataProductDescriptor,
  DataProductInfo,
  DataProductOwner,
  OutputPort,
  InputPort,
  DataContract,
  ServiceLevelAgreement,
  QualityRules,
  RetentionPolicy,
  PortPricing,
  PortSchema,
  Observability,
  SloDefinition,
  LineageEntry,
  GaiaXSelfDescription,
  GaiaXCredentialSubject,
  GaiaXDataResource,
  OdrlPolicy,
  OdrlPolicyType,
  OdrlPermission,
  OdrlProhibition,
  OdrlObligation,
  OdrlAction,
  OdrlConstraint,
  OdrlDuty,
} from "./descriptor.js";

// Contractual workflows
export {
  requestAccess,
  sendOffer,
  acceptOffer,
  finalizeAgreement,
  verifyAndTransfer,
  terminateNegotiation,
  evaluatePolicy,
} from "./contracts.js";

export type {
  ContractState,
  ContractNegotiation,
  ContractAgreement,
  ContractEvent,
  PaymentTerms,
  ConsumerContext,
  PolicyEvaluation,
  ConstraintResult,
} from "./contracts.js";

// Solaris Provence Data Product
export { buildSolarisProvenceDataProduct } from "./solaris-provence.js";
