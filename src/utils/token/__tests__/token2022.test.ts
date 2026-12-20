import { describe, expect, it } from 'vitest';
import { Connection, Keypair, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import {
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  createSetAuthorityInstruction,
  AuthorityType,
  getAssociatedTokenAddressSync,
  getExtensionTypes,
  ExtensionType,
  getMint,
  getTransferFeeConfig,
  unpackMint,
} from '@solana/spl-token';
import { LiteSVM } from 'litesvm';
import { TokenParams } from '@/types/token';
import { validateTokenParams } from '@/lib/validation';
import {
  buildToken2022MintInstructions,
  getTransferFeeSettings,
  mintExtensionTypes,
  revokeToken2022UpdateAuthority,
} from '../token2022';
import { toRawAmount } from '../amounts';

const base: TokenParams = {
  name: 'Test Coin',
  symbol: 'TST',
  supply: '1000000',
  decimals: 6,
  metadataUri: 'https://example.com/meta.json',
  standard: 'token2022',
};

describe('Token-2022 settings', () => {
  it('has no transfer fee unless configured', () => {
    expect(getTransferFeeSettings(base)).toBeNull();
    expect(getTransferFeeSettings({ ...base, standard: 'spl', transferFee: { basisPoints: 100 } })).toBeNull();
  });

  it('resolves fee and cap exactly', () => {
    const fee = getTransferFeeSettings({ ...base, transferFee: { basisPoints: 150, maxFee: '2.5' } });
    expect(fee).toEqual({ basisPoints: 150, maxFeeRaw: BigInt(2_500_000), lockConfig: false });
  });

  it('lists extensions to allocate', () => {
    expect(mintExtensionTypes(base)).toEqual([ExtensionType.MetadataPointer]);
    expect(
      mintExtensionTypes({ ...base, transferFee: { basisPoints: 100 } })
    ).toContain(ExtensionType.TransferFeeConfig);
    expect(mintExtensionTypes({ ...base, nonTransferable: true })).toContain(ExtensionType.NonTransferable);
    expect(mintExtensionTypes({ ...base, standard: 'spl' })).toEqual([]);
  });

  it('validates fee settings', () => {
    expect(validateTokenParams({ ...base, transferFee: { basisPoints: 100 } }).valid).toBe(true);
    expect(validateTokenParams({ ...base, transferFee: { basisPoints: 10_001 } }).errors.transferFee).toBeTruthy();
    expect(validateTokenParams({ ...base, transferFee: { basisPoints: 100, maxFee: 'abc' } }).errors.maxFee).toBeTruthy();
    expect(
      validateTokenParams({ ...base, transferFee: { basisPoints: 100 }, nonTransferable: true }).errors.extensions
    ).toBeTruthy();
  });
});

// Runs the real Token-2022 program in-process (no network) to prove the instructions are valid
describe('Token-2022 mint on a local SVM', () => {
  const run = async (params: TokenParams, revokeUpdate = false, revokeFreeze = false) => {
    const svm = new LiteSVM().withSplPrograms();
    const payer = Keypair.generate();
    svm.airdrop(payer.publicKey, BigInt(10 * LAMPORTS_PER_SOL));
    const mint = Keypair.generate();

    const connection = {
      getMinimumBalanceForRentExemption: async (size: number) => Number(svm.minimumBalanceForRentExemption(BigInt(size))),
    } as unknown as Connection;

    const { create, init } = await buildToken2022MintInstructions({
      connection,
      payer: payer.publicKey,
      mint: mint.publicKey,
      params,
      revokeFreeze,
      revokeUpdate,
    });

    const ata = getAssociatedTokenAddressSync(mint.publicKey, payer.publicKey, false, TOKEN_2022_PROGRAM_ID);
    const tx = new Transaction();
    tx.add(create, ...init);
    tx.add(
      createAssociatedTokenAccountInstruction(payer.publicKey, ata, payer.publicKey, mint.publicKey, TOKEN_2022_PROGRAM_ID),
      createMintToInstruction(mint.publicKey, ata, payer.publicKey, toRawAmount(params.supply, params.decimals), [], TOKEN_2022_PROGRAM_ID),
      createSetAuthorityInstruction(mint.publicKey, payer.publicKey, AuthorityType.MintTokens, null, [], TOKEN_2022_PROGRAM_ID)
    );
    if (revokeUpdate) tx.add(revokeToken2022UpdateAuthority(mint.publicKey, payer.publicKey));
    tx.recentBlockhash = svm.latestBlockhash();
    tx.feePayer = payer.publicKey;
    tx.sign(payer, mint);

    const result = svm.sendTransaction(tx);
    const failed = 'err' in result && typeof result.err === 'function';
    return { svm, mint, payer, result, failed, ata };
  };

  const readMint = (svm: LiteSVM, mint: Keypair) => {
    const account = svm.getAccount(mint.publicKey);
    if (!account) throw new Error('mint missing');
    return unpackMint(
      mint.publicKey,
      { ...account, data: Buffer.from(account.data), owner: TOKEN_2022_PROGRAM_ID, executable: false, lamports: Number(account.lamports) },
      TOKEN_2022_PROGRAM_ID
    );
  };

  it('creates a plain Token-2022 token with on-chain metadata', async () => {
    const { svm, mint, failed, result } = await run(base);
    expect(failed, JSON.stringify(result.toString?.())).toBe(false);
    const parsed = readMint(svm, mint);
    expect(parsed.decimals).toBe(6);
    expect(parsed.mintAuthority).toBeNull(); // revoked at the end of the transaction
    expect(getExtensionTypes(parsed.tlvData)).toContain(ExtensionType.MetadataPointer);
    expect(getExtensionTypes(parsed.tlvData)).toContain(ExtensionType.TokenMetadata);
  });

  it('creates a token with a locked transfer fee', async () => {
    const { svm, mint, failed, result } = await run({
      ...base,
      transferFee: { basisPoints: 250, maxFee: '100', lockConfig: true },
    });
    expect(failed, JSON.stringify(result.toString?.())).toBe(false);
    const config = getTransferFeeConfig(readMint(svm, mint));
    expect(config?.newerTransferFee.transferFeeBasisPoints).toBe(250);
    expect(config?.newerTransferFee.maximumFee).toBe(BigInt(100_000_000));
    expect(config?.transferFeeConfigAuthority.toBase58()).toBe('11111111111111111111111111111111'); // locked
  });

  it('creates a non-transferable token and can revoke the metadata authority', async () => {
    const { svm, mint, failed, result } = await run({ ...base, nonTransferable: true }, true, true);
    expect(failed, JSON.stringify(result.toString?.())).toBe(false);
    const parsed = readMint(svm, mint);
    expect(getExtensionTypes(parsed.tlvData)).toContain(ExtensionType.NonTransferable);
    expect(parsed.freezeAuthority).toBeNull();
  });

  it('the harness really detects a failing transaction', () => {
    const svm = new LiteSVM().withSplPrograms();
    const payer = Keypair.generate();
    svm.airdrop(payer.publicKey, BigInt(LAMPORTS_PER_SOL));
    const ghost = Keypair.generate();
    const tx = new Transaction().add(
      createMintToInstruction(ghost.publicKey, ghost.publicKey, payer.publicKey, BigInt(1), [], TOKEN_2022_PROGRAM_ID)
    );
    tx.recentBlockhash = svm.latestBlockhash();
    tx.feePayer = payer.publicKey;
    tx.sign(payer);
    const result = svm.sendTransaction(tx);
    expect('err' in result && typeof result.err === 'function').toBe(true);
  });
});
