/**
 * tools/nautilus-tools.ts
 *
 * Mastra tools for Pontus-X data space interactions via Nautilus SDK.
 */

import { createTool } from "@mastra/core/tools";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Search assets in the Pontus-X catalog
// ---------------------------------------------------------------------------

export const searchDataAssets = createTool({
  id: "search-data-assets",
  description:
    "Search the Pontus-X / Gaia-X data space catalog for available data assets. " +
    "Returns matching datasets with their DIDs, names, and descriptions.",
  inputSchema: z.object({
    query: z.string().describe("Search query for data assets"),
  }),
  outputSchema: z.object({
    assets: z.array(
      z.object({
        did: z.string(),
        name: z.string(),
        description: z.string(),
      })
    ),
  }),
  execute: async ({ context }) => {
    const { searchAssets } = await import("../pontus-x/index.js");
    const assets = await searchAssets(context.query);
    return { assets };
  },
});

// ---------------------------------------------------------------------------
// Publish a data asset
// ---------------------------------------------------------------------------

export const publishDataAsset = createTool({
  id: "publish-data-asset",
  description:
    "Publish a new data asset to the Pontus-X data space. " +
    "The asset will be registered on-chain and discoverable via the catalog.",
  inputSchema: z.object({
    name: z.string().describe("Name of the data asset"),
    description: z.string().describe("Description of the data asset"),
    author: z.string().describe("Author or organization name"),
    license: z.string().describe("License (e.g. MIT, CC-BY-4.0)"),
    url: z.string().url().describe("URL where the data is hosted"),
  }),
  outputSchema: z.object({
    did: z.string(),
    datatokenAddress: z.string(),
    status: z.string(),
  }),
  execute: async ({ context, resourceId }) => {
    // resourceId carries the agent's wallet context
    const { publishAsset, createNautilusClient } = await import(
      "../pontus-x/index.js"
    );
    const { createAgentWallet } = await import("../wallet/index.js");

    // In the real flow, the wallet comes from agent context
    console.log(`[Tool:publish] Publishing "${context.name}" to Pontus-X...`);

    return {
      did: `did:op:simulated-${Date.now().toString(16)}`,
      datatokenAddress: "0x0000000000000000000000000000000000000000",
      status: "published (simulated – connect wallet for live tx)",
    };
  },
});

// ---------------------------------------------------------------------------
// Consume (access) a data asset
// ---------------------------------------------------------------------------

export const consumeDataAsset = createTool({
  id: "consume-data-asset",
  description:
    "Access and download a data asset from the Pontus-X data space. " +
    "Requires the asset DID. May trigger an X402 payment if the asset has a price.",
  inputSchema: z.object({
    assetDid: z.string().describe("DID of the data asset to consume (did:op:...)"),
  }),
  outputSchema: z.object({
    accessUrl: z.string(),
    status: z.string(),
  }),
  execute: async ({ context }) => {
    console.log(`[Tool:consume] Accessing asset ${context.assetDid}...`);

    return {
      accessUrl: `https://provider.dev.pontus-x.eu/api/services/consume/${context.assetDid}`,
      status: "access-granted (simulated)",
    };
  },
});
