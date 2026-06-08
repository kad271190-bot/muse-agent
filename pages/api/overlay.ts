import type { NextApiRequest, NextApiResponse } from 'next';

// This endpoint handles saving overlay text config
// Actual canvas overlay is done client-side for performance

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { config } = req.body;
  // In production, save to DB. For now just echo back.
  res.status(200).json({ success: true, config });
}
