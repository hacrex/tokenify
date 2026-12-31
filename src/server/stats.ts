// Pure helpers for the public stats endpoint.

export interface PublicStats {
  /** mainnet tokens created through MemeByte and verified on-chain */
  tokens: number;
  /** how many of them gave up mint authority */
  mintRevoked: number;
}

/** PostgREST answers count queries with a header like "0-0/42" or "*\/42". Returns null when it cannot be read. */
export const parseContentRange = (header: string | null): number | null => {
  if (!header) return null;
  const total = header.split('/')[1];
  if (!total || total === '*') return null;
  const n = Number(total);
  return Number.isInteger(n) && n >= 0 ? n : null;
};

export const toPublicStats = (tokens: number | null, mintRevoked: number | null): PublicStats | null => {
  if (tokens === null || mintRevoked === null) return null;
  return { tokens, mintRevoked: Math.min(mintRevoked, tokens) };
};

/** Whole-number percentage, or null when there is nothing to divide */
export const percent = (part: number, whole: number): number | null => (whole > 0 ? Math.round((part / whole) * 100) : null);
