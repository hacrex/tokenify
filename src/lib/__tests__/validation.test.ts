import { describe, expect, it } from 'vitest';
import { validateTokenParams } from '../validation';

const base = { name: 'Meme Coin', symbol: 'MEME', supply: '1000000', decimals: 9 };

describe('validateTokenParams', () => {
  it('accepts a normal token', () => {
    expect(validateTokenParams(base).valid).toBe(true);
  });

  it('requires name and symbol', () => {
    const { errors } = validateTokenParams({ ...base, name: ' ', symbol: '' });
    expect(errors.name).toBeDefined();
    expect(errors.symbol).toBeDefined();
  });

  it('measures limits in bytes, not characters', () => {
    // 11 emoji = 44 bytes, over the 32 byte name limit even though it is only 11 characters
    expect(validateTokenParams({ ...base, name: '🚀'.repeat(11) }).errors.name).toBeDefined();
    expect(validateTokenParams({ ...base, symbol: 'ABCDEFGHIJK' }).errors.symbol).toBeDefined();
  });

  it('rejects supplies that overflow u64 for the chosen decimals', () => {
    expect(validateTokenParams({ ...base, supply: '99999999999' }).errors.supply).toBeDefined();
    expect(validateTokenParams({ ...base, supply: '99999999999', decimals: 0 }).valid).toBe(true);
  });

  it('rejects non-http website schemes', () => {
    expect(validateTokenParams({ ...base, website: 'javascript:alert(1)' }).errors.website).toBeDefined();
    expect(validateTokenParams({ ...base, website: 'https://example.com' }).valid).toBe(true);
  });
});
