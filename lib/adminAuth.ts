import { timingSafeEqual } from 'crypto';
import type { NextApiRequest, NextApiResponse } from 'next';

function readProvidedSecret(req: NextApiRequest): string | undefined {
  const headerSecret = req.headers['x-admin-secret'];
  if (typeof headerSecret === 'string' && headerSecret.length > 0) {
    return headerSecret;
  }

  const authorization = req.headers.authorization;
  if (typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
    const token = authorization.slice('Bearer '.length).trim();
    return token.length > 0 ? token : undefined;
  }

  return undefined;
}

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

/**
 * Reject unauthenticated requests. Admin routes fail closed when
 * ADMIN_API_SECRET is missing or the caller does not present it.
 * The secret must never be prefixed with NEXT_PUBLIC_.
 */
export function requireAdminSecret(
  req: NextApiRequest,
  res: NextApiResponse
): boolean {
  const expected = process.env.ADMIN_API_SECRET;
  const provided = readProvidedSecret(req);

  if (!expected || !provided || !secretsMatch(provided, expected)) {
    res.status(403).json({ error: 'Forbidden' });
    return false;
  }

  return true;
}
