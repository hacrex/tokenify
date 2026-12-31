// Public, read-only counts for the landing page.
//
// GET /.netlify/functions/stats  ->  { tokens, mintRevoked }   (mainnet only)
//
// Uses the same SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY as record-token, but returns only two
// aggregate numbers. If recording is not configured it answers 501 and the page keeps its static strip.

import { parseContentRange, toPublicStats } from '../../src/server/stats';

const json = (status: number, body: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'GET') return json(405, { error: 'Method not allowed' });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return json(501, { error: 'Stats are not configured.' });

  const count = async (filter: string): Promise<number | null> => {
    const res = await fetch(`${url}/rest/v1/tokens?select=id&network=eq.mainnet${filter}`, {
      method: 'HEAD',
      headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' },
    });
    return res.ok ? parseContentRange(res.headers.get('content-range')) : null;
  };

  try {
    const [tokens, mintRevoked] = await Promise.all([count(''), count('&mint_authority_revoked=eq.true')]);
    const stats = toPublicStats(tokens, mintRevoked);
    return stats ? json(200, stats, 'public, max-age=300') : json(502, { error: 'Could not read stats.' });
  } catch {
    return json(502, { error: 'Could not read stats.' });
  }
};
