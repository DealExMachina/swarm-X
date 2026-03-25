/**
 * data-product/solaris-provence.ts
 *
 * Concrete Data Product definition for the Solaris Provence 50 MW PV Solar Farm.
 *
 * This is the canonical, authoritative Data Product descriptor that the
 * Project agent publishes to the Pontus-X data space. It includes:
 *
 *  - 6 output ports (datasets) with full Data Contracts
 *  - ODRL policies for each port (who can access, under what conditions)
 *  - Gaia-X Self-Description (JSON-LD)
 *  - SLAs, quality rules, retention policies
 *  - Observability (SLOs, lineage)
 *
 * All other agents (BondEmitter, Regulator, Auditor, PortfolioManager)
 * are consumers of this Data Product. They negotiate access through the
 * contractual workflow engine (contracts.ts).
 */

import type { DataProductDescriptor, OdrlPolicy, OutputPort } from "./descriptor.js";

// ---------------------------------------------------------------------------
// ODRL Policies
// ---------------------------------------------------------------------------

/**
 * Free access for all registered Gaia-X participants.
 * Duties: must attribute the source (CC-BY), must log access.
 */
const policyFreeOpen = (portId: string, providerDid: string): OdrlPolicy => ({
  uid: `urn:policy:solaris-provence:${portId}:free-open`,
  "@context": "http://www.w3.org/ns/odrl.jsonld",
  "@type": "Set",
  profile: "https://w3id.org/gaia-x/odrl-profile",
  permission: [
    {
      action: "odrl:read",
      target: portId,
      assigner: providerDid,
      constraint: [
        {
          leftOperand: "gx:participant.credential",
          operator: "eq",
          rightOperand: "GaiaXParticipantCredential",
        },
      ],
      duty: [
        {
          action: "cc:Attribution",
          constraint: [
            {
              leftOperand: "odrl:attributedParty",
              operator: "eq",
              rightOperand: providerDid,
            },
          ],
        },
        {
          action: "gx:log-access",
          constraint: [],
        },
      ],
    },
  ],
  prohibition: [
    {
      action: "odrl:modify",
      target: portId,
      constraint: [],
    },
    {
      action: "odrl:distribute",
      target: portId,
      constraint: [
        {
          leftOperand: "odrl:purpose",
          operator: "eq",
          rightOperand: "commercial-resale",
        },
      ],
    },
  ],
  obligation: [],
});

/**
 * Free access for regulators and auditors only.
 * Role-based: must present a credential proving regulatory/audit role.
 */
const policyRegulatorAuditor = (portId: string, providerDid: string): OdrlPolicy => ({
  uid: `urn:policy:solaris-provence:${portId}:regulator-auditor`,
  "@context": "http://www.w3.org/ns/odrl.jsonld",
  "@type": "Set",
  profile: "https://w3id.org/gaia-x/odrl-profile",
  permission: [
    {
      action: "odrl:read",
      target: portId,
      assigner: providerDid,
      constraint: [
        {
          leftOperand: "gx:participant.role",
          operator: "isAnyOf",
          rightOperand: "regulator,auditor,external-reviewer",
        },
        {
          leftOperand: "gx:participant.credential",
          operator: "eq",
          rightOperand: "GaiaXParticipantCredential",
        },
      ],
      duty: [
        { action: "gx:log-access", constraint: [] },
      ],
    },
  ],
  prohibition: [
    {
      action: "odrl:distribute",
      target: portId,
      constraint: [],
    },
  ],
  obligation: [],
});

/**
 * Paid access via X402 — any credentialed participant.
 */
const policyPaidAccess = (
  portId: string,
  providerDid: string,
  priceEuroe: number
): OdrlPolicy => ({
  uid: `urn:policy:solaris-provence:${portId}:paid`,
  "@context": "http://www.w3.org/ns/odrl.jsonld",
  "@type": "Set",
  profile: "https://w3id.org/gaia-x/odrl-profile",
  permission: [
    {
      action: "odrl:read",
      target: portId,
      assigner: providerDid,
      constraint: [
        {
          leftOperand: "gx:participant.credential",
          operator: "eq",
          rightOperand: "GaiaXParticipantCredential",
        },
        {
          leftOperand: "odrl:payAmount",
          operator: "eq",
          rightOperand: priceEuroe,
        },
      ],
      duty: [
        { action: "odrl:compensate", constraint: [] },
        { action: "gx:log-access", constraint: [] },
      ],
    },
  ],
  prohibition: [
    {
      action: "odrl:distribute",
      target: portId,
      constraint: [],
    },
    {
      action: "odrl:modify",
      target: portId,
      constraint: [],
    },
  ],
  obligation: [],
});

/**
 * Restricted paid access — requires NDA + specific role (investor or SPV).
 */
const policyRestrictedPaid = (
  portId: string,
  providerDid: string,
  priceEuroe: number
): OdrlPolicy => ({
  uid: `urn:policy:solaris-provence:${portId}:restricted`,
  "@context": "http://www.w3.org/ns/odrl.jsonld",
  "@type": "Set",
  profile: "https://w3id.org/gaia-x/odrl-profile",
  permission: [
    {
      action: "odrl:read",
      target: portId,
      assigner: providerDid,
      constraint: [
        {
          leftOperand: "gx:participant.role",
          operator: "isAnyOf",
          rightOperand: "investor,bond-emitter,spv",
        },
        {
          leftOperand: "gx:participant.credential",
          operator: "eq",
          rightOperand: "GaiaXParticipantCredential",
        },
        {
          leftOperand: "gx:nda.signed",
          operator: "eq",
          rightOperand: true,
        },
        {
          leftOperand: "odrl:payAmount",
          operator: "eq",
          rightOperand: priceEuroe,
        },
      ],
      duty: [
        { action: "odrl:compensate", constraint: [] },
        { action: "gx:log-access", constraint: [] },
      ],
    },
  ],
  prohibition: [
    {
      action: "odrl:distribute",
      target: portId,
      constraint: [],
    },
    {
      action: "odrl:modify",
      target: portId,
      constraint: [],
    },
    {
      action: "odrl:aggregate",
      target: portId,
      assignee: "odrl:allThirdParty" as string,
      constraint: [],
    },
  ],
  obligation: [
    {
      action: "odrl:delete",
      target: portId,
      constraint: [
        {
          leftOperand: "odrl:dateTime",
          operator: "gteq",
          rightOperand: "P1Y", // delete after 1 year
        },
      ],
    },
  ],
});

// ---------------------------------------------------------------------------
// Output Ports (6 datasets)
// ---------------------------------------------------------------------------

function createOutputPorts(ownerDid: string): OutputPort[] {
  return [
    // ── Port 1: Technical Specifications ──
    {
      id: "port:tech-specs",
      name: "Technical Specifications",
      description:
        "Complete technical profile of the 50 MWp PV solar farm. 196,000 LONGi Hi-MO 7 bifacial panels (580 Wp), Huawei SUN2000-215KTL inverters, Nextracker NX Horizon single-axis trackers. 65 ha site in Aix-en-Provence. Grid: RTE 63 kV Aix-Nord. PR: 82.5%. Degradation: 0.4%/year.",
      contract: {
        sla: {
          availabilityPercent: 99.5,
          maxResponseTimeMs: 2000,
          updateFrequency: "P1Y",
          maxStaleness: "P30D",
          supportResponseTime: "P1D",
        },
        quality: {
          completenessPercent: 100,
          accuracyMethod: "Validated against EPC contractor as-built documentation",
          maxDelayFromEvent: "P7D",
          consistencyChecks: [
            "Panel count × Wp = total MWp",
            "Site area consistent with layout drawings",
            "Grid connection matches RTE agreement",
          ],
        },
        retention: {
          retentionPeriod: "P30Y",
          archivalPolicy: "Retained for project lifetime",
          deletionMethod: "Secure deletion at project decommissioning",
        },
        termsOfUse:
          "Technical specifications for informational purposes. Not to be used for competing project design without written consent.",
        license: "CC-BY-ND-4.0",
      },
      policies: [policyFreeOpen("port:tech-specs", ownerDid)],
      pricing: { model: "free", priceEuroe: 0 },
      schema: {
        format: "json-schema",
        version: "1.0.0",
        definition: {
          type: "object",
          properties: {
            projectName: { type: "string" },
            capacity_MWp: { type: "number" },
            panelCount: { type: "integer" },
            panelModel: { type: "string" },
            panelWattage_Wp: { type: "number" },
            inverterModel: { type: "string" },
            trackerSystem: { type: "string" },
            siteArea_ha: { type: "number" },
            gridConnection: { type: "string" },
            performanceRatio: { type: "number" },
            degradationRate_pct_year: { type: "number" },
            commissioningDate: { type: "string", format: "date" },
            expectedLifetime_years: { type: "integer" },
          },
          required: ["projectName", "capacity_MWp", "panelCount", "commissioningDate"],
        },
      },
    },

    // ── Port 2: EU Taxonomy Alignment Evidence ──
    {
      id: "port:taxonomy-evidence",
      name: "EU Taxonomy §4.1 Alignment Evidence",
      description:
        "Self-assessment for Climate Change Mitigation §4.1. Lifecycle GHG: 12g CO2e/kWh. DNSH: Climate Adaptation (low risk), Water (no impact), Circular Economy (95% panel recycling), Pollution (no SVHC), Biodiversity (EIA approved). Social safeguards: polysilicon supply chain audit.",
      contract: {
        sla: {
          availabilityPercent: 99.9,
          maxResponseTimeMs: 1000,
          updateFrequency: "P1Y",
          maxStaleness: "P90D",
          supportResponseTime: "PT4H",
        },
        quality: {
          completenessPercent: 100,
          accuracyMethod:
            "Lifecycle GHG per ISO 14067; DNSH per EU Taxonomy Delegated Act (EU) 2021/2139; Social safeguards per OECD Guidelines",
          maxDelayFromEvent: "P30D",
          consistencyChecks: [
            "GHG < 100g CO2e/kWh threshold",
            "All 6 environmental objectives assessed for DNSH",
            "Supply chain audit covers polysilicon origin",
          ],
        },
        retention: {
          retentionPeriod: "P10Y",
          archivalPolicy: "Retained for bond maturity + 3 years",
          deletionMethod: "Secure archival",
        },
        termsOfUse:
          "EU Taxonomy evidence for regulatory and audit purposes. Must not be altered or used as evidence for a different project.",
        license: "CC-BY-4.0",
      },
      policies: [policyFreeOpen("port:taxonomy-evidence", ownerDid)],
      pricing: { model: "free", priceEuroe: 0 },
      schema: {
        format: "json-schema",
        version: "1.0.0",
        definition: {
          type: "object",
          properties: {
            taxonomyObjective: { type: "string", enum: ["ClimateChangeMitigation"] },
            taxonomySection: { type: "string" },
            lifecycleGhg_gCO2e_kWh: { type: "number" },
            ghgThreshold_gCO2e_kWh: { type: "number" },
            dnshAssessments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  objective: { type: "string" },
                  result: { type: "string", enum: ["pass", "fail", "not-applicable"] },
                  evidence: { type: "string" },
                },
              },
            },
            socialSafeguards: {
              type: "object",
              properties: {
                supplyChainAudit: { type: "boolean" },
                iloConventions: { type: "boolean" },
                auditReport: { type: "string" },
              },
            },
          },
        },
      },
    },

    // ── Port 3: Construction & Commissioning Record ──
    {
      id: "port:construction-record",
      name: "Construction & Commissioning Record",
      description:
        "Full milestone log from permitting to COD. ICPE (2023-03), building permit (2023-05), site prep (2023-09), piling (2023-11), panels (2024-01), electrical (2024-03), grid (2024-04), commissioning (2024-05), COD (2024-06-15).",
      contract: {
        sla: {
          availabilityPercent: 99.0,
          maxResponseTimeMs: 3000,
          updateFrequency: "P0D", // static after COD
          maxStaleness: "P365D",
          supportResponseTime: "P2D",
        },
        quality: {
          completenessPercent: 100,
          accuracyMethod: "Cross-referenced with official permits and RTE records",
          maxDelayFromEvent: "P14D",
          consistencyChecks: [
            "Milestone dates are chronologically ordered",
            "COD date matches RTE grid connection certificate",
          ],
        },
        retention: {
          retentionPeriod: "P30Y",
          archivalPolicy: "Retained for project lifetime",
          deletionMethod: "Secure archival",
        },
        termsOfUse: "Construction records for due diligence and audit purposes.",
        license: "CC-BY-ND-4.0",
      },
      policies: [
        policyRegulatorAuditor("port:construction-record", ownerDid),
        policyPaidAccess("port:construction-record", ownerDid, 1),
      ],
      pricing: {
        model: "per-access",
        priceEuroe: 1,
        paymentDescription: "Free for regulators/auditors; 1 EUROe for others via X402",
      },
      schema: {
        format: "json-schema",
        version: "1.0.0",
        definition: {
          type: "object",
          properties: {
            milestones: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  date: { type: "string", format: "date" },
                  status: { type: "string", enum: ["completed", "in-progress", "planned"] },
                  authority: { type: "string" },
                  referenceDocument: { type: "string" },
                },
              },
            },
            commercialOperationDate: { type: "string", format: "date" },
          },
        },
      },
    },

    // ── Port 4: Operational Telemetry (SCADA) ──
    {
      id: "port:operational-telemetry",
      name: "Real-Time Operational Telemetry",
      description:
        "SCADA data: energy production (kWh, 15-min intervals), irradiance (GHI/DNI), temperature, inverter status, tracker angles, curtailment events, grid export. Updated every 15 minutes.",
      contract: {
        sla: {
          availabilityPercent: 99.9,
          maxResponseTimeMs: 500,
          updateFrequency: "PT15M",
          maxStaleness: "PT30M",
          supportResponseTime: "PT1H",
        },
        quality: {
          completenessPercent: 99,
          accuracyMethod:
            "SCADA sensors calibrated per IEC 61724-1; pyranometer Class A (ISO 9060)",
          maxDelayFromEvent: "PT15M",
          consistencyChecks: [
            "Energy = sum of inverter outputs (±0.5%)",
            "Irradiance within plausible range for latitude/time",
            "No gaps > 30 min without curtailment flag",
          ],
        },
        retention: {
          retentionPeriod: "P5Y",
          archivalPolicy: "Raw data retained 5 years; aggregated data retained 30 years",
          deletionMethod: "Automated purge of raw data after retention",
        },
        termsOfUse:
          "Operational telemetry is proprietary. View-only access. Must not be redistributed, reverse-engineered for competitive intelligence, or used to train ML models without explicit consent.",
        license: "Proprietary",
      },
      policies: [policyPaidAccess("port:operational-telemetry", ownerDid, 0.5)],
      pricing: {
        model: "per-access",
        priceEuroe: 0.5,
        paymentDescription: "0.5 EUROe per query via X402",
      },
      schema: {
        format: "json-schema",
        version: "1.0.0",
        definition: {
          type: "object",
          properties: {
            timestamp: { type: "string", format: "date-time" },
            interval_minutes: { type: "integer" },
            energy_kWh: { type: "number" },
            irradiance_GHI_Wm2: { type: "number" },
            irradiance_DNI_Wm2: { type: "number" },
            ambient_temp_C: { type: "number" },
            module_temp_C: { type: "number" },
            inverter_status: { type: "array", items: { type: "string" } },
            tracker_angle_deg: { type: "number" },
            curtailment_kWh: { type: "number" },
            grid_export_kWh: { type: "number" },
          },
        },
      },
    },

    // ── Port 5: Environmental Impact Metrics ──
    {
      id: "port:environmental-impact",
      name: "Environmental Impact Metrics",
      description:
        "Quarterly reports: energy generated (MWh), CO2 avoided (tCO2), capacity factor (%), availability (%), curtailment (%), biodiversity monitoring results, panel condition.",
      contract: {
        sla: {
          availabilityPercent: 99.5,
          maxResponseTimeMs: 2000,
          updateFrequency: "P3M",
          maxStaleness: "P100D",
          supportResponseTime: "P1D",
        },
        quality: {
          completenessPercent: 100,
          accuracyMethod:
            "Energy from revenue-grade metering (IEC 62053); CO2 using EEA emission factors; biodiversity per site-specific EIA protocol",
          maxDelayFromEvent: "P30D",
          consistencyChecks: [
            "Quarterly energy ≈ annual target / 4 (seasonal adjustment ±20%)",
            "CO2 = energy × grid emission factor",
            "Capacity factor = energy / (capacity × hours)",
          ],
        },
        retention: {
          retentionPeriod: "P13Y",
          archivalPolicy: "Retained for bond maturity + 3 years (EUGBS Art. 10)",
          deletionMethod: "Secure archival after retention period",
        },
        termsOfUse:
          "Environmental impact data for EUGBS reporting, SFDR disclosure, and ESG analysis. Attribution required.",
        license: "CC-BY-4.0",
      },
      policies: [
        policyRegulatorAuditor("port:environmental-impact", ownerDid),
        policyPaidAccess("port:environmental-impact", ownerDid, 0.5),
      ],
      pricing: {
        model: "per-access",
        priceEuroe: 0.5,
        paymentDescription: "Free for regulators; 0.5 EUROe for others via X402",
      },
      schema: {
        format: "json-schema",
        version: "1.0.0",
        definition: {
          type: "object",
          properties: {
            period: { type: "string" },
            energy_MWh: { type: "number" },
            co2_avoided_tCO2: { type: "number" },
            capacity_factor_pct: { type: "number" },
            availability_pct: { type: "number" },
            curtailment_pct: { type: "number" },
            biodiversity: {
              type: "object",
              properties: {
                avianSurveyCompleted: { type: "boolean" },
                significantImpact: { type: "boolean" },
                notes: { type: "string" },
              },
            },
            panelCondition: {
              type: "object",
              properties: {
                replacementRate_pct: { type: "number" },
                degradation_pct: { type: "number" },
              },
            },
          },
        },
      },
    },

    // ── Port 6: Financial & Operational KPIs ──
    {
      id: "port:financial-kpis",
      name: "Financial & Operational KPIs",
      description:
        "Annual financials: revenue (€), OPEX (€), LCOE (€/MWh), availability factor (%), curtailment losses (€), insurance claims, maintenance costs. Restricted access.",
      contract: {
        sla: {
          availabilityPercent: 99.0,
          maxResponseTimeMs: 3000,
          updateFrequency: "P1Y",
          maxStaleness: "P400D",
          supportResponseTime: "P2D",
        },
        quality: {
          completenessPercent: 100,
          accuracyMethod: "Audited financial statements (IFRS); O&M reports from Total Energies",
          maxDelayFromEvent: "P90D",
          consistencyChecks: [
            "Revenue = energy sold × PPA price + merchant revenue",
            "LCOE = (CAPEX annualized + OPEX) / energy",
            "Availability consistent with SCADA data",
          ],
        },
        retention: {
          retentionPeriod: "P13Y",
          archivalPolicy: "Retained for bond maturity + 3 years",
          deletionMethod: "Secure deletion with consumer notification",
        },
        termsOfUse:
          "Confidential financial data. NDA required. Must not be shared with third parties. Consumer must delete data within 1 year of access or upon contract termination.",
        license: "Proprietary",
      },
      policies: [policyRestrictedPaid("port:financial-kpis", ownerDid, 2)],
      pricing: {
        model: "per-access",
        priceEuroe: 2,
        paymentDescription: "2 EUROe via X402 + NDA required. SPV and credentialed investors only.",
      },
      schema: {
        format: "json-schema",
        version: "1.0.0",
        definition: {
          type: "object",
          properties: {
            period: { type: "string" },
            revenue_eur: { type: "number" },
            opex_eur: { type: "number" },
            lcoe_eur_MWh: { type: "number" },
            availability_factor_pct: { type: "number" },
            curtailment_losses_eur: { type: "number" },
            insurance_claims: { type: "array", items: { type: "object" } },
            maintenance_costs_eur: { type: "number" },
          },
        },
      },
    },
  ];
}

// ---------------------------------------------------------------------------
// Build the full Data Product Descriptor
// ---------------------------------------------------------------------------

export function buildSolarisProvenceDataProduct(ownerDid: string): DataProductDescriptor {
  const outputPorts = createOutputPorts(ownerDid);

  return {
    id: `did:dataproduct:solaris-provence`,
    info: {
      name: "Solaris Provence — 50 MW PV Solar Farm Data Product",
      description:
        "Canonical Data Product for the Solaris Provence photovoltaic solar farm. " +
        "Contains 6 datasets covering the full project lifecycle: technical specifications, " +
        "EU Taxonomy alignment evidence, construction records, real-time operational telemetry, " +
        "environmental impact metrics, and financial KPIs. " +
        "Published to the Pontus-X / Gaia-X data space with ODRL access policies.",
      version: "1.0.0",
      domain: "energy.renewable.solar",
      tags: [
        "solar-pv",
        "eu-green-bond",
        "eu-taxonomy",
        "pontus-x",
        "gaia-x",
        "data-product",
        "environmental-impact",
      ],
      documentation: "https://data.solaris-provence.eu/docs/data-product",
      created: "2024-06-15T00:00:00Z",
      updated: new Date().toISOString(),
    },

    owner: {
      did: ownerDid,
      legalName: "Solaris Provence — 50 MW PV Solar Farm",
      registrationNumber: "FR-ENR-2024-50MW-AIX",
      country: "FR",
    },

    outputPorts,

    inputPorts: [
      {
        id: "input:scada",
        name: "SCADA Telemetry Feed",
        description: "Raw SCADA data from Huawei FusionSolar platform",
        sourceDid: "did:scada:fusionsolar:solaris-provence",
        consumptionFrequency: "PT15M",
      },
      {
        id: "input:weather",
        name: "Météo-France Weather Data",
        description: "Irradiance, temperature, wind data for Aix-en-Provence",
        sourceDid: "did:meteo-france:aix-en-provence",
        consumptionFrequency: "PT1H",
      },
      {
        id: "input:grid",
        name: "RTE Grid Data",
        description: "Grid frequency, curtailment signals, export metering",
        sourceDid: "did:rte:grid:aix-nord",
        consumptionFrequency: "PT15M",
      },
      {
        id: "input:biodiversity",
        name: "Biodiversity Monitoring",
        description: "Quarterly avian and habitat surveys from LPO PACA",
        sourceDid: "did:lpo-paca:biodiversity:solaris-provence",
        consumptionFrequency: "P3M",
      },
    ],

    observability: {
      healthEndpoint: "https://data.solaris-provence.eu/health",
      slos: [
        {
          name: "Telemetry Freshness",
          metric: "time_since_last_update_seconds",
          target: 1800,
          unit: "seconds",
          window: "P1D",
        },
        {
          name: "API Availability",
          metric: "uptime_percent",
          target: 99.5,
          unit: "percent",
          window: "P30D",
        },
        {
          name: "Query Latency P99",
          metric: "response_time_ms_p99",
          target: 3000,
          unit: "milliseconds",
          window: "P1D",
        },
        {
          name: "Data Completeness",
          metric: "non_null_fields_percent",
          target: 99,
          unit: "percent",
          window: "P3M",
        },
      ],
      lineage: [
        {
          sourceId: "input:scada",
          sourceName: "SCADA Telemetry Feed",
          transformation: "Aggregate 15-min intervals, validate ranges, flag anomalies",
          outputPortId: "port:operational-telemetry",
        },
        {
          sourceId: "input:scada",
          sourceName: "SCADA Telemetry Feed",
          transformation: "Quarterly aggregation: sum energy, compute capacity factor, CO2 calc",
          outputPortId: "port:environmental-impact",
        },
        {
          sourceId: "input:weather",
          sourceName: "Météo-France Weather Data",
          transformation: "Merge with SCADA for performance ratio calculation",
          outputPortId: "port:operational-telemetry",
        },
        {
          sourceId: "input:biodiversity",
          sourceName: "Biodiversity Monitoring",
          transformation: "Append survey results to quarterly environmental report",
          outputPortId: "port:environmental-impact",
        },
      ],
      auditLogEndpoint: "https://data.solaris-provence.eu/audit-log",
    },

    selfDescription: {
      "@context": [
        "https://www.w3.org/2018/credentials/v1",
        "https://w3id.org/gaia-x/development",
        "https://registry.lab.gaia-x.eu/development/api/trusted-shape-registry/v1/shapes/jsonld",
      ],
      "@type": "gx:ServiceOffering",
      credentialSubject: {
        id: `did:dataproduct:solaris-provence`,
        type: "gx:ServiceOffering",
        name: "Solaris Provence Data Product",
        description:
          "Gaia-X compliant Data Product providing authoritative data about the Solaris Provence 50 MW PV solar farm.",
        providedBy: ownerDid,
        termsAndConditions: [
          {
            url: "https://data.solaris-provence.eu/terms",
            hash: "sha256:abc123...",
          },
        ],
        aggregationOf: outputPorts.map((port) => ({
          id: port.assetDid ?? port.id,
          type: "gx:DataResource",
          name: port.name,
          description: port.description,
          license: port.contract.license,
          producedBy: ownerDid,
          exposedThrough: "https://provider.dev.pontus-x.eu",
          copyrightOwnedBy: ownerDid,
          policy: port.policies[0]?.uid ?? "",
          containsPersonalData: false,
        })),
        policy: outputPorts.flatMap((p) => p.policies.map((pol) => pol.uid)),
      },
    },

    globalPolicies: [
      "All consumers must hold a valid GaiaXParticipantCredential",
      "All access is logged for audit purposes",
      "Data must not be used for purposes conflicting with EU Taxonomy objectives",
      "GDPR: No personal data is included in any output port",
    ],
  };
}
