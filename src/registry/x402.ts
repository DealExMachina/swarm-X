/**
 * registry/x402.ts
 *
 * X402 – HTTP 402 Payment Required protocol for agent-to-agent payments.
 *
 * When an agent requests a resource that requires payment, the server
 * responds with 402 + a payment requirement. The agent then constructs
 * a payment proof (signed ERC-20 transfer) and retries with the proof
 * in the X-PAYMENT header.
 *
 * All payments use EUR stablecoin on Pontus-X.
 */

import {
  type WalletClient,
  type PublicClient,
  encodeFunctionData,
  parseUnits,
  type Hex,
} from "viem";

// ---------------------------------------------------------------------------
// EUR Stablecoin (EUROe on Pontus-X)
// ---------------------------------------------------------------------------

const EUROE_ABI = [
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "success", type: "bool" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "balance", type: "uint256" }],
  },
] as const;

// EUROe token address on Pontus-X (Ocean-compatible ERC-20)
const EUROE_ADDRESS = "0x5B190F9E2E721f8c811E4d584383E3d57b865C69";

// ---------------------------------------------------------------------------
// X402 Payment Requirement (received in 402 response)
// ---------------------------------------------------------------------------

export interface X402PaymentRequirement {
  /** Recipient address */
  recipient: `0x${string}`;
  /** Amount in EUR (human readable, e.g. "1.50") */
  amount: string;
  /** Token address (EUROe) */
  token: `0x${string}`;
  /** Chain ID */
  chainId: number;
  /** Payment description */
  description: string;
  /** Unique payment ID */
  paymentId: string;
}

// ---------------------------------------------------------------------------
// X402 Payment Proof (sent in X-PAYMENT header)
// ---------------------------------------------------------------------------

export interface X402PaymentProof {
  /** Transaction hash of the ERC-20 transfer */
  txHash: `0x${string}`;
  /** Chain ID */
  chainId: number;
  /** Payment ID from the requirement */
  paymentId: string;
  /** Payer address */
  payer: `0x${string}`;
}

// ---------------------------------------------------------------------------
// Parse a 402 response into a payment requirement
// ---------------------------------------------------------------------------

export function parsePaymentRequirement(
  headers: Record<string, string>,
  body: any
): X402PaymentRequirement {
  // X402 specifies the requirement in the response body or headers
  return {
    recipient: body.recipient ?? headers["x-payment-recipient"],
    amount: body.amount ?? headers["x-payment-amount"] ?? "0",
    token: body.token ?? (EUROE_ADDRESS as `0x${string}`),
    chainId: body.chainId ?? 32456,
    description: body.description ?? "Data access payment",
    paymentId: body.paymentId ?? crypto.randomUUID(),
  };
}

// ---------------------------------------------------------------------------
// Execute payment and return proof
// ---------------------------------------------------------------------------

export async function executePayment(
  walletClient: WalletClient,
  requirement: X402PaymentRequirement
): Promise<X402PaymentProof> {
  const account = walletClient.account;
  if (!account) throw new Error("Wallet client has no account");

  const amountWei = parseUnits(requirement.amount, 18);

  console.log(
    `[X402] Paying ${requirement.amount} EUROe to ${requirement.recipient} for: ${requirement.description}`
  );

  const txHash = await walletClient.sendTransaction({
    to: requirement.token,
    data: encodeFunctionData({
      abi: EUROE_ABI,
      functionName: "transfer",
      args: [requirement.recipient, amountWei],
    }),
    chain: walletClient.chain,
    account,
  });

  console.log(`[X402] Payment tx: ${txHash}`);

  return {
    txHash,
    chainId: requirement.chainId,
    paymentId: requirement.paymentId,
    payer: account.address,
  };
}

// ---------------------------------------------------------------------------
// Check EUROe balance
// ---------------------------------------------------------------------------

export async function getEuroBalance(
  publicClient: PublicClient,
  address: `0x${string}`
): Promise<string> {
  const balance = await publicClient.readContract({
    address: EUROE_ADDRESS as `0x${string}`,
    abi: EUROE_ABI,
    functionName: "balanceOf",
    args: [address],
  });

  // Convert from wei to human-readable
  const eurAmount = Number(balance) / 1e18;
  return eurAmount.toFixed(2);
}

// ---------------------------------------------------------------------------
// Build X-PAYMENT header from proof
// ---------------------------------------------------------------------------

export function buildPaymentHeader(proof: X402PaymentProof): string {
  return Buffer.from(JSON.stringify(proof)).toString("base64");
}
