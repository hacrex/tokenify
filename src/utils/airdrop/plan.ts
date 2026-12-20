import { PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import type { Recipient } from './parseRecipients';
import { computeBudgetInstructions, PriorityLevel } from '@/utils/token/priorityFee';

export type Asset =
  | { kind: 'sol'; decimals: 9; symbol: 'SOL' }
  | { kind: 'spl'; mint: PublicKey; decimals: number; programId: PublicKey; symbol: string };

// Conservative sizes so every transaction stays under Solana's 1232 byte limit
// (checked in tests with worst-case random addresses).
export const SOL_PER_TX = 15;
export const SPL_PER_TX = 6;

export const SIGNATURE_FEE_LAMPORTS = 5_000;

export interface Batch {
  index: number;
  recipients: Recipient[];
}

export const batchSize = (asset: Asset) => (asset.kind === 'sol' ? SOL_PER_TX : SPL_PER_TX);

export function buildBatches(recipients: Recipient[], asset: Asset): Batch[] {
  const size = batchSize(asset);
  const batches: Batch[] = [];
  for (let i = 0; i < recipients.length; i += size) {
    batches.push({ index: batches.length, recipients: recipients.slice(i, i + size) });
  }
  return batches;
}

export const sourceTokenAccount = (asset: Asset, owner: PublicKey): PublicKey => {
  if (asset.kind !== 'spl') throw new Error('SOL transfers do not use a token account.');
  return getAssociatedTokenAddressSync(asset.mint, owner, true, asset.programId);
};

export function batchInstructions(
  batch: Batch,
  asset: Asset,
  sender: PublicKey,
  priority: PriorityLevel = 'none'
): TransactionInstruction[] {
  const count = batch.recipients.length;

  if (asset.kind === 'sol') {
    const transfers = batch.recipients.map((r) =>
      SystemProgram.transfer({
        fromPubkey: sender,
        toPubkey: new PublicKey(r.address),
        lamports: r.raw,
      })
    );
    return [...computeBudgetInstructions(priority, 5_000 + 500 * count), ...transfers];
  }

  const source = sourceTokenAccount(asset, sender);
  const instructions: TransactionInstruction[] = [];
  for (const r of batch.recipients) {
    const owner = new PublicKey(r.address);
    const destination = getAssociatedTokenAddressSync(asset.mint, owner, true, asset.programId);
    // Idempotent: creates the recipient's token account if missing, does nothing if it exists.
    instructions.push(
      createAssociatedTokenAccountIdempotentInstruction(sender, destination, owner, asset.mint, asset.programId),
      createTransferCheckedInstruction(
        source,
        asset.mint,
        destination,
        sender,
        r.raw,
        asset.decimals,
        [],
        asset.programId
      )
    );
  }
  return [...computeBudgetInstructions(priority, 5_000 + 45_000 * count), ...instructions];
}

export function buildTransaction(
  batch: Batch,
  asset: Asset,
  sender: PublicKey,
  blockhash: string,
  lastValidBlockHeight: number,
  priority: PriorityLevel = 'none'
): Transaction {
  const tx = new Transaction({ feePayer: sender, blockhash, lastValidBlockHeight });
  tx.add(...batchInstructions(batch, asset, sender, priority));
  return tx;
}

export interface CostEstimate {
  totalRaw: bigint;
  recipients: number;
  batches: number;
  newAccounts: number;
  rentLamports: number;
  networkLamports: number;
  priorityLamports: number;
  /** SOL the sender needs on top of the tokens being sent */
  extraLamports: number;
}

export function estimateCost(args: {
  recipients: Recipient[];
  asset: Asset;
  newAccounts: number;
  ataRentLamports: number;
  priorityLamportsPerBatch: number;
}): CostEstimate {
  const { recipients, asset, newAccounts, ataRentLamports, priorityLamportsPerBatch } = args;
  const batches = Math.ceil(recipients.length / batchSize(asset));
  const totalRaw = recipients.reduce((sum, r) => sum + r.raw, BigInt(0));
  const rentLamports = asset.kind === 'spl' ? newAccounts * ataRentLamports : 0;
  const networkLamports = batches * SIGNATURE_FEE_LAMPORTS;
  const priorityLamports = batches * priorityLamportsPerBatch;
  return {
    totalRaw,
    recipients: recipients.length,
    batches,
    newAccounts: asset.kind === 'spl' ? newAccounts : 0,
    rentLamports,
    networkLamports,
    priorityLamports,
    extraLamports: rentLamports + networkLamports + priorityLamports,
  };
}
