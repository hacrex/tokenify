import { describe, expect, it } from 'vitest';
import { FeeConfig, ParsedInstruction, ParsedTransactionLike, verifyCreationTransaction } from '../verifyCreation';

const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const RECEIVER = 'nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3';
const CREATOR = 'Creator111111111111111111111111111111111111';
const MINT = 'Mint1111111111111111111111111111111111111111';
const config: FeeConfig = { version: 1, feeReceiver: RECEIVER, flatFeeLamports: BigInt(150_000_000) };

const initMint = (freeze: boolean): ParsedInstruction => ({
  program: 'spl-token',
  programId: TOKEN,
  parsed: { type: 'initializeMint2', info: { mint: MINT, decimals: 9, mintAuthority: CREATOR, ...(freeze ? { freezeAuthority: CREATOR } : {}) } },
});
const revokeMint = (): ParsedInstruction => ({
  program: 'spl-token',
  programId: TOKEN,
  parsed: { type: 'setAuthority', info: { mint: MINT, authority: CREATOR, authorityType: 'mintTokens', newAuthority: null } },
});
const fee = (lamports: number, destination = RECEIVER, source = CREATOR): ParsedInstruction => ({
  program: 'system',
  programId: '11111111111111111111111111111111',
  parsed: { type: 'transfer', info: { source, destination, lamports } },
});
const tx = (instructions: ParsedInstruction[], err: unknown = null): ParsedTransactionLike => ({
  meta: { err },
  transaction: { message: { accountKeys: [{ pubkey: CREATOR, signer: true }], instructions } },
});

describe('verifyCreationTransaction', () => {
  it('keeps everything: no fee due, none paid -> ok', () => {
    const r = verifyCreationTransaction(tx([initMint(true)]), config);
    expect(r).toMatchObject({ valid: true, status: 'ok', mintAuthorityRevoked: false, freezeAuthorityRevoked: false });
  });

  it('revoking mint and freeze with the flat 0.15 SOL paid -> ok (one fee covers both)', () => {
    const r = verifyCreationTransaction(tx([fee(150_000_000), initMint(false), revokeMint()]), config);
    expect(r).toMatchObject({ valid: true, status: 'ok', mintAuthorityRevoked: true, freezeAuthorityRevoked: true });
  });

  it('revoking only mint costs the same flat fee', () => {
    expect(verifyCreationTransaction(tx([fee(150_000_000), initMint(true), revokeMint()]), config)).toMatchObject({ status: 'ok' });
  });

  it('flags the old per-authority price as underpaid', () => {
    const r = verifyCreationTransaction(tx([fee(100_000_000), initMint(false), revokeMint()]), config);
    expect(r).toMatchObject({ valid: true, status: 'underpaid', paidLamports: BigInt(100_000_000), expectedMinLamports: BigInt(150_000_000) });
  });

  it('flags no payment at all when mint or freeze was revoked', () => {
    expect(verifyCreationTransaction(tx([initMint(false), revokeMint()]), config)).toMatchObject({ status: 'underpaid' });
  });

  it('flags charging twice the flat fee as overpaid', () => {
    expect(verifyCreationTransaction(tx([fee(300_000_000), initMint(false), revokeMint()]), config)).toMatchObject({ status: 'overpaid' });
  });

  it('with mint and freeze kept, either 0 or the flat fee is ok (update authority is invisible here)', () => {
    expect(verifyCreationTransaction(tx([initMint(true)]), config)).toMatchObject({ status: 'ok' });
    expect(verifyCreationTransaction(tx([fee(150_000_000), initMint(true)]), config)).toMatchObject({ status: 'ok' });
    expect(verifyCreationTransaction(tx([fee(900_000_000), initMint(true)]), config)).toMatchObject({ status: 'overpaid' });
  });

  it('ignores transfers to other wallets and from other wallets', () => {
    const r = verifyCreationTransaction(tx([fee(500_000_000, 'Other'), fee(500_000_000, RECEIVER, 'Someone'), initMint(true)]), config);
    expect(r).toMatchObject({ valid: true, paidLamports: BigInt(0), status: 'ok' });
  });

  it('rejects failed transactions, missing transactions and non-creations', () => {
    expect(verifyCreationTransaction(null, config)).toMatchObject({ valid: false });
    expect(verifyCreationTransaction(tx([initMint(true)], { InstructionError: [0, 'x'] }), config)).toMatchObject({ valid: false });
    expect(verifyCreationTransaction(tx([fee(1)]), config)).toMatchObject({ valid: false });
  });

  it('rejects a transaction that creates two tokens (cannot attribute the fee)', () => {
    expect(verifyCreationTransaction(tx([initMint(true), initMint(true)]), config)).toMatchObject({ valid: false });
  });

  it('only counts a mint revoke for the token that was created', () => {
    const other: ParsedInstruction = { ...revokeMint(), parsed: { type: 'setAuthority', info: { mint: 'OtherMint', authorityType: 'mintTokens', newAuthority: null } } };
    expect(verifyCreationTransaction(tx([initMint(true), other]), config)).toMatchObject({ mintAuthorityRevoked: false });
  });
});
