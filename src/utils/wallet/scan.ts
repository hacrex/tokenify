import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import {
  ExtensionType,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createCloseAccountInstruction,
  getExtensionTypes,
  getTransferFeeAmount,
  unpackAccount,
} from '@solana/spl-token';
import type { Holding } from '@/utils/token/myTokens';

export type ProgramName = 'Token' | 'Token-2022';

export interface ScannedAccount {
  address: string;
  mint: string;
  program: ProgramName;
  raw: bigint;
  lamports: number;
  /** true when the owner can close this account right now and take the rent back */
  closeable: boolean;
  /** why a zero-balance account cannot be closed (set only when raw is 0 and closeable is false) */
  blockedReason?: string;
}

export interface WalletScan {
  owner: string;
  solLamports: number;
  accounts: ScannedAccount[];
  withBalance: ScannedAccount[];
  empty: ScannedAccount[];
  closeable: ScannedAccount[];
  reclaimableLamports: number;
}

// Account extensions that never stop a zero-balance account from being closed
const HARMLESS = new Set<ExtensionType>([ExtensionType.ImmutableOwner, ExtensionType.MemoTransfer, ExtensionType.CpiGuard]);

/** Read-only: needs only an address. Uses raw token accounts so nothing depends on RPC JSON parsing. */
export async function scanWallet(connection: Connection, owner: PublicKey): Promise<WalletScan> {
  const solLamports = await connection.getBalance(owner, 'confirmed');
  const accounts: ScannedAccount[] = [];

  for (const programId of [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID]) {
    const { value } = await connection.getTokenAccountsByOwner(owner, { programId }, 'confirmed');
    for (const { pubkey, account } of value) {
      const decoded = unpackAccount(pubkey, { ...account, data: Buffer.from(account.data) }, programId);
      const raw = decoded.amount;
      let blockedReason: string | undefined;
      if (raw === BigInt(0)) {
        if (decoded.isFrozen) blockedReason = 'Frozen by the token creator';
        else if (decoded.closeAuthority && !decoded.closeAuthority.equals(owner)) blockedReason = 'Another address controls closing';
        else if (programId.equals(TOKEN_2022_PROGRAM_ID)) {
          const types = getExtensionTypes(decoded.tlvData);
          const fee = getTransferFeeAmount(decoded);
          if (fee && fee.withheldAmount > BigInt(0)) blockedReason = 'Has withheld transfer fees to harvest first';
          else if (types.some((t) => t !== ExtensionType.TransferFeeAmount && !HARMLESS.has(t))) blockedReason = 'Has a token extension that blocks closing';
        }
      }
      accounts.push({
        address: pubkey.toBase58(),
        mint: decoded.mint.toBase58(),
        program: programId.equals(TOKEN_2022_PROGRAM_ID) ? 'Token-2022' : 'Token',
        raw,
        lamports: account.lamports,
        closeable: raw === BigInt(0) && !blockedReason,
        blockedReason,
      });
    }
  }

  const empty = accounts.filter((a) => a.raw === BigInt(0));
  const closeable = empty.filter((a) => a.closeable);
  return {
    owner: owner.toBase58(),
    solLamports,
    accounts,
    withBalance: accounts.filter((a) => a.raw > BigInt(0)),
    empty,
    closeable,
    reclaimableLamports: closeable.reduce((sum, a) => sum + a.lamports, 0),
  };
}

/** Largest close batch that stays well inside the transaction size limit. */
export const CLOSE_BATCH_SIZE = 20;

/** Unsigned close transactions. Rent always goes back to the owner, never anywhere else. */
export function buildCloseTransactions(owner: PublicKey, accounts: ScannedAccount[]): Transaction[] {
  const txs: Transaction[] = [];
  const todo = accounts.filter((a) => a.closeable);
  for (let i = 0; i < todo.length; i += CLOSE_BATCH_SIZE) {
    const tx = new Transaction();
    for (const a of todo.slice(i, i + CLOSE_BATCH_SIZE)) {
      const programId = a.program === 'Token-2022' ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;
      tx.add(createCloseAccountInstruction(new PublicKey(a.address), owner, owner, [], programId));
    }
    tx.feePayer = owner;
    txs.push(tx);
  }
  return txs;
}

export interface ReclaimWallet {
  publicKey: PublicKey;
  sendTransaction: (tx: Transaction, connection: Connection) => Promise<string>;
  signAllTransactions?: (txs: Transaction[]) => Promise<Transaction[]>;
}

export interface ReclaimResult {
  closed: number;
  failedBatches: number;
  signatures: string[];
}

/** Closes every closeable empty account. Batches are independent: one failure does not stop the rest. */
export async function reclaimRent(connection: Connection, wallet: ReclaimWallet, scan: WalletScan): Promise<ReclaimResult> {
  if (wallet.publicKey.toBase58() !== scan.owner) throw new Error('Connect the wallet you scanned to reclaim its rent.');
  const txs = buildCloseTransactions(wallet.publicKey, scan.closeable);
  const result: ReclaimResult = { closed: 0, failedBatches: 0, signatures: [] };
  if (txs.length === 0) return result;

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  txs.forEach((tx) => {
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
  });
  const signed = wallet.signAllTransactions ? await wallet.signAllTransactions(txs) : null;

  for (let i = 0; i < txs.length; i++) {
    try {
      const signature = signed
        ? await connection.sendRawTransaction(signed[i].serialize())
        : await wallet.sendTransaction(txs[i], connection);
      const confirmation = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');
      if (confirmation.value.err) throw new Error('rejected');
      result.signatures.push(signature);
      result.closed += txs[i].instructions.length;
    } catch {
      result.failedBatches += 1;
    }
  }
  return result;
}

export type { Holding };
