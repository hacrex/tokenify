
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { TokenParams } from '@/types/token';

// The official fee receiving wallet for token creation
export const FEE_RECEIVER = new PublicKey('nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3');

// Fee charged per authority that the creator chooses to permanently revoke
export const AUTHORITY_REVOKE_FEE_SOL = 0.1;

// Rough on-chain cost of the accounts a new token needs (mint, token account, metadata) plus
// network fees. Shown to users as an estimate; the wallet shows the exact amount.
export const APPROX_RENT_AND_NETWORK_SOL = 0.01;

export type AuthorityKey = 'freeze' | 'mint' | 'update';

export interface FeeLine {
  key: AuthorityKey;
  label: string;
  sol: number;
}

export interface FeeBreakdown {
  lines: FeeLine[];
  totalSol: number;
  totalLamports: number;
}

const AUTHORITY_LABELS: Record<AuthorityKey, string> = {
  freeze: 'Revoke freeze authority',
  mint: 'Revoke mint authority',
  update: 'Revoke update authority (immutable metadata)',
};

/**
 * Convention used everywhere in the app:
 *   authorities.x === true   -> creator KEEPS the authority (free)
 *   authorities.x === false  -> creator REVOKES it permanently (AUTHORITY_REVOKE_FEE_SOL each)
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
  const lines: FeeLine[] = keys
    .filter((key) => isRevoked(authorities, key))
    .map((key) => ({ key, label: AUTHORITY_LABELS[key], sol: AUTHORITY_REVOKE_FEE_SOL }));

  // Work in integer lamports to avoid floating point drift (0.1 + 0.1 + 0.1 !== 0.3)
  const totalLamports = lines.reduce((sum, line) => sum + Math.round(line.sol * 1_000_000_000), 0);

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
