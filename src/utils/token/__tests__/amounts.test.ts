import { describe, expect, it } from 'vitest';
import { formatMaxSupply, maxSupplyForDecimals, toRawAmount, U64_MAX } from '../amounts';

describe('toRawAmount', () => {
  it('converts whole supplies exactly', () => {
    expect(toRawAmount('1000000', 9)).toBe(BigInt('1000000000000000'));
    expect(toRawAmount('1', 0)).toBe(BigInt(1));
  });

  it('is exact where floating point is not (above 2^53)', () => {
    // 123456789 * 1e9 = 123456789000000000, which parseFloat * 10**9 cannot represent exactly
    expect(toRawAmount('123456789', 9)).toBe(BigInt('123456789000000000'));
  });

  it('handles fractional supplies up to the decimals', () => {
    expect(toRawAmount('1.5', 2)).toBe(BigInt(150));
    expect(() => toRawAmount('1.555', 2)).toThrow(/at most 2 decimal/);
  });

  it('rejects zero, negatives and junk', () => {
    expect(() => toRawAmount('0', 9)).toThrow();
    expect(() => toRawAmount('-5', 9)).toThrow();
    expect(() => toRawAmount('abc', 9)).toThrow();
    expect(() => toRawAmount('', 9)).toThrow();
    expect(() => toRawAmount('1', 10)).toThrow(/between 0 and 9/);
  });

  it('enforces the u64 limit', () => {
    const max = maxSupplyForDecimals(9).toString();
    expect(toRawAmount(max, 9) <= U64_MAX).toBe(true);
    expect(() => toRawAmount((maxSupplyForDecimals(9) + BigInt(1)).toString(), 9)).toThrow(/too large/);
    expect(formatMaxSupply(9)).toBe('18,446,744,073');
  });
});
