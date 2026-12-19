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

  it('charges 0.1 SOL per revoked authority in exact lamports', () => {
    expect(getFeeBreakdown({ freeze: false, mint: true, update: true }).totalLamports).toBe(100_000_000);
    expect(getFeeBreakdown({ freeze: false, mint: false, update: true }).totalLamports).toBe(200_000_000);
    // 0.1 + 0.1 + 0.1 would be 0.30000000000000004 with floats
    const all = getFeeBreakdown({ freeze: false, mint: false, update: false });
    expect(all.totalLamports).toBe(300_000_000);
    expect(all.totalSol).toBe(0.3);
    expect(all.lines).toHaveLength(3);
  });
});
