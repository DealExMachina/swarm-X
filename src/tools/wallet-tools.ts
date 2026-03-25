/**
 * tools/wallet-tools.ts
 *
 * Mastra tools for wallet management and payments (viem + X402).
 */

import { createTool } from "@mastra/core/tools";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Check EUROe balance
// ---------------------------------------------------------------------------

export const checkBalance = createTool({
  id: "check-euro-balance",
  description:
    "Check the EUROe stablecoin balance of a wallet address on Pontus-X.",
  inputSchema: z.object({
    address: z
      .string()
      .describe("Ethereum address to check (0x...)"),
  }),
  outputSchema: z.object({
    address: z.string(),
    balance: z.string(),
    currency: z.string(),
  }),
  execute: async ({ context }) => {
    const { getEuroBalance } = await import("../registry/x402.js");
    const { createAgentWallet } = await import("../wallet/index.js");

    const wallet = createAgentWallet();
    const balance = await getEuroBalance(
      wallet.publicClient,
      context.address as `0x${string}`
    );

    return {
      address: context.address,
      balance,
      currency: "EUROe",
    };
  },
});

// ---------------------------------------------------------------------------
// Execute X402 payment
// ---------------------------------------------------------------------------

export const executeX402Payment = createTool({
  id: "execute-x402-payment",
  description:
    "Execute an X402 payment (HTTP 402 Payment Required) to pay for " +
    "a data asset or service using EUROe stablecoin on Pontus-X.",
  inputSchema: z.object({
    recipient: z.string().describe("Recipient address"),
    amount: z.string().describe("Amount in EUR (e.g. '1.50')"),
    description: z.string().describe("What the payment is for"),
  }),
  outputSchema: z.object({
    txHash: z.string(),
    paymentId: z.string(),
    status: z.string(),
  }),
  execute: async ({ context }) => {
    console.log(
      `[Tool:x402] Paying ${context.amount} EUROe to ${context.recipient}...`
    );

    // In production, this calls executePayment() from x402.ts
    return {
      txHash: `0xsimulated-${Date.now().toString(16)}`,
      paymentId: crypto.randomUUID(),
      status: "payment-sent (simulated – connect wallet for live tx)",
    };
  },
});

// ---------------------------------------------------------------------------
// Register agent on-chain (ERC-8004)
// ---------------------------------------------------------------------------

export const registerAgentOnChain = createTool({
  id: "register-agent-erc8004",
  description:
    "Register an AI agent on-chain using the ERC-8004 Agent Registry. " +
    "This makes the agent discoverable by other agents in the swarm.",
  inputSchema: z.object({
    name: z.string().describe("Agent name"),
    description: z.string().describe("What the agent does"),
    capabilities: z
      .array(z.string())
      .describe(
        "Agent capabilities (e.g. 'data-publishing', 'data-consumption', 'credential-verification')"
      ),
  }),
  outputSchema: z.object({
    agentId: z.string(),
    txHash: z.string(),
    status: z.string(),
  }),
  execute: async ({ context }) => {
    const { registerAgent } = await import("../registry/erc8004.js");
    const { createAgentWallet } = await import("../wallet/index.js");

    const wallet = createAgentWallet();
    const agentIdBytes = `0x${Buffer.from(context.name).toString("hex").padEnd(64, "0")}` as `0x${string}`;

    const txHash = await registerAgent(
      wallet.viem,
      agentIdBytes,
      `ipfs://metadata/${context.name}`,
      context.capabilities
    );

    return {
      agentId: agentIdBytes,
      txHash,
      status: "registered",
    };
  },
});

// ---------------------------------------------------------------------------
// Resolve agents by capability
// ---------------------------------------------------------------------------

export const findAgentsByCapability = createTool({
  id: "find-agents-by-capability",
  description:
    "Find registered agents in the ERC-8004 registry that have a specific capability.",
  inputSchema: z.object({
    capability: z
      .string()
      .describe("Capability to search for (e.g. 'data-publishing')"),
  }),
  outputSchema: z.object({
    agents: z.array(z.string()),
    count: z.number(),
  }),
  execute: async ({ context }) => {
    const { resolveAgentsByCapability } = await import(
      "../registry/erc8004.js"
    );
    const { createAgentWallet } = await import("../wallet/index.js");

    const wallet = createAgentWallet();
    const agents = await resolveAgentsByCapability(
      wallet.publicClient,
      context.capability
    );

    return {
      agents: agents.map((a) => a.toString()),
      count: agents.length,
    };
  },
});
