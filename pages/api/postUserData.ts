import { sql } from '@vercel/postgres';
import { NextApiResponse, NextApiRequest } from 'next';
import { requireAdminSecret } from '../../lib/adminAuth';

export default async function handler(
  request: NextApiRequest,
  response: NextApiResponse
) {
  if (!requireAdminSecret(request, response)) {
    return;
  }

  if (request.method === 'POST') {
    try {
      const { userID, address, ipAddress } = request.body;
      if (!userID || !address) {
        return response.status(400).json({ error: 'UserID and address are required' });
      }

      await sql`
        INSERT INTO UserData (userID, address, ipAddress)
        VALUES (${userID}, ${address}, ${ipAddress});
      `;

      return response.status(200).json({ success: true });
    } catch (error) {
      return response.status(500).json({ error: 'Internal server error' });
    }
  } else {
    return response.status(405).json({ error: 'Method not allowed' });
  }
}
