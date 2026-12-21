// Plain-language explanations of token facts and transactions.
//
// POST /.netlify/functions/explain   body: structured facts (see src/server/explainInput.ts)
// -> { text }
//
// The model key stays on the server (ANTHROPIC_API_KEY). The browser can send only a fixed set
// of yes/no and number fields, never free text, and the answer is shown as plain text.
// Optional: AI_MODEL (default claude-haiku-5-5).

import { SYSTEM_PROMPT, buildUserPrompt, parseExplainFacts } from '../../src/server/explainInput';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

// Best-effort limit per client. A serverless instance may be recycled, so this is a brake, not a
// guarantee. Put a real rate limit in front for production.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const hits = new Map<string, number[]>();

function limited(key: string, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent);
    return true;
  }
  hits.set(key, [...recent, now]);
  if (hits.size > 5000) hits.clear();
  return false;
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return json(501, { error: 'AI explanations are not configured.' });

  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return json(403, { error: 'Forbidden' });

  const client = (req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (limited(client)) return json(429, { error: 'Too many requests. Try again in a minute.' });

  let raw: string;
  try {
    raw = await req.text();
    if (raw.length > 4000) return json(413, { error: 'Request too large.' });
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  let facts;
  try {
    facts = parseExplainFacts(JSON.parse(raw));
  } catch {
    facts = null;
  }
  if (!facts) return json(400, { error: 'Invalid facts.' });

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-haiku-5-5',
        max_tokens: 300,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserPrompt(facts) }],
      }),
    });
    if (!res.ok) {
      console.error('explain upstream status', res.status);
      return json(502, { error: 'The explanation service is unavailable right now.' });
    }
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join(' ').trim();
    if (!text) return json(502, { error: 'No explanation was produced.' });
    return json(200, { text: text.slice(0, 1200) });
  } catch (err) {
    console.error('explain failed', err);
    return json(502, { error: 'The explanation service is unavailable right now.' });
  }
};

// exported for tests
export const __resetRateLimit = () => hits.clear();
