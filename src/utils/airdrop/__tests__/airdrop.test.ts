import { describe, expect, it } from 'vitest';
import { Keypair, SystemProgram, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { PublicKey } from '@solana/web3.js';
import { formatRaw, MAX_RECIPIENTS, parseAmount, parseRecipients } from '../parseRecipients';
import { Asset, batchSize, buildBatches, buildTransaction, estimateCost } from '../plan';
import { bs58Encode } from '../runAirdrop';

const addr = () => Keypair.generate().publicKey.toBase58();

describe('parseAmount', () => {
  it('converts exactly with no float math', () => {
    expect(parseAmount('1.5', 9)).toEqual({ raw: BigInt(1_500_000_000) });
    expect(parseAmount('0.000000001', 9)).toEqual({ raw: BigInt(1) });
    expect(parseAmount('12345678901234567', 0)).toEqual({ raw: BigInt('12345678901234567') });
  });
  it('rejects bad amounts', () => {
    expect('error' in parseAmount('1,000', 9)).toBe(true);
    expect('error' in parseAmount('-1', 9)).toBe(true);
    expect('error' in parseAmount('0', 9)).toBe(true);
    expect('error' in parseAmount('1.1234', 2)).toBe(true);
    expect('error' in parseAmount('99999999999999999999', 0)).toBe(true);
  });
});

describe('parseRecipients', () => {
  const a = addr();
  const b = addr();

  it('accepts comma, tab, semicolon and space, plus a header and comments', () => {
    const text = `address,amount\n# note\n${a},1\n${b}\t2.5\n`;
    const result = parseRecipients(text, 9);
    expect(result.errors).toEqual([]);
    expect(result.recipients.map((r) => r.raw)).toEqual([BigInt(1_000_000_000), BigInt(2_500_000_000)]);
    expect(parseRecipients(`${a};3`, 0).recipients[0].raw).toBe(BigInt(3));
    expect(parseRecipients(`${a} 3`, 0).recipients).toHaveLength(1);
  });

  it('reports bad rows with line numbers and keeps the good ones', () => {
    const result = parseRecipients(`${a},1\nnot-an-address,2\n${b},abc\n${b}\n${b},1,extra`, 9);
    expect(result.recipients).toHaveLength(1);
    expect(result.errors.map((e) => e.line)).toEqual([2, 3, 4, 5]);
  });

  it('merges duplicate addresses by default', () => {
    const result = parseRecipients(`${a},1\n${a},2`, 0);
    expect(result.recipients).toHaveLength(1);
    expect(result.recipients[0].raw).toBe(BigInt(3));
    expect(result.mergedDuplicates).toBe(1);
  });

  it('can keep duplicates and counts them', () => {
    const result = parseRecipients(`${a},1\n${a},2`, 0, { mergeDuplicates: false });
    expect(result.recipients).toHaveLength(2);
    expect(result.keptDuplicates).toBe(1);
  });

  it('flags lists over the limit', () => {
    const text = Array.from({ length: MAX_RECIPIENTS + 1 }, () => `${addr()},1`).join('\n');
    expect(parseRecipients(text, 0).tooMany).toBe(true);
  });
});

describe('formatRaw', () => {
  it('formats without float math', () => {
    expect(formatRaw(BigInt(1_500_000_000), 9)).toBe('1.5');
    expect(formatRaw(BigInt(1), 9)).toBe('0.000000001');
    expect(formatRaw(BigInt(1234567), 0)).toBe('1,234,567');
  });
});

describe('batching', () => {
  const sol: Asset = { kind: 'sol', decimals: 9, symbol: 'SOL' };
  const spl: Asset = {
    kind: 'spl',
    mint: Keypair.generate().publicKey,
    decimals: 6,
    programId: TOKEN_PROGRAM_ID,
    symbol: 'TEST',
  };
  const recipients = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ line: i + 1, address: addr(), raw: BigInt(1_000_000) }));

  it('splits into batches of the right size and loses nobody', () => {
    const list = recipients(40);
    const batches = buildBatches(list, spl);
    expect(batches).toHaveLength(Math.ceil(40 / batchSize(spl)));
    expect(batches.flatMap((b) => b.recipients)).toHaveLength(40);
  });

  // Worst case for size: every address is different, so no shared accounts
  it.each([
    ['SOL', sol],
    ['SPL', spl],
  ])('a full %s batch with priority fee fits in one transaction (1232 bytes)', (_name, asset) => {
    const sender = Keypair.generate().publicKey;
    const [batch] = buildBatches(recipients(batchSize(asset)), asset);
    const tx = buildTransaction(batch, asset, sender, PublicKey.default.toBase58(), 1, 'turbo');
    // serialize() already reserves the 64 byte signature slot
    const size = tx.serialize({ requireAllSignatures: false, verifySignatures: false }).length;
    expect(size).toBeLessThanOrEqual(1232);
  });

  it('SOL batch moves exactly the listed lamports', () => {
    const sender = Keypair.generate().publicKey;
    const list = recipients(3);
    const [batch] = buildBatches(list, sol);
    const tx: Transaction = buildTransaction(batch, sol, sender, PublicKey.default.toBase58(), 1);
    expect(tx.instructions).toHaveLength(3);
    tx.instructions.forEach((ix, i) => {
      expect(ix.programId.equals(SystemProgram.programId)).toBe(true);
      expect(ix.keys[1].pubkey.toBase58()).toBe(list[i].address);
    });
  });

  it('estimates rent only for new token accounts', () => {
    const list = recipients(7);
    const cost = estimateCost({
      recipients: list,
      asset: spl,
      newAccounts: 4,
      ataRentLamports: 2_039_280,
      priorityLamportsPerBatch: 0,
    });
    expect(cost.batches).toBe(2);
    expect(cost.rentLamports).toBe(4 * 2_039_280);
    expect(cost.networkLamports).toBe(2 * 5_000);
    expect(cost.totalRaw).toBe(BigInt(7_000_000));
    expect(estimateCost({ recipients: list, asset: sol, newAccounts: 4, ataRentLamports: 1, priorityLamportsPerBatch: 0 }).rentLamports).toBe(0);
  });
});

describe('bs58Encode', () => {
  it('matches the library encoding', () => {
    const key = Keypair.generate().publicKey;
    expect(bs58Encode(key.toBytes())).toBe(key.toBase58());
    const leadingZeros = new Uint8Array(32);
    leadingZeros[31] = 1;
    expect(bs58Encode(leadingZeros)).toBe(new PublicKey(leadingZeros).toBase58());
  });
});
