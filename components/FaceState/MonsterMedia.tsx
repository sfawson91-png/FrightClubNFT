'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  fetchNftMetadata,
  isVideoUri,
  resolveMediaCandidates,
  type NftMetadata,
} from '@/lib/ipfsResolve';

interface MonsterMediaProps {
  tokenId: number;
  tokenUri?: string | null;
  loadingUri?: boolean;
}

export default function MonsterMedia({
  tokenId,
  tokenUri,
  loadingUri = false,
}: MonsterMediaProps) {
  const [metadata, setMetadata] = useState<NftMetadata | null>(null);
  const [loading, setLoading] = useState(Boolean(tokenUri) || loadingUri);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [posterIndex, setPosterIndex] = useState(0);
  const [usePosterFallback, setUsePosterFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMetadata(null);
    setMediaIndex(0);
    setPosterIndex(0);
    setUsePosterFallback(false);

    if (loadingUri) {
      setLoading(true);
      return;
    }

    if (!tokenUri) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchNftMetadata(tokenUri)
      .then((result) => {
        if (!cancelled) setMetadata(result);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tokenUri, loadingUri]);

  const animationCandidates = useMemo(
    () => resolveMediaCandidates(metadata?.animation_url),
    [metadata?.animation_url]
  );
  const imageCandidates = useMemo(
    () => resolveMediaCandidates(metadata?.image),
    [metadata?.image]
  );

  const animationSrc = animationCandidates[mediaIndex];
  const imageSrc = imageCandidates[posterIndex] ?? imageCandidates[0];
  const showVideo =
    Boolean(animationSrc) &&
    isVideoUri(metadata?.animation_url) &&
    !usePosterFallback;

  const handleVideoError = () => {
    if (mediaIndex + 1 < animationCandidates.length) {
      setMediaIndex((index) => index + 1);
      return;
    }
    setUsePosterFallback(true);
  };

  const handleImageError = () => {
    if (posterIndex + 1 < imageCandidates.length) {
      setPosterIndex((index) => index + 1);
    }
  };

  return (
    <div className="face-state-media">
      {loading || loadingUri ? (
        <div className="face-state-media-placeholder">Summoning artwork…</div>
      ) : showVideo ? (
        <video
          key={animationSrc}
          className="face-state-media-asset"
          src={animationSrc}
          poster={imageSrc}
          autoPlay
          loop
          muted
          playsInline
          onError={handleVideoError}
        />
      ) : imageSrc ? (
        // NFT media comes from IPFS gateways, so a plain img avoids Next.js domain allowlists.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={imageSrc}
          className="face-state-media-asset"
          src={imageSrc}
          alt={metadata?.name || `Fright Club #${tokenId}`}
          onError={handleImageError}
        />
      ) : (
        <div className="face-state-media-placeholder">
          {tokenUri
            ? 'Artwork is taking a shortcut through the fog.'
            : 'This Face State has no metadata URI yet.'}
        </div>
      )}
    </div>
  );
}
