import { describe, expect, it } from 'vitest';
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import {
  ACCOUNT_SIZE,
  MINT_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createFreezeAccountInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import { LiteSVM } from 'litesvm';
import { CLOSE_BATCH_SIZE, buildCloseTransactions, reclaimRent, scanWallet } from '../scan';

function setup() {
  const svm = new LiteSVM().withSplPrograms();
  const wallet = Keypair.generate();
  svm.airdrop(wallet.publicKey, BigInt(100 * LAMPORTS_PER_SOL));
  const known = new Map<string, PublicKey[]>(); // program -> token accounts of the wallet

  const send = (tx: Transaction, signers: Keypair[]) => {
    tx.recentBlockhash = svm.latestBlockhash();
    tx.feePayer = wallet.publicKey;
    tx.sign(...[wallet, ...signers]);
    const res = svm.sendTransaction(tx);
    if ('err' in res && typeof res.err === 'function') throw new Error(String(res.toString()));
    svm.expireBlockhash();
  };

  const connection = {
    getBalance: async (pk: PublicKey) => Number(svm.getBalance(pk) ?? BigInt(0)),
    getTokenAccountsByOwner: async (_o: PublicKey, { programId }: { programId: PublicKey }) => ({
      value: (known.get(programId.toBase58()) ?? [])
        .filter((pk) => svm.getAccount(pk))
        .map((pk) => {
          const a = svm.getAccount(pk)!;
          return { pubkey: pk, account: { ...a, data: Buffer.from(a.data), lamports: Number(a.lamports) } };
        }),
    }),
    getLatestBlockhash: async () => ({ blockhash: svm.latestBlockhash(), lastValidBlockHeight: 1_000_000_000 }),
    sendRawTransaction: async (raw: Buffer) => {
      const res = svm.sendTransaction(Transaction.from(raw));
      if ('err' in res && typeof res.err === 'function') throw new Error('failed');
      svm.expireBlockhash();
      return 'sig';
    },
    confirmTransaction: async () => ({ value: { err: null } }),
  } as unknown as Connection;

  const newMint = (decimals = 0, freeze: PublicKey | null = null, programId = TOKEN_PROGRAM_ID) => {
    const mint = Keypair.generate();
    send(
      new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: wallet.publicKey,
          newAccountPubkey: mint.publicKey,
          space: MINT_SIZE,
          lamports: Number(svm.minimumBalanceForRentExemption(BigInt(MINT_SIZE))),
          programId,
        }),
        createInitializeMintInstruction(mint.publicKey, decimals, wallet.publicKey, freeze, programId)
      ),
      [mint]
    );
    return mint.publicKey;
  };

  const ata = (mint: PublicKey, owner: PublicKey, programId = TOKEN_PROGRAM_ID, fund = BigInt(0)) => {
    const address = getAssociatedTokenAddressSync(mint, owner, true, programId);
    const tx = new Transaction().add(createAssociatedTokenAccountInstruction(wallet.publicKey, address, owner, mint, programId));
    if (fund > BigInt(0)) tx.add(createMintToInstruction(mint, address, wallet.publicKey, fund, [], programId));
    send(tx, []);
    if (owner.equals(wallet.publicKey)) known.set(programId.toBase58(), [...(known.get(programId.toBase58()) ?? []), address]);
    return address;
  };

  return { svm, wallet, connection, send, newMint, ata, ACCOUNT_SIZE };
}

describe('scanWallet', () => {
  it('splits accounts into funded, empty and reclaimable, and sums the rent', async () => {
    const env = setup();
    env.ata(env.newMint(), env.wallet.publicKey, TOKEN_PROGRAM_ID, BigInt(500));
    env.ata(env.newMint(), env.wallet.publicKey); // empty
    env.ata(env.newMint(), env.wallet.publicKey); // empty
    const scan = await scanWallet(env.connection, env.wallet.publicKey);
    expect(scan.accounts).toHaveLength(3);
    expect(scan.withBalance).toHaveLength(1);
    expect(scan.empty).toHaveLength(2);
    expect(scan.closeable).toHaveLength(2);
    const rent = Number(env.svm.minimumBalanceForRentExemption(BigInt(ACCOUNT_SIZE)));
    expect(scan.reclaimableLamports).toBe(2 * rent);
  });

  it('marks frozen empty accounts as not closeable', async () => {
    const env = setup();
    const mint = env.newMint(0, env.wallet.publicKey);
    const account = env.ata(mint, env.wallet.publicKey);
    env.send(new Transaction().add(createFreezeAccountInstruction(account, mint, env.wallet.publicKey)), []);
    const scan = await scanWallet(env.connection, env.wallet.publicKey);
    expect(scan.empty).toHaveLength(1);
    expect(scan.closeable).toHaveLength(0);
    expect(scan.empty[0].blockedReason).toMatch(/Frozen/);
    expect(scan.reclaimableLamports).toBe(0);
  });

  it('handles Token-2022 accounts too', async () => {
    const env = setup();
    const mint = env.newMint(0, null, TOKEN_2022_PROGRAM_ID);
    env.ata(mint, env.wallet.publicKey, TOKEN_2022_PROGRAM_ID);
    const scan = await scanWallet(env.connection, env.wallet.publicKey);
    expect(scan.accounts[0].program).toBe('Token-2022');
    expect(scan.closeable).toHaveLength(1);
  });
});

describe('reclaimRent', () => {
  it('closes empty accounts, returns rent to the owner, and leaves funded accounts alone', async () => {
    const env = setup();
    const funded = env.ata(env.newMint(), env.wallet.publicKey, TOKEN_PROGRAM_ID, BigInt(5));
    const empties = [0, 1, 2].map(() => env.ata(env.newMint(), env.wallet.publicKey));
    const scan = await scanWallet(env.connection, env.wallet.publicKey);
    const before = env.svm.getBalance(env.wallet.publicKey)!;

    const result = await reclaimRent(
      env.connection,
      { publicKey: env.wallet.publicKey, sendTransaction: async () => 'x', signAllTransactions: async (txs) => txs.map((t) => (t.partialSign(env.wallet), t)) },
      scan
    );
    expect(result).toMatchObject({ closed: 3, failedBatches: 0 });
    // a closed account has no lamports left (LiteSVM may keep an empty shell)
    empties.forEach((pk) => expect(Number(env.svm.getAccount(pk)?.lamports ?? 0)).toBe(0));
    expect(Number(env.svm.getAccount(funded)!.lamports)).toBeGreaterThan(0);
    const gained = Number(env.svm.getBalance(env.wallet.publicKey)! - before);
    expect(gained).toBeGreaterThan(scan.reclaimableLamports - 100_000);
    expect(gained).toBeLessThanOrEqual(scan.reclaimableLamports);
  });

  it('refuses when the connected wallet is not the scanned one', async () => {
    const env = setup();
    const scan = await scanWallet(env.connection, env.wallet.publicKey);
    await expect(
      reclaimRent(env.connection, { publicKey: Keypair.generate().publicKey, sendTransaction: async () => 'x' }, scan)
    ).rejects.toThrow(/Connect the wallet/);
  });

  it('splits into batches and never targets a different destination', () => {
    const owner = Keypair.generate().publicKey;
    const accounts = Array.from({ length: CLOSE_BATCH_SIZE * 2 + 1 }, () => ({
      address: Keypair.generate().publicKey.toBase58(),
      mint: 'm',
      program: 'Token' as const,
      raw: BigInt(0),
      lamports: 1,
      closeable: true,
    }));
    const txs = buildCloseTransactions(owner, accounts);
    expect(txs.map((t) => t.instructions.length)).toEqual([CLOSE_BATCH_SIZE, CLOSE_BATCH_SIZE, 1]);
    for (const ix of txs.flatMap((t) => t.instructions)) {
      expect(ix.keys[1].pubkey.equals(owner)).toBe(true); // destination
      expect(ix.keys[2].pubkey.equals(owner)).toBe(true); // authority
    }
  });
});

