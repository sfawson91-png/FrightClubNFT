import { create, IPFSHTTPClient } from 'ipfs-http-client';
import type { NFTMetadata } from './ipfs';

const IPFS_API_URL = process.env.IPFS_API_URL || 'https://ipfs.infura.io:5001';

let ipfs: IPFSHTTPClient | null = null;

const getIPFSClient = (): IPFSHTTPClient => {
  if (typeof window !== 'undefined') {
    throw new Error('IPFS writes must run on the server');
  }

  if (!ipfs) {
    ipfs = create({
      url: IPFS_API_URL,
      headers: {
        authorization: process.env.IPFS_AUTH_HEADER || '',
      },
    });
  }
  return ipfs;
};

export const uploadMetadataToIPFS = async (metadata: NFTMetadata): Promise<string> => {
  try {
    const client = getIPFSClient();
    const metadataJSON = JSON.stringify(metadata, null, 2);

    const result = await client.add(metadataJSON, {
      pin: true,
    });

    const ipfsHash = result.path;
    console.log('Metadata uploaded to IPFS:', ipfsHash);

    return ipfsHash;
  } catch (error) {
    console.error('Error uploading metadata to IPFS:', error);
    throw new Error('Failed to upload metadata to IPFS');
  }
};

export const uploadImageToIPFS = async (imageFile: File | Blob): Promise<string> => {
  try {
    const client = getIPFSClient();

    const result = await client.add(imageFile, {
      pin: true,
    });

    const ipfsHash = result.path;
    console.log('Image uploaded to IPFS:', ipfsHash);

    return ipfsHash;
  } catch (error) {
    console.error('Error uploading image to IPFS:', error);
    throw new Error('Failed to upload image to IPFS');
  }
};

export const pinToIPFS = async (hash: string): Promise<boolean> => {
  try {
    const client = getIPFSClient();
    await client.pin.add(hash);
    return true;
  } catch (error) {
    console.error('Error pinning to IPFS:', error);
    return false;
  }
};

export const isPinned = async (hash: string): Promise<boolean> => {
  try {
    const client = getIPFSClient();
    const pins = client.pin.ls();

    for await (const pin of pins) {
      if (pin.cid.toString() === hash) {
        return true;
      }
    }
    return false;
  } catch (error) {
    console.error('Error checking pin status:', error);
    return false;
  }
};

export const batchUploadMetadata = async (metadataArray: NFTMetadata[]): Promise<string[]> => {
  const hashes: string[] = [];

  for (const metadata of metadataArray) {
    try {
      const hash = await uploadMetadataToIPFS(metadata);
      hashes.push(hash);
    } catch (error) {
      console.error('Error uploading metadata:', error);
      throw error;
    }
  }

  return hashes;
};
