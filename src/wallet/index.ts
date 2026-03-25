import {
  createWalletClient,
  createPublicClient,
  http,
  type WalletClient,
  type PublicClient,
  type Chain,
} from "viem";
import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import { Wallet, providers } from "ethers";
import { pontusx } from "../config/index.js";

// ---------------------------------------------------------------------------
// Pontus-X chain definition (for viem)
// ---------------------------------------------------------------------------

export const pontusXDevnet: Chain = {
  id: pontusx.chainId,
  name: "Pontus-X Devnet",
  nativeCurrency: { name: "EUROe", symbol: "EUROe", decimals: 18 },
  rpcUrls: {
    default: { http: [pontusx.rpcUrl] },
  },
  blockExplorers: {
    default: {
      name: "Pontus-X Explorer",
      url: "https://explorer.dev.pontus-x.eu",
    },
  },
};

// ---------------------------------------------------------------------------
// Agent Wallet – wraps both viem and ethers signers
// ---------------------------------------------------------------------------

export interface AgentWallet {
  /** viem wallet client – for ERC-8004, X402, raw txs */
  viem: WalletClient;
  /** viem public client – for reads */
  publicClient: PublicClient;
  /** ethers v5 Wallet – required by Nautilus SDK */
  ethers: Wallet;
  /** Hex address */
  address: `0x${string}`;
  /** DID derived from address */
  did: string;
}

/**
 * Create an agent wallet from a private key (or generate a fresh one).
 */
export function createAgentWallet(privateKey?: `0x${string}`): AgentWallet {
  const key = privateKey ?? generatePrivateKey();
  const account = privateKeyToAccount(key);

  // viem clients
  const viemWallet = createWalletClient({
    account,
    chain: pontusXDevnet,
    transport: http(pontusx.rpcUrl),
  });

  const publicClient = createPublicClient({
    chain: pontusXDevnet,
    transport: http(pontusx.rpcUrl),
  });

  // ethers v5 signer (needed by @deltadao/nautilus)
  const ethersProvider = new providers.JsonRpcProvider(pontusx.rpcUrl);
  const ethersWallet = new Wallet(key, ethersProvider);

  return {
    viem: viemWallet,
    publicClient,
    ethers: ethersWallet,
    address: account.address,
    did: `did:ethr:${pontusx.chainId}:${account.address}`,
  };
}
