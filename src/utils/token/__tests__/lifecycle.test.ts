import { describe, expect, it, vi } from 'vitest';
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js';
import {
  MINT_SIZE,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createInitializeMintInstruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
  getMetadataPointerState,
  getTokenMetadata,
  unpackMint,
} from '@solana/spl-token';
import { LiteSVM } from 'litesvm';
import type { TokenParams } from '@/types/token';
import { buildToken2022MintInstructions } from '../token2022';
import { burnTokens, mintMoreTokens, updateTokenMetadata, validateMetadataEdit } from '../lifecycle';
import { revokeAuthorities } from '../revokeAuthority';

// The cluster guard talks to a real RPC; here the SVM is the cluster
vi.mock('@/utils/network', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/network')>()),
  assertExpectedCluster: async () => undefined,
}));
vi.mock('../simulate', () => ({
  simulateBeforeSigning: async () => ({ simulated: false, unitsConsumed: null }),
}));

const params: TokenParams = {
  name: 'Test',
  symbol: 'TST',
  supply: '1000',
  decimals: 6,
  metadataUri: 'https://example.com/a.json',
  standard: 'token2022',
};

function setup() {
  const svm = new LiteSVM().withSplPrograms();
  const payer = Keypair.generate();
  svm.airdrop(payer.publicKey, BigInt(100 * LAMPORTS_PER_SOL));

  const asInfo = (pk: PublicKey) => {
    const a = svm.getAccount(pk);
    return a ? { ...a, data: Buffer.from(a.data), lamports: Number(a.lamports) } : null;
  };
  const connection = {
    getAccountInfo: async (pk: PublicKey) => asInfo(pk),
    getMinimumBalanceForRentExemption: async (n: number) => Number(svm.minimumBalanceForRentExemption(BigInt(n))),
    getTokenAccountBalance: async (pk: PublicKey) => {
      const a = svm.getAccount(pk);
      if (!a) throw new Error('could not find account');
      return { value: { amount: Buffer.from(a.data).readBigUInt64LE(64).toString() } };
    },
    getLatestBlockhash: async () => ({ blockhash: svm.latestBlockhash(), lastValidBlockHeight: 1_000_000_000 }),
    confirmTransaction: async () => ({ value: { err: null } }),
  } as unknown as Connection;

  const send = async (tx: Transaction) => {
    tx.partialSign(payer);
    const result = svm.sendTransaction(tx);
    if ('err' in result && typeof result.err === 'function') {
      throw new Error(`Transaction failed on-chain: ${String(result.toString())}`);
    }
    svm.expireBlockhash();
    return 'sig';
  };
  const sendTransaction = async (tx: Transaction) => send(tx);

  const mintSupply = (mint: PublicKey, programId: PublicKey) =>
    unpackMint(mint, { ...svm.getAccount(mint)!, data: Buffer.from(svm.getAccount(mint)!.data), owner: programId, executable: false, lamports: 0 } as never, programId).supply;
  const balance = (mint: PublicKey, owner: PublicKey, programId: PublicKey) =>
    Buffer.from(svm.getAccount(getAssociatedTokenAddressSync(mint, owner, false, programId))!.data).readBigUInt64LE(64);

  return { svm, payer, connection, sendTransaction, send, mintSupply, balance };
}

async function createClassic(env: ReturnType<typeof setup>, keepAuthority = true) {
  const { svm, payer, connection, send } = env;
  const mint = Keypair.generate();
  const ata = getAssociatedTokenAddressSync(mint.publicKey, payer.publicKey);
  const tx = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer.publicKey,
      newAccountPubkey: mint.publicKey,
      space: MINT_SIZE,
      lamports: await connection.getMinimumBalanceForRentExemption(MINT_SIZE),
      programId: TOKEN_PROGRAM_ID,
    }),
    createInitializeMintInstruction(mint.publicKey, 6, payer.publicKey, null),
    createAssociatedTokenAccountInstruction(payer.publicKey, ata, payer.publicKey, mint.publicKey),
    createMintToInstruction(mint.publicKey, ata, payer.publicKey, BigInt(1_000_000_000))
  );
  tx.recentBlockhash = svm.latestBlockhash();
  tx.feePayer = payer.publicKey;
  tx.partialSign(mint);
  await send(tx);
  void keepAuthority;
  return mint.publicKey;
}

async function create2022(env: ReturnType<typeof setup>) {
  const { svm, payer, connection, send } = env;
  const mint = Keypair.generate();
  const { create, init } = await buildToken2022MintInstructions({
    connection,
    payer: payer.publicKey,
    mint: mint.publicKey,
    params,
    revokeFreeze: false,
    revokeUpdate: false,
  });
  const ata = getAssociatedTokenAddressSync(mint.publicKey, payer.publicKey, false, TOKEN_2022_PROGRAM_ID);
  const tx = new Transaction().add(
    create,
    ...init,
    createAssociatedTokenAccountInstruction(payer.publicKey, ata, payer.publicKey, mint.publicKey, TOKEN_2022_PROGRAM_ID),
    createMintToInstruction(mint.publicKey, ata, payer.publicKey, BigInt(1_000_000_000), [], TOKEN_2022_PROGRAM_ID)
  );
  tx.recentBlockhash = svm.latestBlockhash();
  tx.feePayer = payer.publicKey;
  tx.partialSign(mint);
  await send(tx);
  return mint.publicKey;
}

describe('mint and burn (classic token)', () => {
  it('mints more to the creator, then burns some', async () => {
    const env = setup();
    const mint = await createClassic(env);
    // the helper created the token with mint authority = payer? (initializeMint above used payer)
    await mintMoreTokens(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), '500');
    expect(env.mintSupply(mint, TOKEN_PROGRAM_ID)).toBe(BigInt(1_500_000_000));
    expect(env.balance(mint, env.payer.publicKey, TOKEN_PROGRAM_ID)).toBe(BigInt(1_500_000_000));

    await burnTokens(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), '0.5');
    expect(env.mintSupply(mint, TOKEN_PROGRAM_ID)).toBe(BigInt(1_499_500_000));
  });

  it('mints to another wallet and creates its token account', async () => {
    const env = setup();
    const mint = await createClassic(env);
    const friend = Keypair.generate().publicKey;
    await mintMoreTokens(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), '10', friend.toBase58());
    expect(env.balance(mint, friend, TOKEN_PROGRAM_ID)).toBe(BigInt(10_000_000));
  });

  it('refuses when not the authority, over-burn, bad amounts', async () => {
    const env = setup();
    const mint = await createClassic(env);
    const stranger = Keypair.generate().publicKey;
    await expect(
      mintMoreTokens(env.connection, stranger, env.sendTransaction, mint.toBase58(), '1')
    ).rejects.toThrow(/mint authority/);
    await expect(
      burnTokens(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), '999999')
    ).rejects.toThrow(/more than your wallet holds/);
    await expect(
      mintMoreTokens(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), '1.1234567')
    ).rejects.toThrow(/decimal/);
    await expect(
      mintMoreTokens(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), '99999999999999999999')
    ).rejects.toThrow();
  });
});

describe('Token-2022 metadata', () => {
  it('edits name and a longer link (topping up rent), then locks it for good', async () => {
    const env = setup();
    const mint = await create2022(env);
    const longUri = 'https://example.com/' + 'x'.repeat(120) + '.json';

    await updateTokenMetadata(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), {
      name: 'Renamed Coin With A Longer Name',
      symbol: 'RNM',
      uri: longUri,
    });
    const meta = await getTokenMetadata(env.connection, mint, 'confirmed', TOKEN_2022_PROGRAM_ID);
    expect(meta?.name).toBe('Renamed Coin With A Longer Name');
    expect(meta?.symbol).toBe('RNM');
    expect(meta?.uri).toBe(longUri);

    // Revoke the update authority (also charges the 0.1 SOL fee inside the same transaction)
    await revokeAuthorities(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), ['update']);
    const locked = await getTokenMetadata(env.connection, mint, 'confirmed', TOKEN_2022_PROGRAM_ID);
    expect(locked?.updateAuthority).toBeUndefined();
    const account = env.svm.getAccount(mint)!;
    const parsed = unpackMint(mint, { ...account, data: Buffer.from(account.data), owner: TOKEN_2022_PROGRAM_ID, executable: false, lamports: 0 } as never, TOKEN_2022_PROGRAM_ID);
    expect(getMetadataPointerState(parsed)?.authority).toBeNull();

    await expect(
      updateTokenMetadata(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), {
        name: 'Again',
        symbol: 'AGN',
        uri: '',
      })
    ).rejects.toThrow(/can no longer be changed/);
  });

  it('refuses an update by someone else and an unchanged update', async () => {
    const env = setup();
    const mint = await create2022(env);
    await expect(
      updateTokenMetadata(env.connection, Keypair.generate().publicKey, env.sendTransaction, mint.toBase58(), {
        name: 'Hijack',
        symbol: 'HJK',
        uri: '',
      })
    ).rejects.toThrow(/update authority/);
    await expect(
      updateTokenMetadata(env.connection, env.payer.publicKey, env.sendTransaction, mint.toBase58(), {
        name: params.name,
        symbol: params.symbol,
        uri: params.metadataUri!,
      })
    ).rejects.toThrow(/Nothing changed/);
  });
});

describe('validateMetadataEdit', () => {
  it('checks required fields, byte limits and link scheme', () => {
    expect(validateMetadataEdit({ name: 'A', symbol: 'B', uri: 'https://x.io/a.json' })).toBeNull();
    expect(validateMetadataEdit({ name: '', symbol: 'B', uri: '' })).toMatch(/Name/);
    expect(validateMetadataEdit({ name: 'x'.repeat(33), symbol: 'B', uri: '' })).toMatch(/too long/);
    expect(validateMetadataEdit({ name: 'A', symbol: 'B', uri: 'javascript:alert(1)' })).toMatch(/must start with/);
  });
});
