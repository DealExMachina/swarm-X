/**
 * index.ts – Swarm-X: EU Green Bond Lifecycle Demo
 *
 * Simulates the full lifecycle of an EU Green Bond for a PV solar farm,
 * with 5 autonomous agents interacting via Gaia-X data spaces:
 *
 * 1. Project         – data-sovereign owner of the Data Product (Data Mesh)
 * 2. Bond Emitter    – SPV that packages project data into a bond prospectus
 * 3. Regulator       – verifies EU Green Bond Standard compliance
 * 4. Auditor         – external review & EU Taxonomy verification
 * 5. Portfolio Mgr   – due diligence, investment, ESG monitoring
 *
 * Data flow follows Gaia-X best practices:
 *  - Data Product with ODRL policies governs all access
 *  - Contractual workflow: Request → Offer → Accept → Agree → Verify → Transfer
 *  - Gaia-X Self-Descriptions (JSON-LD) for discoverability
 *  - X402 micropayments for paid data access
 *  - Verifiable Credentials for trust
 */

import "dotenv/config";
import { createAgentWallet, type AgentWallet } from "./wallet/index.js";
import { walletKeys } from "./config/index.js";
import { mastra } from "./mastra/index.js";

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

console.log(`
╔══════════════════════════════════════════════════════════════════════╗
║                           SWARM-X PoC                               ║
║          EU Green Bond Lifecycle — PV Solar Farm                    ║
║                                                                      ║
║   Agents: Project │ BondEmitter │ Regulator │ Auditor │ Portfolio   ║
║   Data:   Data Mesh │ ODRL Policies │ Gaia-X SDs │ Data Contracts  ║
║   Stack:  Mastra │ Nautilus (Pontus-X) │ eIDAS VCs │ ERC-8004      ║
╚══════════════════════════════════════════════════════════════════════╝
`);

// ---------------------------------------------------------------------------
// 1. Bootstrap agent wallets
// ---------------------------------------------------------------------------

console.log("▸ Creating agent wallets...\n");

const projectWallet = createAgentWallet(walletKeys.project);
const emitterWallet = createAgentWallet(walletKeys.emitter);
const regulatorWallet = createAgentWallet(walletKeys.regulator);
const auditorWallet = createAgentWallet(walletKeys.auditor);
const portfolioWallet = createAgentWallet(walletKeys.portfolio);

function printWallet(name: string, w: AgentWallet) {
  console.log(`  ${name}`);
  console.log(`    Address: ${w.address}`);
  console.log(`    DID:     ${w.did}\n`);
}

printWallet("Project", projectWallet);
printWallet("BondEmitter", emitterWallet);
printWallet("Regulator", regulatorWallet);
printWallet("Auditor", auditorWallet);
printWallet("PortfolioManager", portfolioWallet);

// ---------------------------------------------------------------------------
// 2. Run the EU Green Bond lifecycle
// ---------------------------------------------------------------------------

async function runLifecycle() {
  const project = mastra.getAgent("project");
  const emitter = mastra.getAgent("bondEmitter");
  const regulator = mastra.getAgent("regulator");
  const auditor = mastra.getAgent("auditor");
  const portfolio = mastra.getAgent("portfolioManager");

  // ═══════════════════════════════════════════════════════════════════════
  // Phase 0: DATA PRODUCT REGISTRATION
  // ═══════════════════════════════════════════════════════════════════════

  console.log("\n━━━ PHASE 0: DATA PRODUCT REGISTRATION ━━━━━━━━━━━━━━━━━━━━━━\n");

  console.log("▸ [Project] Publishing Data Product descriptor with ODRL policies...\n");

  const projectResult = await project.generate(
    `You are the Project agent (Solaris Provence solar farm) with wallet ${projectWallet.address} and DID ${projectWallet.did}.

    Bootstrap your Data Product in the Gaia-X data space:

    1. Register in ERC-8004 with capabilities: ["data-product-owner", "renewable-energy-project", "eu-taxonomy-aligned"]

    2. Issue yourself a GaiaXParticipantCredential:
       - Legal name: "Solaris Provence — 50 MW PV Solar Farm"
       - Registration number: "FR-ENR-2024-50MW-AIX"
       - Country: "FR"

    3. Use the publishDataProduct tool with your DID to register your full Data Product descriptor.
       This will create all 6 output ports with their ODRL policies, data contracts, SLAs, and Gaia-X Self-Description.

    4. Use the inspectDataProduct tool (detail: "summary") to review what was published.

    5. Use the inspectDataProduct tool (detail: "policies") to show the ODRL policies for each port.

    Report:
    - The Data Product ID
    - The 6 output ports with their pricing and access policies
    - The ODRL policy types (free-open, regulator-only, paid, restricted)
    - The Gaia-X Self-Description type`
  );

  console.log("Project:", projectResult.text, "\n");

  // ═══════════════════════════════════════════════════════════════════════
  // Phase 1: PRE-ISSUANCE (with contractual negotiation)
  // ═══════════════════════════════════════════════════════════════════════

  console.log("\n━━━ PHASE 1: PRE-ISSUANCE (Contractual Workflows) ━━━━━━━━━━━━\n");

  // --- 1a. Bond Emitter negotiates access to Project's Data Product ---
  console.log("▸ [BondEmitter] Negotiating access to Project Data Product...\n");

  const emitterResult = await emitter.generate(
    `You are the Bond Emitter (SPV) with wallet ${emitterWallet.address} and DID ${emitterWallet.did}.

    The Project agent has published its Data Product (ID: "did:dataproduct:solaris-provence") to the data space. You need to access its data to build the bond prospectus.

    Execute the pre-issuance phase:
    1. Register in ERC-8004 with capabilities: ["bond-issuance", "green-project", "data-reporting"]
    2. Issue yourself a GaiaXParticipantCredential (Solaris Provence SAS, FR89123456789, FR)

    3. Inspect the Data Product (detail: "summary") to understand what's available
    4. Inspect the Data Product (detail: "contracts") to review the data contracts and SLAs

    5. Negotiate access to the ports you need:
       a) negotiateAccess for "port:tech-specs" (roles: ["bond-emitter"], hasNda: false)
       b) negotiateAccess for "port:taxonomy-evidence" (roles: ["bond-emitter"], hasNda: false)
       c) negotiateAccess for "port:financial-kpis" (roles: ["bond-emitter"], hasNda: true) — NDA required!

    6. Publish the bond prospectus to Pontus-X that references the Project's Data Product:
       - Name: "EU Green Bond – Solaris Provence 50MW PV Solar Farm"
       - Description: "€35M EU Green Bond (EUGBS). References Data Product did:dataproduct:solaris-provence for technical specs, EU Taxonomy evidence, and financial KPIs. Prospectus data sourced via Gaia-X contractual workflow with ODRL agreements."
       - Author: "Solaris Provence SAS"
       - License: "CC-BY-ND-4.0"
       - URL: "https://data.solaris-provence.eu/bonds/eugb-2024/prospectus.pdf"

    Report each negotiation result (was access granted? what policy applied? was payment required?).`
  );

  console.log("BondEmitter:", emitterResult.text, "\n");

  // --- 1b. Auditor negotiates access for external review ---
  console.log("▸ [Auditor] Negotiating access for external review...\n");

  const auditorResult = await auditor.generate(
    `You are the Auditor (external reviewer) with wallet ${auditorWallet.address} and DID ${auditorWallet.did}.

    The Project agent's Data Product (ID: "did:dataproduct:solaris-provence") is available.

    Perform the pre-issuance external review:
    1. Register in ERC-8004 with capabilities: ["external-review", "taxonomy-audit", "impact-verification"]

    2. Inspect the Data Product (detail: "policies") to understand the ODRL policies

    3. Negotiate access to the data you need:
       a) negotiateAccess for "port:tech-specs" (roles: ["auditor", "external-reviewer"])
       b) negotiateAccess for "port:taxonomy-evidence" (roles: ["auditor", "external-reviewer"])
       c) negotiateAccess for "port:construction-record" (roles: ["auditor", "external-reviewer"]) — should be free for auditors!
       d) negotiateAccess for "port:operational-telemetry" (roles: ["auditor", "external-reviewer"]) — paid access for independent verification

    4. Using the accessed data, perform your EU Taxonomy assessment:
       - Technical screening criteria (§4.1): lifecycle GHG vs 100g threshold
       - DNSH for each environmental objective
       - Minimum social safeguards

    5. Issue your Second Party Opinion (SPO) as a credential

    Report: which ports were free (auditor policy), which required payment, and your assessment.`
  );

  console.log("Auditor:", auditorResult.text, "\n");

  // --- 1c. Regulator negotiates access and reviews compliance ---
  console.log("▸ [Regulator] Negotiating access and verifying compliance...\n");

  const regulatorResult = await regulator.generate(
    `You are the Regulator (AMF) with wallet ${regulatorWallet.address} and DID ${regulatorWallet.did}.

    Review the Solaris Provence EU Green Bond for EUGBS compliance.

    1. Register in ERC-8004 with capabilities: ["regulatory-oversight", "compliance-attestation", "taxonomy-validation"]

    2. Inspect the Data Product (detail: "self-description") to verify the Gaia-X Self-Description

    3. Negotiate access to compliance-relevant data:
       a) negotiateAccess for "port:taxonomy-evidence" (roles: ["regulator"]) — should be free
       b) negotiateAccess for "port:construction-record" (roles: ["regulator"]) — should be free
       c) negotiateAccess for "port:environmental-impact" (roles: ["regulator"]) — should be free

    4. Also search the data space for the SPV's bond prospectus

    5. Verify EUGBS compliance:
       - Art. 3: EU Taxonomy alignment (using Project's own taxonomy evidence)
       - Art. 7: Factsheet published?
       - Art. 8: External review obtained?
       - Art. 9-10: Allocation reporting plan?

    6. Verify data provenance: the SPV's prospectus references the Project's Data Product DIDs

    7. Issue a compliance attestation credential

    Report: which ODRL policies applied (regulator role = free access), and your assessment.`
  );

  console.log("Regulator:", regulatorResult.text, "\n");

  // ═══════════════════════════════════════════════════════════════════════
  // Phase 2: ISSUANCE & INVESTMENT
  // ═══════════════════════════════════════════════════════════════════════

  console.log("\n━━━ PHASE 2: ISSUANCE & INVESTMENT ━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  const portfolioResult = await portfolio.generate(
    `You are the Portfolio Manager with wallet ${portfolioWallet.address} and DID ${portfolioWallet.did}.
    You manage a €500M Article 9 (SFDR) sustainable fixed-income fund.

    Execute your investment process:
    1. Register in ERC-8004 with capabilities: ["bond-investment", "esg-reporting", "portfolio-management"]

    2. Inspect the Data Product "did:dataproduct:solaris-provence" (detail: "summary")
    3. Inspect the Data Product (detail: "contracts") to review SLAs and quality commitments

    4. Negotiate access to data you need for due diligence:
       a) negotiateAccess for "port:tech-specs" (roles: ["investor"])
       b) negotiateAccess for "port:taxonomy-evidence" (roles: ["investor"])
       c) negotiateAccess for "port:environmental-impact" (roles: ["investor"]) — paid
       d) negotiateAccess for "port:financial-kpis" (roles: ["investor"], hasNda: true) — restricted + NDA

    5. Also search Pontus-X for the SPV's bond prospectus

    6. Perform due diligence using BOTH Project data and SPV prospectus:
       - Cross-check consistency
       - Verify EU Taxonomy alignment
       - Confirm regulatory approval
       - Assess portfolio fit

    7. Describe your investment decision

    Report: negotiation results, total data access cost (EUROe), and investment analysis.`
  );

  console.log("PortfolioManager:", portfolioResult.text, "\n");

  // ═══════════════════════════════════════════════════════════════════════
  // Phase 3: ONGOING MONITORING
  // ═══════════════════════════════════════════════════════════════════════

  console.log("\n━━━ PHASE 3: ONGOING MONITORING ━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  // --- 3a. Project publishes Q1 operational data ---
  console.log("▸ [Project] Publishing Q1 2025 environmental impact data...\n");

  const projectQ1Result = await project.generate(
    `You are the Project agent (Solaris Provence solar farm).

    Publish Q1 2025 data:
    1. Publish the environmental impact report to Pontus-X:
       - Name: "Solaris Provence – Q1 2025 Environmental Impact Report"
       - Description: "Q1 2025 data. Energy: 18.2 GWh (97% of target). CO2 avoided: 7,280 tCO2. Capacity factor: 22.3%. Availability: 99.1%. Curtailment: 0.3%. Biodiversity survey: no significant impact."
       - Author: "Solaris Provence"
       - License: "CC-BY-4.0"
       - URL: "https://data.solaris-provence.eu/project/impact-q1-2025.json"

    2. Use listContracts (filterBy: "dataProduct", filterValue: "did:dataproduct:solaris-provence") to show all active access agreements.

    Report the publication and active contracts.`
  );

  console.log("Project:", projectQ1Result.text, "\n");

  // --- 3b. Emitter publishes allocation report ---
  console.log("▸ [BondEmitter] Publishing Q1 allocation report...\n");

  const allocationResult = await emitter.generate(
    `You are the Bond Emitter (Solaris Provence SAS, SPV).

    The Project has published Q1 2025 impact data. Publish your allocation report:
    1. Search Pontus-X for "Solaris Provence Q1 2025"
    2. Publish:
       - Name: "Solaris Provence EU Green Bond – Q1 2025 Allocation & Impact Report"
       - Description: "Q1 2025 allocation report per EUGBS Art. 9. 100% of €35M allocated. Impact data sourced from Project Data Product (did:dataproduct:solaris-provence) via Gaia-X contractual agreement. 18.2 GWh generated, 7,280 tCO2 avoided."
       - Author: "Solaris Provence SAS"
       - License: "CC-BY-ND-4.0"
       - URL: "https://data.solaris-provence.eu/bonds/eugb-2024/allocation-q1-2025.pdf"

    Emphasize the data provenance: Project Data Product → contractual agreement → SPV report.`
  );

  console.log("BondEmitter:", allocationResult.text, "\n");

  // --- 3c. Portfolio Manager monitors ---
  console.log("▸ [PortfolioManager] Reviewing Q1 impact data...\n");

  const monitorResult = await portfolio.generate(
    `You are the Portfolio Manager monitoring your green bond holdings.

    Review Q1 2025 data:
    1. Your existing contract with the Data Product should still be active — you already negotiated access
    2. Search Pontus-X for "Solaris Provence Q1 2025"
    3. Evaluate:
       - Energy: 18.2 GWh (vs 18.75 target) — 97% of budget
       - CO2: 7,280 tCO2 (vs 7,500 target)
       - Capacity factor: 22.3%
       - Availability: 99.1%
    4. Cross-check the SPV's allocation report against the Project's raw data
    5. Calculate portfolio ESG contribution
    6. Flag any concerns for SFDR Art. 11 reporting

    Highlight: your due diligence benefits from direct access to the Project's Data Product (not just the SPV's summary).`
  );

  console.log("PortfolioManager:", monitorResult.text, "\n");

  // ═══════════════════════════════════════════════════════════════════════
  console.log("━━━ LIFECYCLE DEMO COMPLETE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  console.log("Demonstrated:");
  console.log("  - Data Product with 6 output ports, ODRL policies, data contracts");
  console.log("  - Gaia-X Self-Descriptions (JSON-LD) for discoverability");
  console.log("  - Contractual workflows: Request → Offer → Accept → Agree → Verify → Transfer");
  console.log("  - Role-based access: free for regulators/auditors, paid for investors");
  console.log("  - NDA enforcement for restricted financial data");
  console.log("  - Data provenance chain: Project → SPV → Investors/Regulators/Auditors");
  console.log("  - X402 micropayments for paid data access\n");
}

runLifecycle().catch(console.error);
