import { describe, expect, it } from 'vitest';
import { getFeeBreakdown, isRevoked } from '../feeCalculation';

describe('getFeeBreakdown', () => {
  it('charges nothing when all authorities are kept', () => {
    expect(getFeeBreakdown({ freeze: true, mint: true, update: true }).totalLamports).toBe(0);
  });

  it('treats undefined as keep (free)', () => {
    expect(getFeeBreakdown(undefined).totalLamports).toBe(0);
    expect(isRevoked({}, 'mint')).toBe(false);
  });

  it('charges one flat 0.15 SOL however many authorities are revoked', () => {
    expect(getFeeBreakdown({ freeze: false, mint: true, update: true }).totalLamports).toBe(150_000_000);
    expect(getFeeBreakdown({ freeze: false, mint: false, update: true }).totalLamports).toBe(150_000_000);
    const all = getFeeBreakdown({ freeze: false, mint: false, update: false });
    expect(all.totalLamports).toBe(150_000_000);
    expect(all.totalSol).toBe(0.15);
    expect(all.lines).toHaveLength(1);
    expect(all.lines[0].key).toBe('flat');
  });
});
