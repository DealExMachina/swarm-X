# Swarm-X
* This is a fictional use case scenario to assess the collective value of using a combination of data spaces and agents.
**PoC: AI Agents managing the lifecycle of an EU Green Bond through Gaia-X Data Spaces with eIDAS-compliant Verifiable Credentials**

Five autonomous agents — Project, Bond Emitter, Regulator, Auditor, and Portfolio Manager — collaborate through the Pontus-X data space to issue, approve, invest in, and monitor a €35M EU Green Bond financing a 50 MW PV solar farm.

## Use Case: EU Green Bond — Solaris Provence

```
                        EU GREEN BOND LIFECYCLE

                         ┌─────────────────┐
                         │     PROJECT      │
                         │ (Data Product    │
                         │  Owner — Solar   │
                         │  Farm Digital    │
                         │  Twin)           │
                         └────────┬────────┘
                                  │
                    publishes Data Product
                    (tech specs, taxonomy,
                     impact data, KPIs)
                                  │
                                  ▼
  ┌────────────────────────────────────────────────────────────────────────┐
  │                    PONTUS-X DATA SPACE (Gaia-X)                       │
  │                                                                        │
  │  Project Data Product:                                                 │
  │    Technical Specs │ EU Taxonomy Evidence │ Construction Record        │
  │    Operational Telemetry │ Environmental Impact │ Financial KPIs       │
  │                                                                        │
  │  SPV Publications:                                                     │
  │    Bond Prospectus │ Allocation Reports                                │
  │                                                                        │
  │  Audit & Compliance:                                                   │
  │    SPO Reports │ Compliance Attestations │ VCs                         │
  └──┬──────────────────┬──────────────────┬──────────────────┬───────────┘
     │                  │                  │                  │
     ▼                  ▼                  ▼                  ▼
┌──────────┐     ┌───────────┐     ┌───────────┐     ┌──────────────┐
│   Bond   │     │  Auditor  │     │ Regulator │     │  Portfolio   │
│  Emitter │     │ (External │     │   (AMF)   │     │  Manager     │
│  (SPV)   │     │  Review)  │     │           │     │  (Art. 9     │
│          │     │           │     │           │     │   SFDR Fund) │
└──────────┘     └───────────┘     └───────────┘     └──────────────┘
  references       accesses          verifies          consumes
  Project's        Project's         taxonomy &        Project data
  Data Product     raw data for      provenance        for due
  in prospectus    audit             chain             diligence
```

### Project: Solaris Provence

| Parameter | Value |
|-----------|-------|
| **Type** | PV Solar Farm |
| **Location** | Aix-en-Provence, France |
| **Capacity** | 50 MWp (196,000 bifacial panels) |
| **Annual Generation** | 75 GWh |
| **CO2 Avoided** | ~30,000 tCO2/year |
| **Bond Size** | €35M |
| **Coupon** | 3.2%, 10Y maturity |
| **EU Taxonomy** | Climate Mitigation §4.1 |

## Agents

| Agent | Role | Data Relationship | Key Actions |
|-------|------|-------------------|-------------|
| **Project** | Data Product owner — the solar farm itself | **Data Owner & Provider**: publishes the canonical datasets | Register, publish technical specs, taxonomy evidence, impact data, financial KPIs |
| **BondEmitter** | SPV issuing the green bond | **Data Consumer → Repackager**: references Project's Data Product in prospectus | Discover project data, build prospectus, publish allocation reports |
| **Regulator** | AMF — regulatory oversight | **Data Consumer**: verifies Project's taxonomy evidence + SPV's prospectus | Verify compliance, check data provenance, approve issuance |
| **Auditor** | ESMA-registered external reviewer | **Data Consumer**: accesses Project's raw data for independent verification | EU Taxonomy audit, cross-check SPV claims against Project data, issue SPO |
| **PortfolioManager** | Art. 9 SFDR fund manager | **Data Consumer**: accesses both Project and SPV data for due diligence | Discovery, due diligence, invest (X402/EUROe), ESG monitoring |

Each agent:
- Controls its own **EVM wallet** (viem + ethers)
- Holds **eIDAS 2.0 compliant Verifiable Credentials** (GaiaXParticipantCredential)
- Registers in the **ERC-8004 Agent Registry** for peer discovery
- Pays/receives via **X402** protocol with **EUROe** stablecoin

## Data Sovereignty Model

The **Project agent** is the cornerstone of the Gaia-X data sovereignty model:

```
┌─────────────────────────────────────────────────────────────┐
│                PROJECT (Data Owner)                          │
│                                                              │
│  Data Product:                                               │
│  ┌──────────────┐ ┌─────────────┐ ┌────────────────────┐   │
│  │ Technical    │ │ EU Taxonomy │ │ Construction       │   │
│  │ Specs        │ │ Evidence    │ │ Record             │   │
│  │ (free)       │ │ (free)      │ │ (free/paid)        │   │
│  └──────────────┘ └─────────────┘ └────────────────────┘   │
│  ┌──────────────┐ ┌─────────────┐ ┌────────────────────┐   │
│  │ Operational  │ │ Environm.   │ │ Financial          │   │
│  │ Telemetry    │ │ Impact      │ │ KPIs               │   │
│  │ (0.5 EUROe)  │ │ (free/paid) │ │ (2 EUROe + NDA)    │   │
│  └──────────────┘ └─────────────┘ └────────────────────┘   │
│                                                              │
│  Access Policies:                                            │
│  - Regulators & Auditors: free access to compliance data    │
│  - Investors: paid access to operational & financial data    │
│  - SPV: references data DIDs (does not duplicate)           │
└─────────────────────────────────────────────────────────────┘
```

The Project decides **what** to share, **with whom**, and at **what price**. Other agents are Data Consumers — they never access raw project internals directly. This enforces:
- **Data provenance**: every downstream report traces back to the Project's DIDs
- **Single source of truth**: the SPV's prospectus references, never duplicates
- **Monetization**: the Project can charge for premium data via X402

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                          SWARM-X                                  │
│                                                                    │
│  ┌─────────┐ ┌────────────┐ ┌───────────┐ ┌──────────┐ ┌──────┐│
│  │ Project │ │BondEmitter │ │ Regulator │ │ Auditor  │ │Portf.││
│  │ (Mastra)│ │  (Mastra)  │ │ (Mastra)  │ │ (Mastra) │ │Mgr   ││
│  └────┬────┘ └─────┬──────┘ └─────┬─────┘ └────┬─────┘ └──┬───┘│
│       │            │              │             │           │     │
│  ┌────┴────────────┴──────────────┴─────────────┴───────────┴──┐ │
│  │                     Tool Layer                               │ │
│  │                                                              │ │
│  │  ┌───────────┐  ┌──────────┐  ┌──────────────────────┐     │ │
│  │  │ Nautilus  │  │  Wallet  │  │  Credential Tools    │     │ │
│  │  │ (Pontus-X)│  │  (viem)  │  │  (eIDAS VCs/OID4VC) │     │ │
│  │  └─────┬─────┘  └────┬─────┘  └──────────┬───────────┘     │ │
│  │        │             │                    │                  │ │
│  │  ┌─────┴─────┐ ┌────┴──────┐ ┌──────────┴───────────┐     │ │
│  │  │ ERC-8004  │ │   X402    │ │  Talao / Altme       │     │ │
│  │  │ Registry  │ │  EUROe    │ │  (OID4VCI / OID4VP)  │     │ │
│  │  └───────────┘ └───────────┘ └──────────────────────┘      │ │
│  └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **AI Agents** | [Mastra](https://mastra.ai) + [AI SDK](https://sdk.vercel.ai) | Agent orchestration and LLM reasoning |
| **Data Space** | [Nautilus](https://nautilus.delta-dao.com) (`@deltadao/nautilus`) | Pontus-X / Gaia-X data asset management |
| **Wallets** | [viem](https://viem.sh) + ethers v5 | EVM wallet management, tx signing |
| **Credentials** | did-jwt-vc, OID4VC/OID4VP | eIDAS 2.0 Verifiable Credentials |
| **Agent Registry** | ERC-8004 | On-chain agent registration & discovery |
| **Payments** | X402 + EUROe | HTTP 402 payment protocol, EUR stablecoin |
| **Identity** | Talao / Altme | External VC issuance (EUDI wallet compatible) |
| **LLM** | Claude (Anthropic) | Agent reasoning via `@ai-sdk/anthropic` |

## Project Structure

```
src/
├── config/              # Network & environment configuration
├── wallet/              # Agent wallet creation (viem + ethers bridge)
├── credentials/         # eIDAS VC issuance, presentation, verification (OID4VC)
├── pontus-x/            # Nautilus SDK wrapper (publish, search, consume, compute)
├── registry/
│   ├── erc8004.ts       # ERC-8004 Agent Registry (register, resolve, lookup)
│   └── x402.ts          # X402 payment protocol (EUROe transfers)
├── tools/               # Mastra tool definitions
│   ├── nautilus-tools.ts    # Data space tools (search, publish, consume)
│   ├── credential-tools.ts # VC tools (issue, present, verify, request)
│   └── wallet-tools.ts     # Wallet & payment tools (balance, X402, ERC-8004)
├── agents/              # Mastra agent definitions
│   ├── project.ts           # Data Product owner (solar farm digital twin)
│   ├── bond-emitter.ts      # SPV issuing the EU Green Bond
│   ├── regulator.ts         # AMF regulatory oversight
│   ├── auditor.ts           # External reviewer (ESMA-registered)
│   └── portfolio-manager.ts # Art. 9 SFDR fund manager
├── mastra/              # Mastra instance wiring
└── index.ts             # Demo: full bond lifecycle orchestration
```

## Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Anthropic API key and wallet keys

# Run the EU Green Bond lifecycle demo
npm run dev
```

## Smart Contracts (Foundry + OpenZeppelin)

The ERC-8004 Agent Registry contract is in `contracts/`, built with Foundry and OpenZeppelin.

```bash
cd contracts

# Install dependencies
forge install foundry-rs/forge-std
forge install OpenZeppelin/openzeppelin-contracts

# Build
forge build

# Test
forge test -vvv

# Deploy to Pontus-X devnet
forge script script/Deploy.s.sol --rpc-url https://rpc.dev.pontus-x.eu --broadcast
```

## Demo Lifecycle

The demo (`npm run dev`) runs through 4 phases:

### Phase 0: Data Product Publication
1. **Project** registers on-chain, obtains GaiaXParticipantCredential, publishes its Data Product (technical specs, EU Taxonomy evidence, construction record) to Pontus-X

### Phase 1: Pre-Issuance
2. **BondEmitter** discovers the Project's Data Product, builds and publishes the bond prospectus referencing it
3. **Auditor** accesses the Project's raw data for independent EU Taxonomy verification, issues SPO
4. **Regulator** verifies EUGBS compliance, checks data provenance (Project → SPV), issues compliance attestation

### Phase 2: Issuance & Investment
5. **PortfolioManager** accesses both Project data and SPV prospectus for due diligence
6. **PortfolioManager** invests via X402 payment (EUROe)

### Phase 3: Ongoing Monitoring
7. **Project** publishes Q1 2025 environmental impact data
8. **BondEmitter** publishes allocation report referencing the Project's impact data
9. **PortfolioManager** cross-checks the SPV's report against the Project's raw data, calculates ESG metrics for SFDR reporting

## Regulatory Framework

| Regulation | Relevance |
|-----------|-----------|
| **EU Green Bond Standard** (Reg. 2023/2631) | Bond issuance framework |
| **EU Taxonomy** (Reg. 2020/852) | Environmental activity classification |
| **SFDR** (Reg. 2019/2088) | Sustainable finance disclosure |
| **eIDAS 2.0** (Reg. 2024/1183) | Digital identity and trust services |
| **Gaia-X Trust Framework** | Data space governance |
| **MiFID II** | Investment services regulation |

## Networks

| Network | Chain ID | RPC | Use |
|---------|----------|-----|-----|
| Pontus-X Devnet | 32456 | `https://rpc.dev.pontus-x.eu` | Development |
| Pontus-X Testnet | 32457 | `https://rpc.test.pontus-x.eu` | Staging |

## License

MIT
