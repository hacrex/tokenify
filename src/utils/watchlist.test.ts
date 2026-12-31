import { beforeEach, describe, expect, it } from 'vitest';
import { addWatch, authorityChanges, isWatched, readWatchlist, removeWatch } from './watchlist';

const store: Record<string, string> = {};
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = v; },
  } as Storage;
});

describe('watchlist', () => {
  it('adds, dedupes and removes', () => {
    addWatch({ mint: 'A', label: 'A', mintAuthority: null, freezeAuthority: null });
    addWatch({ mint: 'A', label: 'A2', mintAuthority: null, freezeAuthority: null });
    expect(readWatchlist()).toHaveLength(1);
    expect(isWatched('A')).toBe(true);
    removeWatch('A');
    expect(isWatched('A')).toBe(false);
  });

  it('survives corrupted storage', () => {
    store['memebyte.watchlist'] = '{nope';
    expect(readWatchlist()).toEqual([]);
  });

  it('reports authority changes', () => {
    expect(authorityChanges({ mintAuthority: 'X', freezeAuthority: null }, { mintAuthority: null, freezeAuthority: null })).toEqual(['Mint authority revoked']);
    expect(authorityChanges({ mintAuthority: null, freezeAuthority: null }, { mintAuthority: 'Y', freezeAuthority: null })).toEqual(['Mint authority changed']);
    expect(authorityChanges({ mintAuthority: null, freezeAuthority: null }, { mintAuthority: null, freezeAuthority: null })).toEqual([]);
  });
});
