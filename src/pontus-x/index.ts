/**
 * pontus-x/index.ts
 *
 * Nautilus SDK wrapper for Pontus-X data space interactions.
 * Provides: publish, search, access (consume), compute-to-data.
 */

import { Nautilus, AssetBuilder, ServiceBuilder } from "@deltadao/nautilus";
import { ServiceTypes, FileTypes } from "@deltadao/nautilus";
import type { Wallet } from "ethers";
import { pontusx } from "../config/index.js";

// ---------------------------------------------------------------------------
// Pontus-X network config for Nautilus
// ---------------------------------------------------------------------------

const networkConfig = {
  chainId: pontusx.chainId,
  network: "custom",
  nodeUri: pontusx.rpcUrl,
  providerUri: pontusx.providerUrl,
  aquariusUri: pontusx.aquariusUrl,
  subgraphUri: pontusx.subgraphUrl,
  metadataCacheUri: pontusx.aquariusUrl,
  oceanTokenAddress: "0x5B190F9E2E721f8c811E4d584383E3d57b865C69",
  nftFactoryAddress: "0x2C4d542ff791890D9290Eec89C9348A4891A6Fd2",
};

// ---------------------------------------------------------------------------
// Create a Nautilus instance for a given ethers wallet
// ---------------------------------------------------------------------------

export async function createNautilusClient(
  signer: Wallet
): Promise<Nautilus> {
  const nautilus = await Nautilus.create(signer, networkConfig as any);
  return nautilus;
}

// ---------------------------------------------------------------------------
// Publish a data asset to the Pontus-X data space
// ---------------------------------------------------------------------------

export interface PublishParams {
  name: string;
  description: string;
  author: string;
  license: string;
  url: string;
  ownerAddress: string;
  price?: number; // EUR stablecoin amount, 0 = free
}

export async function publishAsset(
  nautilus: Nautilus,
  params: PublishParams
): Promise<{ did: string; datatokenAddress: string }> {
  const service = new ServiceBuilder({
    serviceType: ServiceTypes.ACCESS,
    fileType: FileTypes.URL,
  })
    .setServiceEndpoint(pontusx.providerUrl)
    .setTimeout(600)
    .addFile({ type: "url", url: params.url, method: "GET" } as any)
    .setPricing({ type: "free" } as any)
    .setDatatokenNameAndSymbol("Swarm-X Access Token", "SWRM")
    .build();

  const asset = new AssetBuilder()
    .setType("dataset")
    .setName(params.name)
    .setDescription(params.description)
    .setAuthor(params.author)
    .setLicense(params.license)
    .addService(service)
    .setOwner(params.ownerAddress)
    .build();

  const result = await nautilus.publish(asset);

  return {
    did: (result as any).DID ?? (result as any).id ?? "did:op:unknown",
    datatokenAddress:
      (result as any).datatokenAddress ?? (result as any).datatoken ?? "0x",
  };
}

// ---------------------------------------------------------------------------
// Search the Pontus-X catalog (Aquarius)
// ---------------------------------------------------------------------------

export async function searchAssets(
  query: string
): Promise<{ did: string; name: string; description: string }[]> {
  const url = `${pontusx.aquariusUrl}/api/aquarius/assets/ddo/query`;
  const body = {
    query: {
      query_string: {
        query: `*${query}*`,
        fields: ["metadata.name", "metadata.description", "metadata.tags"],
      },
    },
    sort: { "metadata.created": "desc" },
    size: 10,
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Aquarius search failed: ${response.statusText}`);
  }

  const data = (await response.json()) as any;
  const hits = data.hits?.hits ?? data.results ?? [];

  return hits.map((hit: any) => {
    const ddo = hit._source ?? hit;
    return {
      did: ddo.id ?? ddo.did ?? "unknown",
      name: ddo.metadata?.name ?? "Untitled",
      description: ddo.metadata?.description ?? "",
    };
  });
}

// ---------------------------------------------------------------------------
// Consume (access) a data asset
// ---------------------------------------------------------------------------

export async function consumeAsset(
  nautilus: Nautilus,
  assetDid: string
): Promise<string> {
  const accessUrl = await nautilus.access({ assetDid });
  return accessUrl as unknown as string;
}

// ---------------------------------------------------------------------------
// Compute-to-Data
// ---------------------------------------------------------------------------

export async function computeOnAsset(
  nautilus: Nautilus,
  datasetDid: string,
  algorithmDid: string
): Promise<{ jobId: string }> {
  const result = await nautilus.compute({
    dataset: { did: datasetDid },
    algorithm: { did: algorithmDid },
  });

  return { jobId: (result as any).jobId ?? "unknown" };
}
