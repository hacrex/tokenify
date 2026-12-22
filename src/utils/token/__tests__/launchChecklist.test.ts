import { describe, expect, it } from 'vitest';
import type { TokenReport } from '../inspectToken';
import { MANUAL_ITEMS, onChainChecklist, progress } from '../launchChecklist';

const base: TokenReport = {
  mint: 'M',
  program: 'Token',
  decimals: 9,
  supplyRaw: '1',
  mintAuthority: null,
  freezeAuthority: null,
  metadata: { pda: 'p', name: 'N', symbol: 'S', uri: 'https://x/y.json', isMutable: false, updateAuthority: '' },
  extensions: [],
  topHolders: [{ address: 'a', amount: '1', percent: 10 }],
  top1Percent: 10,
  top10Percent: 10,
  flags: [],
};
const find = (r: TokenReport, id: string) => onChainChecklist(r).find((i) => i.id === id)!;

describe('onChainChecklist', () => {
  it('marks a fully locked, spread-out token as done', () => {
    const items = onChainChecklist(base);
    expect(items.every((i) => i.done === true)).toBe(true);
    expect(items.some((i) => i.fix)).toBe(false);
  });

  it('flags active authorities and points at the fix', () => {
    const r = { ...base, mintAuthority: 'x', freezeAuthority: 'y', metadata: { ...base.metadata!, isMutable: true } };
    expect(find(r, 'mint-revoked')).toMatchObject({ done: false, fix: 'revoke-mint' });
    expect(find(r, 'freeze-revoked')).toMatchObject({ done: false, fix: 'revoke-freeze' });
    expect(find(r, 'metadata-locked')).toMatchObject({ done: false, fix: 'revoke-update' });
  });

  it('handles missing metadata and empty uri', () => {
    expect(find({ ...base, metadata: null }, 'metadata').done).toBe(false);
    expect(find({ ...base, metadata: null }, 'metadata-locked').done).toBeNull();
    expect(find({ ...base, metadata: { ...base.metadata!, uri: '' } }, 'metadata').done).toBe(false);
  });

  it('flags concentration above 20% and omits the item when holders are unknown', () => {
    expect(find({ ...base, top1Percent: 55 }, 'distribution').done).toBe(false);
    expect(onChainChecklist({ ...base, topHolders: [] }).some((i) => i.id === 'distribution')).toBe(false);
  });

  it('adds an explain-to-buyers item for risky extensions only', () => {
    expect(onChainChecklist({ ...base, extensions: ['MetadataPointer'] }).some((i) => i.id === 'extensions')).toBe(false);
    const r = { ...base, extensions: ['TransferFeeConfig', 'MetadataPointer'] };
    expect(find(r, 'extensions').detail).toContain('TransferFeeConfig');
  });
});

describe('progress', () => {
  it('counts chain items plus ticked manual items, ignoring unknowns', () => {
    const items = onChainChecklist({ ...base, extensions: ['TransferHook'] }); // extensions item is null
    const empty = progress(items, {});
    expect(empty.total).toBe(items.length - 1 + MANUAL_ITEMS.length);
    expect(empty.done).toBe(items.length - 1);
    expect(progress(items, { liquidity: true }).done).toBe(empty.done + 1);
  });
});
