// AI branding studio: name ideas and a simple SVG logo.
//
// POST /.netlify/functions/studio
//   { kind: "names", theme, style }            -> { ideas: [{ name, symbol, tagline }] }
//   { kind: "logo",  theme, style, symbol? }   -> { svg }
//   { kind: "social", theme, style, name, symbol } -> { kit: { tweet, telegram, bio } }
//
// Whatever the model returns is validated before it leaves this function (see
// src/server/studio.ts). Key stays on the server (ANTHROPIC_API_KEY).

import {
  LOGO_SYSTEM,
  NAMES_SYSTEM,
  logoPrompt,
  namesPrompt,
  parseNameIdeas,
  parseSocialKit,
  SOCIAL_SYSTEM,
  socialPrompt,
  parseStudioRequest,
  sanitizeSvg,
} from '../../src/server/studio';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;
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

async function ask(apiKey: string, system: string, user: string, maxTokens: number): Promise<string | null> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.AI_STUDIO_MODEL || process.env.AI_MODEL || 'claude-haiku-5-5',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) {
    console.error('studio upstream status', res.status);
    return null;
  }
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim() || null;
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return json(501, { error: 'The AI studio is not configured.' });

  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return json(403, { error: 'Forbidden' });

  const client = (req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (limited(client)) return json(429, { error: 'Too many requests. Try again in a minute.' });

  let parsed;
  try {
    const raw = await req.text();
    if (raw.length > 2000) return json(413, { error: 'Request too large.' });
    parsed = parseStudioRequest(JSON.parse(raw));
  } catch {
    parsed = null;
  }
  if (!parsed) return json(400, { error: 'Describe your idea in 3 to 200 characters.' });

  try {
    if (parsed.kind === 'names') {
      const text = await ask(apiKey, NAMES_SYSTEM, namesPrompt(parsed), 700);
      const ideas = text ? parseNameIdeas(text) : [];
      if (ideas.length === 0) return json(502, { error: 'No usable ideas came back. Try again.' });
      return json(200, { ideas });
    }

    if (parsed.kind === 'social') {
      const text = await ask(apiKey, SOCIAL_SYSTEM, socialPrompt(parsed), 700);
      const kit = text ? parseSocialKit(text) : null;
      if (!kit) return json(502, { error: 'No usable posts came back. Try again.' });
      return json(200, { kit });
    }

    const text = await ask(apiKey, LOGO_SYSTEM, logoPrompt(parsed), 3500);
    const svg = text ? sanitizeSvg(text) : null;
    if (!svg) return json(502, { error: 'The logo came back in an unusable form. Try again.' });
    return json(200, { svg });
  } catch (err) {
    console.error('studio failed', err);
    return json(502, { error: 'The studio is unavailable right now.' });
  }
};

export const __resetRateLimit = () => hits.clear();
