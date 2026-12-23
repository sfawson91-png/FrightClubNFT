// Public IPFS helpers and metadata types. Write credentials stay in lib/ipfs-server.ts.

const IPFS_GATEWAY = process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://ipfs.io/ipfs/';

export interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  animation_url?: string;
  external_url?: string;
  attributes: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

export const getIPFSUrl = (hash: string): string => {
  return `${IPFS_GATEWAY}${hash}`;
};

export const createFrightClubMetadata = (
  tokenId: number,
  imageHash: string,
  animationHash?: string,
  attributes?: Array<{ trait_type: string; value: string | number }>
): NFTMetadata => {
  return {
    name: `Fright Club #${tokenId}`,
    description: "3131 animated monsters ready for fun at the Fright Club. Each unique character brings their own spooky charm to the collection.",
    image: getIPFSUrl(imageHash),
    animation_url: animationHash ? getIPFSUrl(animationHash) : undefined,
    external_url: "https://frightclubnft.com",
    attributes: attributes || [
      { trait_type: "Collection", value: "Fright Club" },
      { trait_type: "Rarity", value: "Unique" }
    ]
  };
};
