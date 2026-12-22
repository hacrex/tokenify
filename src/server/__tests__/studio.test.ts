import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { __resetRateLimit } from '../../../netlify/functions/studio';
import { parseNameIdeas, parseStudioRequest, sanitizeSvg } from '../studio';

const GOOD =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff0"/><stop offset="1" stop-color="#f60"/></linearGradient></defs><circle cx="256" cy="256" r="250" fill="url(#g)"/><path d="M100 300 Q256 100 412 300" stroke="#222" stroke-width="12" fill="none"/></svg>';

describe('sanitizeSvg', () => {
  it('keeps a plain shapes-only logo', () => {
    const out = sanitizeSvg(GOOD);
    expect(out).toContain('<circle');
    expect(out).toContain('fill="url(#g)"');
    expect(out).toContain('viewBox="0 0 512 512"');
    expect(out).toContain('<linearGradient');
  });

  it('strips markdown fences and surrounding chatter', () => {
    expect(sanitizeSvg('Here you go:\n```svg\n' + GOOD + '\n```')).toContain('<circle');
  });

  it('drops anything before or after the svg, and the output is always rebuilt', () => {
    const out = sanitizeSvg('<!DOCTYPE svg><?xml version="1.0"?>' + GOOD + '<script>alert(1)</script>');
    expect(out).not.toMatch(/DOCTYPE|script|<\?xml/);
    expect(out!.startsWith('<svg')).toBe(true);
    expect(out!.endsWith('</svg>')).toBe(true);
  });

  it.each([
    ['script element', GOOD.replace('<defs>', '<script>alert(1)</script><defs>')],
    ['event handler', GOOD.replace('<circle', '<circle onload="alert(1)"')],
    ['foreignObject', GOOD.replace('</svg>', '<foreignObject></foreignObject></svg>')],
    ['image element', GOOD.replace('</svg>', '<image href="https://evil.example/x.png"/></svg>')],
    ['href attribute', GOOD.replace('<circle', '<circle href="https://evil.example"')],
    ['external url()', GOOD.replace('url(#g)', 'url(https://evil.example/x)')],
    ['javascript value', GOOD.replace('fill="none"', 'fill="javascript:alert(1)"')],
    ['style attribute', GOOD.replace('<circle', '<circle style="fill:red"')],
    ['text element', GOOD.replace('</svg>', '<text>hi</text></svg>')],
    ['entity', GOOD.replace('#222', '&#35;222')],
    ['comment', GOOD.replace('<defs>', '<!-- x --><defs>')],
    ['doctype inside', GOOD.replace('<defs>', '<!DOCTYPE x><defs>')],
    ['stray text', GOOD.replace('<defs>', 'hello<defs>')],
    ['unclosed element', GOOD.replace('</svg>', '')],
    ['nested svg', GOOD.replace('<defs>', '<svg viewBox="0 0 512 512"><defs>').replace('</svg>', '</svg></svg>')],
    ['wrong viewBox', GOOD.replace('0 0 512 512', '0 0 10 10')],
    ['too large', GOOD.replace('<defs>', '<defs>' + '<g/>'.repeat(10_000))],
  ])('rejects %s', (_name, svg) => {
    expect(sanitizeSvg(svg)).toBeNull();
  });
});

describe('parseNameIdeas', () => {
  const ok = { name: 'Moon Cat', symbol: 'mcat', tagline: 'Purr to the moon' };
  it('accepts a JSON array even inside fences, uppercases symbols', () => {
    const ideas = parseNameIdeas('```json\n' + JSON.stringify([ok]) + '\n```');
    expect(ideas).toEqual([{ name: 'Moon Cat', symbol: 'MCAT', tagline: 'Purr to the moon' }]);
  });
  it('drops over-length, bad symbols and duplicates', () => {
    const ideas = parseNameIdeas(
      JSON.stringify([ok, { ...ok, name: 'Other' }, { name: 'x'.repeat(40), symbol: 'AAA' }, { name: 'Bad', symbol: 'a b!' }, { name: 'Z', symbol: 'ZZZZZZZZZZZZ' }, 'nope'])
    );
    expect(ideas.map((i) => i.symbol)).toEqual(['MCAT']);
  });
  it('returns nothing for non-JSON', () => {
    expect(parseNameIdeas('sorry')).toEqual([]);
    expect(parseNameIdeas('[not json]')).toEqual([]);
  });
});

describe('parseStudioRequest', () => {
  it('validates theme length and defaults the style', () => {
    expect(parseStudioRequest({ kind: 'names', theme: 'a frog in space' })).toEqual({ kind: 'names', theme: 'a frog in space', style: 'cool' });
    expect(parseStudioRequest({ kind: 'names', theme: 'hi' })).toBeNull();
    expect(parseStudioRequest({ kind: 'names', theme: 'x'.repeat(201) })).toBeNull();
    expect(parseStudioRequest({ kind: 'other', theme: 'a frog in space' })).toBeNull();
  });
  it('flattens control characters', () => {
    expect(parseStudioRequest({ kind: 'names', theme: 'line1\n\nline2\u0000x', style: 'cute' })).toMatchObject({ theme: 'line1 line2 x' });
  });
});

const call = (body: unknown, headers: Record<string, string> = {}) =>
  handler(new Request('https://memebyte.fun/.netlify/functions/studio', {
    method: 'POST',
    headers: { host: 'memebyte.fun', 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  }));

const modelSays = (text: string) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ content: [{ type: 'text', text }] }), { status: 200 })));

describe('studio function', () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'k';
    __resetRateLimit();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.ANTHROPIC_API_KEY;
  });

  it('501 without key, 400 on bad input, 403 on other origin', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect((await call({ kind: 'names', theme: 'frog king' })).status).toBe(501);
    process.env.ANTHROPIC_API_KEY = 'k';
    expect((await call({ kind: 'names', theme: 'x' })).status).toBe(400);
    expect((await call({ kind: 'names', theme: 'frog king' }, { origin: 'https://evil.example' })).status).toBe(403);
  });

  it('returns validated name ideas', async () => {
    modelSays(JSON.stringify([{ name: 'Frog King', symbol: 'FROGK', tagline: 'Ribbit' }]));
    expect(await (await call({ kind: 'names', theme: 'frog king' })).json()).toEqual({ ideas: [{ name: 'Frog King', symbol: 'FROGK', tagline: 'Ribbit' }] });
  });

  it('returns a sanitized logo and refuses a dangerous one', async () => {
    modelSays(GOOD);
    expect(await (await call({ kind: 'logo', theme: 'frog king' })).json()).toMatchObject({ svg: expect.stringContaining('<circle') });
    modelSays(GOOD.replace('<defs>', '<script>x</script><defs>'));
    expect((await call({ kind: 'logo', theme: 'frog king' })).status).toBe(502);
  });

  it('rate limits after 5 requests a minute', async () => {
    modelSays(JSON.stringify([{ name: 'A', symbol: 'AAA', tagline: '' }]));
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await call({ kind: 'names', theme: 'frog king' }, { 'x-forwarded-for': '9.9.9.9' })).status);
    expect(statuses.filter((s) => s === 429)).toHaveLength(2);
  });
});

describe('social kit', () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'k';
    __resetRateLimit();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.ANTHROPIC_API_KEY;
  });
  const kit = { tweet: 'Meet Frog King, a meme coin made for fun. #memecoin', telegram: 'Welcome to the pond! Just a meme coin for laughs.', bio: 'Frog King: a meme coin for fun.' };

  it('parses and validates a good kit', async () => {
    const { parseSocialKit } = await import('../studio');
    expect(parseSocialKit(JSON.stringify(kit))).toEqual(kit);
    expect(parseSocialKit('```json\n' + JSON.stringify(kit) + '\n```')).toEqual(kit);
  });

  it('refuses pump promises, missing fields and overlong posts', async () => {
    const { parseSocialKit } = await import('../studio');
    for (const bad of [
      { ...kit, tweet: 'This will 100x, to the moon!' },
      { ...kit, telegram: 'Guaranteed profit for early holders' },
      { ...kit, bio: 'Risk-free fun' },
      { ...kit, bio: '' },
      { ...kit, tweet: 'x'.repeat(281) },
    ]) expect(parseSocialKit(JSON.stringify(bad))).toBeNull();
    expect(parseSocialKit('not json')).toBeNull();
  });

  it('needs a name and symbol to ask for posts', async () => {
    const { parseStudioRequest } = await import('../studio');
    expect(parseStudioRequest({ kind: 'social', theme: 'frog king' })).toBeNull();
    expect(parseStudioRequest({ kind: 'social', theme: 'frog king', name: 'Frog King', symbol: 'fr!og' })).toMatchObject({ kind: 'social', symbol: 'frog' });
  });

  it('function returns a vetted kit and rejects a hype one', async () => {
    modelSays(JSON.stringify(kit));
    expect(await (await call({ kind: 'social', theme: 'frog king', name: 'Frog King', symbol: 'FROG' })).json()).toEqual({ kit });
    modelSays(JSON.stringify({ ...kit, tweet: 'Next 1000x gem, to the moon' }));
    expect((await call({ kind: 'social', theme: 'frog king', name: 'Frog King', symbol: 'FROG' })).status).toBe(502);
  });
});
