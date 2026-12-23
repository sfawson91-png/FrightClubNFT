import { NextApiRequest, NextApiResponse } from 'next';
import { sql } from '@vercel/postgres';
import { requireAdminSecret } from '../../lib/adminAuth';

type ApiResponse<T> = {
  data?: T;
  error?: string;
};

export default async function handler(
  request: NextApiRequest,
  response: NextApiResponse
) {
  if (!requireAdminSecret(request, response)) {
    return;
  }

  try {
    await sql`
      CREATE TABLE UserData (
        id SERIAL PRIMARY KEY,
        userID TEXT NOT NULL,
        address TEXT NOT NULL,
        ipAddress TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;

    return response.status(200).json({ data: 'UserData table created' });
  } catch (error) {
    const apiResponse: ApiResponse<null> = {
      error: 'Internal server error',
    };
    return response.status(500).json(apiResponse);
  }
}
