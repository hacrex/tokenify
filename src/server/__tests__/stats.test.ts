import { describe, expect, it } from 'vitest';
import { parseContentRange, percent, toPublicStats } from '../stats';

describe('stats helpers', () => {
  it('reads PostgREST count headers', () => {
    expect(parseContentRange('0-0/42')).toBe(42);
    expect(parseContentRange('*/0')).toBe(0);
    expect(parseContentRange('0-9/*')).toBeNull();
    expect(parseContentRange(null)).toBeNull();
    expect(parseContentRange('garbage')).toBeNull();
  });

  it('never reports more revoked than created', () => {
    expect(toPublicStats(10, 12)).toEqual({ tokens: 10, mintRevoked: 10 });
    expect(toPublicStats(null, 1)).toBeNull();
  });

  it('computes percentages safely', () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBeNull();
  });
});
