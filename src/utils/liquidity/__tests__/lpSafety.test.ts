import { describe, expect, it } from 'vitest';
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import { LiteSVM } from 'litesvm';
import { INCINERATOR, buildReport, checkLpSafety, classifyHolder } from '../lpSafety';

function setup() {
  const svm = new LiteSVM().withSplPrograms();
  const payer = Keypair.generate();
  svm.airdrop(payer.publicKey, BigInt(100 * LAMPORTS_PER_SOL));
  const send = (tx: Transaction, signers: Keypair[] = []) => {
    tx.recentBlockhash = svm.latestBlockhash();
    tx.feePayer = payer.publicKey;
    tx.sign(payer, ...signers);
    const res = svm.sendTransaction(tx);
    if ('err' in res && typeof res.err === 'function') throw new Error(String(res.toString()));
    svm.expireBlockhash();
  };
  const accounts: PublicKey[] = [];
  const mint = Keypair.generate();
  send(
    new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: mint.publicKey,
        space: MINT_SIZE,
        lamports: Number(svm.minimumBalanceForRentExemption(BigInt(MINT_SIZE))),
        programId: TOKEN_PROGRAM_ID,
      }),
      createInitializeMintInstruction(mint.publicKey, 9, payer.publicKey, null)
    ),
    [mint]
  );
  const give = (owner: PublicKey, amount: bigint) => {
    const ata = getAssociatedTokenAddressSync(mint.publicKey, owner, true);
    send(
      new Transaction().add(
        createAssociatedTokenAccountInstruction(payer.publicKey, ata, owner, mint.publicKey),
        createMintToInstruction(mint.publicKey, ata, payer.publicKey, amount)
      )
    );
    accounts.push(ata);
  };
  const asInfo = (pk: PublicKey) => {
    const a = svm.getAccount(pk);
    return a ? { ...a, data: Buffer.from(a.data), lamports: Number(a.lamports) } : null;
  };
  const connection = {
    getAccountInfo: async (pk: PublicKey) => asInfo(pk),
    getMultipleAccountsInfo: async (pks: PublicKey[]) => pks.map(asInfo),
    getTokenLargestAccounts: async () => ({ value: accounts.map((address) => ({ address })) }),
  } as unknown as Connection;
  return { mint: mint.publicKey, give, connection };
}

describe('classifyHolder', () => {
  it('tells burn address, program-derived and wallet owners apart', () => {
    const [pda] = PublicKey.findProgramAddressSync([Buffer.from('lock')], Keypair.generate().publicKey);
    expect(classifyHolder(INCINERATOR)).toBe('burned');
    expect(classifyHolder(pda)).toBe('program');
    expect(classifyHolder(Keypair.generate().publicKey)).toBe('wallet');
  });
});

describe('checkLpSafety (real token program in LiteSVM)', () => {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('lock')], Keypair.generate().publicKey);

  it('strong when the LP supply is in the burn address', async () => {
    const env = setup();
    env.give(INCINERATOR, BigInt(990));
    env.give(Keypair.generate().publicKey, BigInt(10));
    const report = await checkLpSafety(env.connection, env.mint);
    expect(report.burnedPercent).toBe(99);
    expect(report.verdict).toBe('strong');
  });

  it('weak when a normal wallet holds the LP tokens', async () => {
    const env = setup();
    env.give(Keypair.generate().publicKey, BigInt(1000));
    const report = await checkLpSafety(env.connection, env.mint);
    expect(report.walletPercent).toBe(100);
    expect(report.verdict).toBe('weak');
  });

  it('partial (verify the program) when only a program-derived address holds them', async () => {
    const env = setup();
    env.give(pda, BigInt(1000));
    const report = await checkLpSafety(env.connection, env.mint);
    expect(report.programPercent).toBe(100);
    expect(report.verdict).toBe('partial');
    expect(report.summary).toMatch(/real locker/);
  });

  it('mixed holdings are weak and show the split', async () => {
    const env = setup();
    env.give(INCINERATOR, BigInt(500));
    env.give(Keypair.generate().publicKey, BigInt(500));
    const report = await checkLpSafety(env.connection, env.mint);
    expect(report.burnedPercent).toBe(50);
    expect(report.walletPercent).toBe(50);
    expect(report.verdict).toBe('weak');
  });

  it('rejects non-mints and unknown addresses', async () => {
    const env = setup();
    await expect(checkLpSafety(env.connection, Keypair.generate().publicKey)).rejects.toThrow(/not found/);
    await expect(checkLpSafety(env.connection, SystemProgram.programId)).rejects.toThrow();
  });
});

describe('buildReport', () => {
  it('treats an empty supply as weak', () => {
    expect(buildReport('m', BigInt(0), []).verdict).toBe('weak');
  });
});
