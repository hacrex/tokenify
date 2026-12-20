import { describe, expect, it } from 'vitest';
import { Keypair } from '@solana/web3.js';
import { aggregateHolders, decodeSlice } from '../holders';
import { holdersToAirdropCsv, holdersToCsv } from '../export';
import { countByOwner, parseMintList } from '../nft';

const key = () => Keypair.generate().publicKey;
const B = (n: number | string) => BigInt(n);

describe('decodeSlice', () => {
  it('reads owner and little-endian amount', () => {
    const owner = key();
    const data = new Uint8Array(40);
    data.set(owner.toBytes(), 0);
    new DataView(data.buffer).setBigUint64(32, BigInt('18446744073709551615'), true);
    expect(decodeSlice(data)).toEqual({ owner: owner.toBase58(), raw: BigInt('18446744073709551615') });
  });
});

describe('aggregateHolders', () => {
  const a = key().toBase58();
  const b = key().toBase58();
  it('sums accounts per owner, drops empty ones and sorts largest first', () => {
    const result = aggregateHolders([
      { owner: a, raw: B(5) },
      { owner: b, raw: B(20) },
      { owner: a, raw: B(10) },
      { owner: b, raw: B(0) },
    ]);
    expect(result.emptyAccounts).toBe(1);
    expect(result.holders).toEqual([
      { owner: b, raw: B(20) },
      { owner: a, raw: B(15) },
    ]);
  });
  it('applies a minimum balance to the owner total', () => {
    expect(aggregateHolders([{ owner: a, raw: B(5) }, { owner: b, raw: B(20) }], B(10)).holders).toHaveLength(1);
  });
});

describe('exports', () => {
  const holders = [
    { owner: key().toBase58(), raw: B(3_000_000) },
    { owner: key().toBase58(), raw: B(1_000_000) },
  ];
  it('writes a CSV with exact balances and shares', () => {
    const lines = holdersToCsv(holders, 6).trim().split('\n');
    expect(lines[0]).toBe('owner,balance,share_percent');
    expect(lines[1].endsWith(',3,75.00')).toBe(true);
    expect(lines[2].endsWith(',1,25.00')).toBe(true);
  });
  it('equal airdrop gives everyone the same amount', () => {
    const { csv, rows } = holdersToAirdropCsv(holders, { kind: 'equal', amount: '10' });
    expect(rows).toBe(2);
    expect(csv.split('\n').slice(1).every((l) => l.endsWith(',10'))).toBe(true);
  });
  it('proportional airdrop rounds down and never exceeds the pool', () => {
    const { csv } = holdersToAirdropCsv(holders, { kind: 'proportional', pool: '100' });
    const amounts = csv.split('\n').slice(1).map((l) => l.split(',')[1]);
    expect(amounts).toEqual(['75', '25']);
    const thirds = [
      { owner: key().toBase58(), raw: B(1) },
      { owner: key().toBase58(), raw: B(1) },
      { owner: key().toBase58(), raw: B(1) },
    ];
    const split = holdersToAirdropCsv(thirds, { kind: 'proportional', pool: '1' }).csv.split('\n').slice(1);
    expect(split.every((l) => l.endsWith(',0.333333'))).toBe(true);
  });
  it('rejects a bad pool', () => {
    expect(() => holdersToAirdropCsv(holders, { kind: 'proportional', pool: '1.1234567' })).toThrow();
    expect(() => holdersToAirdropCsv(holders, { kind: 'proportional', pool: 'abc' })).toThrow();
  });
});

describe('nft helpers', () => {
  it('parses mint lists with a header, dedupes and reports invalid entries', () => {
    const m = key().toBase58();
    const result = parseMintList(`mint\n${m}, ${m}\nnot-a-mint`);
    expect(result.mints).toEqual([m]);
    expect(result.invalid).toEqual(['not-a-mint']);
  });
  it('counts NFTs per owner', () => {
    const o1 = key().toBase58();
    const o2 = key().toBase58();
    const counts = countByOwner([
      { mint: 'a', owner: o1 },
      { mint: 'b', owner: o1 },
      { mint: 'c', owner: o2 },
    ]);
    expect(counts[0]).toEqual({ owner: o1, count: 2 });
  });
});
