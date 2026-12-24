const DEFAULT_GATEWAYS = [
  'https://gateway.pinata.cloud/ipfs/',
  'https://ipfs.filebase.io/ipfs/',
  'https://ipfs.io/ipfs/',
  'https://dweb.link/ipfs/',
  'https://w3s.link/ipfs/',
];

const CID_V0 = /^(Qm[1-9A-HJ-NP-Za-km-z]{44})(.*)$/;
const CID_V1_BAFY = /^(bafy[a-z2-7]{55})(.*)$/i;
const CID_V1_GENERIC = /^(b[a-z2-7]{58,})(\d+(?:\.[A-Za-z0-9]+)?)$/i;

export interface NftMetadata {
  name?: string;
  description?: string;
  image?: string;
  animation_url?: string;
  attributes?: Array<{ trait_type?: string; value?: string | number }>;
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function gatewayList(): string[] {
  const configured = (process.env.NEXT_PUBLIC_IPFS_GATEWAY || '').trim();
  const normalizedConfigured = configured
    ? configured.endsWith('/')
      ? configured
      : `${configured}/`
    : '';
  return unique([normalizedConfigured, ...DEFAULT_GATEWAYS]);
}

function stripIpfsPrefix(value: string): string {
  return value
    .replace(/^ipfs:\/\//i, '')
    .replace(/^ipfs\//i, '')
    .replace(/^\/+/, '');
}

export function splitIpfsPath(raw: string): { cid: string; path: string } | null {
  const value = stripIpfsPrefix(raw.trim());
  if (!value) return null;

  if (value.includes('/')) {
    const [cid, ...rest] = value.split('/');
    if (!cid) return null;
    return { cid, path: rest.join('/') };
  }

  const v0 = value.match(CID_V0);
  if (v0) {
    return { cid: v0[1], path: v0[2].replace(/^\//, '') };
  }

  const bafy = value.match(CID_V1_BAFY);
  if (bafy) {
    return { cid: bafy[1], path: bafy[2].replace(/^\//, '') };
  }

  const generic = value.match(CID_V1_GENERIC);
  if (generic) {
    return { cid: generic[1], path: generic[2].replace(/^\//, '') };
  }

  if (/^(Qm|baf|bae|bafy|bafk)/i.test(value)) {
    return { cid: value, path: '' };
  }

  return null;
}

function joinGateway(gateway: string, cid: string, path: string): string {
  const base = gateway.endsWith('/') ? gateway : `${gateway}/`;
  return path ? `${base}${cid}/${path}` : `${base}${cid}`;
}

function rewriteKnownGateway(url: string): string[] {
  try {
    const parsed = new URL(url);
    const ipfsMatch = parsed.pathname.match(/\/ipfs\/(.+)$/i);
    if (!ipfsMatch) return [url];
    const split = splitIpfsPath(ipfsMatch[1]);
    if (!split) return [url];
    return unique([
      url,
      ...gatewayList().map((gateway) => joinGateway(gateway, split.cid, split.path)),
    ]);
  } catch {
    return [url];
  }
}

export function resolveMediaCandidates(uri: string | undefined | null): string[] {
  const value = (uri ?? '').trim();
  if (!value) return [];

  if (/^https?:\/\//i.test(value)) {
    return rewriteKnownGateway(value);
  }

  if (/^data:/i.test(value)) {
    return [value];
  }

  const split = splitIpfsPath(value);
  if (!split) {
    return [value];
  }

  return gatewayList().map((gateway) => joinGateway(gateway, split.cid, split.path));
}

async function fetchFirstOk(urls: string[], accept: string): Promise<Response | null> {
  if (urls.length === 0) return null;

  const attempts = urls.map(async (url) => {
    const response = await fetch(url, {
      headers: { Accept: accept },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      throw new Error(`Gateway ${url} returned ${response.status}`);
    }
    return response;
  });

  try {
    return await Promise.any(attempts);
  } catch {
    return null;
  }
}

export async function fetchNftMetadata(
  tokenUri: string | undefined | null
): Promise<NftMetadata | null> {
  const candidates = resolveMediaCandidates(tokenUri);
  if (candidates.length === 0) return null;

  const response = await fetchFirstOk(candidates, 'application/json');
  if (!response) return null;

  try {
    return (await response.json()) as NftMetadata;
  } catch {
    return null;
  }
}

export function isVideoUri(uri: string | undefined | null): boolean {
  const value = (uri ?? '').toLowerCase();
  return (
    value.includes('.mp4') ||
    value.includes('.webm') ||
    value.includes('.mov') ||
    value.startsWith('data:video/')
  );
}
