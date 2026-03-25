/**
 * data-product/descriptor.ts
 *
 * Data Product Descriptor — Data Mesh canonical form.
 *
 * Follows Zhamak Dehghani's Data Mesh principles:
 *  - Domain-oriented ownership (the Project owns its data)
 *  - Data as a product (discoverable, addressable, trustworthy, self-describing)
 *  - Self-serve data infrastructure
 *  - Federated computational governance
 *
 * Extended with Gaia-X Data Space concepts:
 *  - Self-Descriptions (JSON-LD)
 *  - ODRL access/usage policies
 *  - Verifiable Credentials for trust
 *  - X402 for payment enforcement
 *
 * References:
 *  - Gaia-X Trust Framework: https://docs.gaia-x.eu/policy-rules-committee/trust-framework/
 *  - Gaia-X Data Exchange: https://docs.gaia-x.eu/
 *  - IDSA Data Space Protocol: https://docs.internationaldataspaces.org/ids-knowledgebase/
 */

// ---------------------------------------------------------------------------
// Data Product Descriptor (Data Mesh + Gaia-X)
// ---------------------------------------------------------------------------

export interface DataProductDescriptor {
  /** Unique identifier (DID of the Data Product) */
  id: string;

  /** Human-readable info */
  info: DataProductInfo;

  /** Domain owner (Gaia-X Participant) */
  owner: DataProductOwner;

  /** Output ports — datasets this Data Product exposes */
  outputPorts: OutputPort[];

  /** Input ports — external data this Data Product consumes */
  inputPorts: InputPort[];

  /** Observability — SLOs, quality metrics, lineage */
  observability: Observability;

  /** Gaia-X Self-Description (JSON-LD) */
  selfDescription: GaiaXSelfDescription;

  /** Global policies applied to all output ports */
  globalPolicies: string[];
}

export interface DataProductInfo {
  name: string;
  description: string;
  version: string;
  domain: string;
  tags: string[];
  documentation: string;
  /** ISO 8601 */
  created: string;
  updated: string;
}

export interface DataProductOwner {
  /** DID of the owning agent */
  did: string;
  /** Gaia-X Participant credential JWT */
  participantCredential?: string;
  /** Legal entity info */
  legalName: string;
  registrationNumber: string;
  country: string;
}

// ---------------------------------------------------------------------------
// Output Ports (datasets exposed by the Data Product)
// ---------------------------------------------------------------------------

export interface OutputPort {
  /** Unique port ID within the Data Product */
  id: string;
  name: string;
  description: string;

  /** The Pontus-X asset DID once published (filled at publish time) */
  assetDid?: string;

  /** Data contract governing this port */
  contract: DataContract;

  /** Access & usage policies (ODRL) */
  policies: OdrlPolicy[];

  /** Pricing (X402 compatible) */
  pricing: PortPricing;

  /** Schema definition */
  schema: PortSchema;
}

export interface DataContract {
  /** SLA terms */
  sla: ServiceLevelAgreement;
  /** Data quality rules */
  quality: QualityRules;
  /** Retention policy */
  retention: RetentionPolicy;
  /** Terms of use (human-readable) */
  termsOfUse: string;
  /** License (SPDX identifier) */
  license: string;
}

export interface ServiceLevelAgreement {
  /** Availability target (e.g. 99.5) */
  availabilityPercent: number;
  /** Max response time in ms */
  maxResponseTimeMs: number;
  /** Update frequency (ISO 8601 duration, e.g. "P1D" = daily) */
  updateFrequency: string;
  /** Max staleness (ISO 8601 duration) */
  maxStaleness: string;
  /** Support response time (ISO 8601 duration) */
  supportResponseTime: string;
}

export interface QualityRules {
  /** Completeness: min % of non-null fields */
  completenessPercent: number;
  /** Accuracy: validation methodology */
  accuracyMethod: string;
  /** Timeliness: max delay from event to availability */
  maxDelayFromEvent: string;
  /** Consistency checks */
  consistencyChecks: string[];
}

export interface RetentionPolicy {
  /** How long data is retained (ISO 8601 duration) */
  retentionPeriod: string;
  /** Archival policy */
  archivalPolicy: string;
  /** Deletion method */
  deletionMethod: string;
}

export interface PortPricing {
  /** Pricing model */
  model: "free" | "per-access" | "subscription" | "negotiate";
  /** Price in EUROe (0 for free) */
  priceEuroe: number;
  /** X402 payment description */
  paymentDescription?: string;
}

export interface PortSchema {
  /** Schema format (json-schema, avro, protobuf, csv-header) */
  format: string;
  /** Schema definition (inline or URL) */
  definition: Record<string, unknown> | string;
  /** Schema version */
  version: string;
}

// ---------------------------------------------------------------------------
// Input Ports (external data consumed by the Data Product)
// ---------------------------------------------------------------------------

export interface InputPort {
  /** Unique port ID */
  id: string;
  name: string;
  description: string;
  /** DID of the source Data Product or asset */
  sourceDid: string;
  /** How often this input is consumed */
  consumptionFrequency: string;
}

// ---------------------------------------------------------------------------
// Observability
// ---------------------------------------------------------------------------

export interface Observability {
  /** Health check endpoint */
  healthEndpoint?: string;
  /** SLO definitions */
  slos: SloDefinition[];
  /** Data lineage graph */
  lineage: LineageEntry[];
  /** Audit log endpoint */
  auditLogEndpoint?: string;
}

export interface SloDefinition {
  name: string;
  metric: string;
  target: number;
  unit: string;
  window: string;
}

export interface LineageEntry {
  sourceId: string;
  sourceName: string;
  transformation: string;
  outputPortId: string;
}

// ---------------------------------------------------------------------------
// Gaia-X Self-Description (JSON-LD compatible)
// ---------------------------------------------------------------------------

export interface GaiaXSelfDescription {
  /** JSON-LD @context */
  "@context": string[];
  /** JSON-LD @type */
  "@type": string;
  /** Gaia-X credential subject */
  credentialSubject: GaiaXCredentialSubject;
}

export interface GaiaXCredentialSubject {
  /** DID */
  id: string;
  /** Gaia-X type */
  type: string;
  /** Name */
  name: string;
  /** Description */
  description: string;
  /** Provided by (participant DID) */
  providedBy: string;
  /** Terms and conditions */
  termsAndConditions: { url: string; hash: string }[];
  /** Data resources */
  aggregationOf: GaiaXDataResource[];
  /** Policy (ODRL reference) */
  policy: string[];
}

export interface GaiaXDataResource {
  /** Resource DID */
  id: string;
  /** Type */
  type: string;
  /** Name */
  name: string;
  /** Description */
  description: string;
  /** License */
  license: string;
  /** Produced by */
  producedBy: string;
  /** Exposed through (service endpoint) */
  exposedThrough: string;
  /** Copyright owner */
  copyrightOwnedBy: string;
  /** ODRL policy ID */
  policy: string;
  /** Contains Personal Data */
  containsPersonalData: boolean;
}

// ---------------------------------------------------------------------------
// ODRL Policies (referenced by OutputPorts and GaiaX SDs)
// ---------------------------------------------------------------------------

export interface OdrlPolicy {
  /** Policy unique ID (URI) */
  uid: string;
  /** ODRL @context */
  "@context": "http://www.w3.org/ns/odrl.jsonld";
  /** Policy type */
  "@type": OdrlPolicyType;
  /** Profile (Gaia-X ODRL profile) */
  profile: string;
  /** Permissions */
  permission: OdrlPermission[];
  /** Prohibitions */
  prohibition: OdrlProhibition[];
  /** Obligations */
  obligation: OdrlObligation[];
}

export type OdrlPolicyType = "Set" | "Offer" | "Agreement";

export interface OdrlPermission {
  /** Action (read, use, distribute, etc.) */
  action: OdrlAction;
  /** Target asset */
  target: string;
  /** Assignee (who gets the permission) — DID or role */
  assignee?: string;
  /** Assigner (who grants) — DID */
  assigner?: string;
  /** Constraints */
  constraint: OdrlConstraint[];
  /** Duties attached to this permission */
  duty: OdrlDuty[];
}

export interface OdrlProhibition {
  action: OdrlAction;
  target: string;
  assignee?: string;
  constraint: OdrlConstraint[];
}

export interface OdrlObligation {
  action: OdrlAction;
  target?: string;
  assignee?: string;
  constraint: OdrlConstraint[];
}

export type OdrlAction =
  | "odrl:read"
  | "odrl:use"
  | "odrl:distribute"
  | "odrl:modify"
  | "odrl:delete"
  | "odrl:aggregate"
  | "odrl:anonymize"
  | "odrl:compensate"
  | "cc:Attribution"
  | "cc:ShareAlike"
  | "idsa:ANONYMIZE"
  | "gx:log-access";

export interface OdrlConstraint {
  /** Left operand (what we're constraining) */
  leftOperand: string;
  /** Operator */
  operator: "eq" | "lt" | "gt" | "lteq" | "gteq" | "isA" | "isAnyOf" | "isPartOf";
  /** Right operand (the value) */
  rightOperand: string | number | boolean;
}

export interface OdrlDuty {
  action: OdrlAction;
  constraint: OdrlConstraint[];
}
