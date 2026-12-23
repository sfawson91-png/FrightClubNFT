import { useState, useCallback } from 'react';
import { NFTMetadata } from '../../lib/ipfs';

interface IPFSUploadResult {
  hash: string;
  url: string;
}

interface UseIPFSReturn {
  uploadImage: (file: File | Blob) => Promise<IPFSUploadResult>;
  uploadMetadata: (metadata: NFTMetadata) => Promise<IPFSUploadResult>;
  updateNFTMetadata: (tokenId: number, imageHash: string, animationHash?: string, attributes?: Array<{ trait_type: string; value: string | number }>) => Promise<IPFSUploadResult>;
  isUploading: boolean;
  error: string | null;
  clearError: () => void;
}

export const useIPFS = (): UseIPFSReturn => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const rejectPublicWrite = useCallback(async (): Promise<IPFSUploadResult> => {
    const errorMessage = 'IPFS writes are restricted to authenticated server requests';
    setError(errorMessage);
    throw new Error(errorMessage);
  }, []);

  const uploadImage = useCallback(async (_file: File | Blob): Promise<IPFSUploadResult> => {
    setIsUploading(true);
    setError(null);
    try {
      return await rejectPublicWrite();
    } finally {
      setIsUploading(false);
    }
  }, [rejectPublicWrite]);

  const uploadMetadata = useCallback(async (_metadata: NFTMetadata): Promise<IPFSUploadResult> => {
    setIsUploading(true);
    setError(null);
    try {
      return await rejectPublicWrite();
    } finally {
      setIsUploading(false);
    }
  }, [rejectPublicWrite]);

  const updateNFTMetadata = useCallback(async (
    _tokenId: number,
    _imageHash: string,
    _animationHash?: string,
    _attributes?: Array<{ trait_type: string; value: string | number }>
  ): Promise<IPFSUploadResult> => {
    setIsUploading(true);
    setError(null);
    try {
      return await rejectPublicWrite();
    } finally {
      setIsUploading(false);
    }
  }, [rejectPublicWrite]);

  return {
    uploadImage,
    uploadMetadata,
    updateNFTMetadata,
    isUploading,
    error,
    clearError,
  };
};
