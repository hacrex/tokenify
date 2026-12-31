
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { TokenParams } from '@/types/token';

// The official fee receiving wallet for token creation
export const FEE_RECEIVER = new PublicKey('nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3');

// One flat fee, charged once, when the creator permanently revokes at least one authority.
// It covers every revocation in that transaction. Keeping all authorities is free.
// Must match the active row in the fee_config table (see supabase/migrations/0002_flat_fee.sql).
export const FLAT_FEE_LAMPORTS = 150_000_000;
export const FLAT_FEE_SOL = FLAT_FEE_LAMPORTS / 1_000_000_000;

// Rough on-chain cost of the accounts a new token needs (mint, token account, metadata) plus
// network fees. Shown to users as an estimate; the wallet shows the exact amount.
export const APPROX_RENT_AND_NETWORK_SOL = 0.01;

export type AuthorityKey = 'freeze' | 'mint' | 'update';

export interface FeeLine {
  key: 'flat';
  label: string;
  sol: number;
}

export interface FeeBreakdown {
  lines: FeeLine[];
  totalSol: number;
  totalLamports: number;
}

/**
 * Convention used everywhere in the app:
 *   authorities.x === true   -> creator KEEPS the authority (free)
 *   authorities.x === false  -> creator REVOKES it permanently (one flat fee covers all of them)
 *   authorities.x undefined  -> treated as keep
 */
export function isRevoked(
  authorities: TokenParams['authorities'] | undefined,
  key: AuthorityKey
): boolean {
  return authorities?.[key] === false;
}

// Single source of truth for the platform fee. Used by the review screen, the toast
// messages and the transaction builder so they can never disagree.
export function getFeeBreakdown(authorities: TokenParams['authorities'] | undefined): FeeBreakdown {
  const keys: AuthorityKey[] = ['freeze', 'mint', 'update'];
  const anyRevoked = keys.some((key) => isRevoked(authorities, key));
  const lines: FeeLine[] = anyRevoked ? [{ key: 'flat', label: 'MemeByte fee (covers every revocation)', sol: FLAT_FEE_SOL }] : [];

  // Integer lamports, no floating point arithmetic
  const totalLamports = anyRevoked ? FLAT_FEE_LAMPORTS : 0;

  return {
    lines,
    totalLamports,
    totalSol: totalLamports / 1_000_000_000,
  };
}

// Kept for backward compatibility with existing callers
export function calculateFee(tokenParams: TokenParams): number {
  return getFeeBreakdown(tokenParams.authorities).totalSol;
}

// Create fee transfer instruction if any authorities are revoked
export function createFeeInstruction(publicKey: PublicKey, totalSol: number) {
  if (totalSol <= 0) return null;

  const feeInLamports = Math.round(totalSol * 1_000_000_000);

  return SystemProgram.transfer({
    fromPubkey: publicKey,
    toPubkey: FEE_RECEIVER,
    lamports: feeInLamports,
  });
}
