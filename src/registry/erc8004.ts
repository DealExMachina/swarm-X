/**
 * registry/erc8004.ts
 *
 * ERC-8004 Agent Registry – on-chain registration of AI agents.
 *
 * ERC-8004 defines a standard for registering autonomous agents on-chain,
 * including their capabilities, endpoints, and metadata.
 */

import {
  type PublicClient,
  type WalletClient,
  encodeFunctionData,
  decodeFunctionResult,
  getAddress,
} from "viem";
import { registryConfig } from "../config/index.js";

// ---------------------------------------------------------------------------
// ERC-8004 ABI (minimal interface for the PoC)
// ---------------------------------------------------------------------------

export const ERC8004_ABI = [
  {
    name: "registerAgent",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "owner", type: "address" },
      { name: "metadataUri", type: "string" },
      { name: "capabilities", type: "string[]" },
    ],
    outputs: [],
  },
  {
    name: "getAgent",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "agentId", type: "bytes32" }],
    outputs: [
      { name: "owner", type: "address" },
      { name: "metadataUri", type: "string" },
      { name: "capabilities", type: "string[]" },
      { name: "active", type: "bool" },
    ],
  },
  {
    name: "resolveAgent",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "capability", type: "string" }],
    outputs: [{ name: "agentIds", type: "bytes32[]" }],
  },
] as const;

// ---------------------------------------------------------------------------
// Agent metadata structure
// ---------------------------------------------------------------------------

export interface AgentMetadata {
  name: string;
  description: string;
  did: string;
  endpoint?: string;
  capabilities: string[];
  credentials: string[]; // VC JWTs held by this agent
}

// ---------------------------------------------------------------------------
// Register an agent on-chain via ERC-8004
// ---------------------------------------------------------------------------

export async function registerAgent(
  walletClient: WalletClient,
  agentId: `0x${string}`,
  metadataUri: string,
  capabilities: string[]
): Promise<`0x${string}`> {
  const registryAddress = registryConfig.address;

  if (!registryAddress) {
    console.log(
      `[ERC-8004] Registry not deployed – simulating registration of agent ${agentId}`
    );
    console.log(`  Capabilities: ${capabilities.join(", ")}`);
    console.log(`  Metadata: ${metadataUri}`);
    return "0x0000000000000000000000000000000000000000000000000000000000000000";
  }

  const account = walletClient.account;
  if (!account) throw new Error("Wallet client has no account");

  const txHash = await walletClient.sendTransaction({
    to: registryAddress,
    data: encodeFunctionData({
      abi: ERC8004_ABI,
      functionName: "registerAgent",
      args: [agentId, account.address, metadataUri, capabilities],
    }),
    chain: walletClient.chain,
    account,
  });

  console.log(`[ERC-8004] Agent registered: ${txHash}`);
  return txHash;
}

// ---------------------------------------------------------------------------
// Resolve agents by capability
// ---------------------------------------------------------------------------

export async function resolveAgentsByCapability(
  publicClient: PublicClient,
  capability: string
): Promise<`0x${string}`[]> {
  const registryAddress = registryConfig.address;

  if (!registryAddress) {
    console.log(
      `[ERC-8004] Registry not deployed – returning mock agents for "${capability}"`
    );
    return [];
  }

  const result = await publicClient.readContract({
    address: registryAddress,
    abi: ERC8004_ABI,
    functionName: "resolveAgent",
    args: [capability],
  });

  return result as `0x${string}`[];
}

// ---------------------------------------------------------------------------
// Get agent info from registry
// ---------------------------------------------------------------------------

export async function getAgentInfo(
  publicClient: PublicClient,
  agentId: `0x${string}`
): Promise<{
  owner: string;
  metadataUri: string;
  capabilities: string[];
  active: boolean;
} | null> {
  const registryAddress = registryConfig.address;

  if (!registryAddress) {
    console.log(`[ERC-8004] Registry not deployed – cannot lookup ${agentId}`);
    return null;
  }

  const result = await publicClient.readContract({
    address: registryAddress,
    abi: ERC8004_ABI,
    functionName: "getAgent",
    args: [agentId],
  });

  const [owner, metadataUri, capabilities, active] = result as [
    string,
    string,
    string[],
    boolean,
  ];

  return { owner, metadataUri, capabilities, active };
}
