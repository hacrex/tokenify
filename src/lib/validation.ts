
import { TokenParams } from '@/types/token';
import { toRawAmount } from '@/utils/token/amounts';

// Metaplex Token Metadata limits (bytes). Measured in UTF-8 bytes, not characters.
export const MAX_NAME_BYTES = 32;
export const MAX_SYMBOL_BYTES = 10;
export const MAX_URI_BYTES = 200;

const byteLength = (value: string): number => new TextEncoder().encode(value).length;

export type TokenParamErrors = Partial<Record<'name' | 'symbol' | 'supply' | 'decimals' | 'website', string>>;

export function validateTokenParams(params: TokenParams): { valid: boolean; errors: TokenParamErrors } {
  const errors: TokenParamErrors = {};

  const name = params.name?.trim() ?? '';
  if (!name) errors.name = 'Token name is required.';
  else if (byteLength(name) > MAX_NAME_BYTES) errors.name = `Name must be at most ${MAX_NAME_BYTES} bytes.`;

  const symbol = params.symbol?.trim() ?? '';
  if (!symbol) errors.symbol = 'Token symbol is required.';
  else if (byteLength(symbol) > MAX_SYMBOL_BYTES) errors.symbol = `Symbol must be at most ${MAX_SYMBOL_BYTES} bytes.`;

  if (!Number.isInteger(params.decimals) || params.decimals < 0 || params.decimals > 9) {
    errors.decimals = 'Decimals must be a whole number between 0 and 9.';
  }

  try {
    toRawAmount(String(params.supply ?? ''), params.decimals);
  } catch (err) {
    errors.supply = err instanceof Error ? err.message : 'Invalid supply.';
  }

  if (params.website) {
    try {
      const url = new URL(params.website);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('bad protocol');
    } catch {
      errors.website = 'Website must be a valid http(s) URL.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
