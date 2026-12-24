import type { Address } from 'viem';
import { frightClubFaceStateAbi } from '@/lib/frightClubAbi';

export const FRIGHT_CLUB_ADDRESS =
  '0x46b77a64dCeE752dd4F9e5b26A5273B2e182e57A' as Address;

export const FRIGHT_CLUB_ABI = frightClubFaceStateAbi;

export const FRIGHT_CLUB_CHAIN_ID = 1;
export const FRIGHT_CLUB_MIN_TOKEN_ID = 1;
export const FRIGHT_CLUB_MAX_TOKEN_ID = 3131;

export const FACE_STATES = [
  {
    id: 0,
    key: 'Joking',
    label: 'Joking',
    blurb: 'A lighter, playful expression for nights that call for a grin.',
  },
  {
    id: 1,
    key: 'Scary',
    label: 'Scary',
    blurb: 'The classic fright. Turn the scare all the way up.',
  },
  {
    id: 2,
    key: 'StraightFace',
    label: 'Straight Face',
    blurb: 'A calm, unreadable look for monsters who keep their cool.',
  },
] as const;

export type FaceStateId = (typeof FACE_STATES)[number]['id'];

export const ETHERSCAN_TX_URL = 'https://etherscan.io/tx/';
export const ETHERSCAN_TOKEN_URL =
  'https://etherscan.io/token/0x46b77a64dCeE752dd4F9e5b26A5273B2e182e57A?a=';
export const ETHERSCAN_ADDRESS_URL = 'https://etherscan.io/address/';

export function isFaceStateId(value: number): value is FaceStateId {
  return value === 0 || value === 1 || value === 2;
}

export function faceStateLabel(state: number | undefined | null): string {
  if (state === 0) return 'Joking';
  if (state === 1) return 'Scary';
  if (state === 2) return 'Straight Face';
  return 'Unknown';
}

export function normalizeBaseUri(uri: string | undefined | null): string {
  return (uri ?? '').trim();
}

export function isConfiguredBaseUri(uri: string | undefined | null): boolean {
  return normalizeBaseUri(uri).length > 0;
}

export function shortenAddress(address?: string | null, size = 4): string {
  if (!address) return '';
  if (address.length <= size * 2) return address;
  return `${address.slice(0, size + 2)}...${address.slice(-size)}`;
}

export function parseLookupTokenId(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const tokenId = Number(trimmed);
  if (!Number.isInteger(tokenId)) return null;
  if (tokenId < FRIGHT_CLUB_MIN_TOKEN_ID || tokenId > FRIGHT_CLUB_MAX_TOKEN_ID) {
    return null;
  }
  return tokenId;
}

export interface FaceStateUriStatus {
  id: FaceStateId;
  label: string;
  uri: string;
  configured: boolean;
  distinct: boolean;
  sharedWith: string[];
}

export function describeFaceStateUris(
  uris: Array<string | undefined | null>
): FaceStateUriStatus[] {
  const normalized = FACE_STATES.map((state, index) =>
    normalizeBaseUri(uris[index])
  );

  return FACE_STATES.map((state, index) => {
    const uri = normalized[index];
    const configured = uri.length > 0;
    const sharedWith = configured
      ? FACE_STATES.filter(
          (other, otherIndex) =>
            otherIndex !== index && normalized[otherIndex] === uri
        ).map((other) => other.label)
      : [];

    return {
      id: state.id,
      label: state.label,
      uri,
      configured,
      distinct: configured && sharedWith.length === 0,
      sharedWith,
    };
  });
}

export function formatTxError(error: unknown): string {
  if (!error) return 'The transaction failed. Please try again.';
  if (typeof error === 'string') return error;

  const maybe = error as {
    shortMessage?: string;
    message?: string;
    cause?: { shortMessage?: string; message?: string };
  };

  const message =
    maybe.shortMessage ||
    maybe.cause?.shortMessage ||
    maybe.message ||
    maybe.cause?.message ||
    'The transaction failed. Please try again.';

  if (/user rejected|denied|rejected the request/i.test(message)) {
    return 'The wallet request was cancelled.';
  }

  return message;
}
