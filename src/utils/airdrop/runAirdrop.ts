import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import type { SendTransactionFn } from '@/utils/token/createToken';
import { simulateBeforeSigning } from '@/utils/token/simulate';
import type { PriorityLevel } from '@/utils/token/priorityFee';
import { assertExpectedCluster } from '@/utils/network';
import { Asset, Batch, buildTransaction } from './plan';

export type BatchStatus = 'pending' | 'signing' | 'sent' | 'confirmed' | 'failed';

export interface BatchState {
  index: number;
  recipients: number;
  status: BatchStatus;
  signature?: string;
  error?: string;
  /** true when the failure is final (the network rejected it), so a retry would fail the same way */
  final?: boolean;
}

export interface AirdropWallet {
  publicKey: PublicKey;
  sendTransaction: SendTransactionFn;
  /** When present, every transaction is signed with ONE wallet approval */
  signAllTransactions?: (transactions: Transaction[]) => Promise<Transaction[]>;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_ROUNDS = 3;

interface InFlight {
  batch: Batch;
  tx: Transaction;
  signature: string;
  lastValidBlockHeight: number;
}

/**
 * Send every batch. Safe to call again with the same batches: batches already confirmed are
 * skipped, and a batch that may have landed is checked on-chain before it is ever re-sent,
 * so nobody is paid twice.
 */
export async function runAirdrop(args: {
  connection: Connection;
  wallet: AirdropWallet;
  asset: Asset;
  batches: Batch[];
  states: BatchState[];
  priority: PriorityLevel;
  onUpdate: (states: BatchState[]) => void;
}): Promise<BatchState[]> {
  const { connection, wallet, asset, batches, priority, onUpdate } = args;
  const states = args.states.map((s) => ({ ...s }));
  const emit = () => onUpdate(states.map((s) => ({ ...s })));
  const set = (index: number, patch: Partial<BatchState>) => {
    Object.assign(states[index], patch);
    emit();
  };

  await assertExpectedCluster(connection);

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const todo = batches.filter((b) => states[b.index].status !== 'confirmed' && !states[b.index].final);
    if (todo.length === 0) break;

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    const txs = todo.map((batch) =>
      buildTransaction(batch, asset, wallet.publicKey, blockhash, lastValidBlockHeight, priority)
    );

    // Fail fast: dry-run the first transaction before the wallet opens
    if (round === 0) {
      await simulateBeforeSigning(connection, txs[0], wallet.publicKey);
    }

    const inFlight: InFlight[] = [];
    todo.forEach((b) => set(b.index, { status: 'signing', error: undefined }));

    if (wallet.signAllTransactions) {
      const signed = await wallet.signAllTransactions(txs);
      signed.forEach((tx, i) => {
        const sig = tx.signature;
        if (!sig) throw new Error('The wallet returned an unsigned transaction.');
        inFlight.push({ batch: todo[i], tx, signature: bs58Encode(sig), lastValidBlockHeight });
      });
      await Promise.all(
        inFlight.map(async (item) => {
          try {
            await connection.sendRawTransaction(item.tx.serialize(), { preflightCommitment: 'confirmed' });
            set(item.batch.index, { status: 'sent', signature: item.signature });
          } catch (err) {
            // Unknown outcome: it may or may not have reached the network. Resolved below.
            set(item.batch.index, { status: 'sent', signature: item.signature, error: messageOf(err) });
          }
        })
      );
    } else {
      // Wallet cannot batch-sign: one approval per transaction, sent in order
      for (let i = 0; i < txs.length; i++) {
        const signature = await wallet.sendTransaction(txs[i], connection, { preflightCommitment: 'confirmed' });
        inFlight.push({ batch: todo[i], tx: txs[i], signature, lastValidBlockHeight });
        set(todo[i].index, { status: 'sent', signature });
      }
    }

    await Promise.all(inFlight.map((item) => settle(connection, item, set)));
  }

  return states;
}

async function settle(
  connection: Connection,
  item: InFlight,
  set: (index: number, patch: Partial<BatchState>) => void
): Promise<void> {
  const { batch, signature, lastValidBlockHeight } = item;
  try {
    const result = await connection.confirmTransaction(
      { signature, blockhash: item.tx.recentBlockhash as string, lastValidBlockHeight },
      'confirmed'
    );
    if (result.value.err) {
      set(batch.index, {
        status: 'failed',
        final: true,
        error: `Rejected on-chain: ${JSON.stringify(result.value.err)}`,
      });
      return;
    }
    set(batch.index, { status: 'confirmed', error: undefined });
  } catch {
    // Confirmation wait ended without an answer. Ask the network directly, and only call it
    // "not landed" once its blockhash can no longer be used.
    const landed = await landedOnChain(connection, signature, lastValidBlockHeight);
    if (landed === 'confirmed') set(batch.index, { status: 'confirmed', error: undefined });
    else if (landed === 'failed') set(batch.index, { status: 'failed', final: true, error: 'Rejected on-chain.' });
    else set(batch.index, { status: 'failed', error: 'Not confirmed in time. It will be retried safely.' });
  }
}

/** 'confirmed' | 'failed' | 'not-landed' (only reported once the blockhash has expired) */
async function landedOnChain(
  connection: Connection,
  signature: string,
  lastValidBlockHeight: number
): Promise<'confirmed' | 'failed' | 'not-landed'> {
  for (let attempt = 0; attempt < 45; attempt++) {
    const { value } = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
    const status = value[0];
    if (status) {
      if (status.err) return 'failed';
      if (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized') return 'confirmed';
    }
    const height = await connection.getBlockHeight('confirmed');
    if (height > lastValidBlockHeight) {
      // One last look after expiry in case it landed at the very end
      const last = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
      const s = last.value[0];
      if (s && !s.err) return 'confirmed';
      if (s && s.err) return 'failed';
      return 'not-landed';
    }
    await sleep(2000);
  }
  return 'not-landed';
}

const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

// Minimal base58 so we do not need another dependency just to print a signature
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function bs58Encode(bytes: Uint8Array | Buffer): string {
  let value = BigInt(0);
  for (const byte of bytes) value = value * BigInt(256) + BigInt(byte);
  let out = '';
  while (value > BigInt(0)) {
    out = ALPHABET[Number(value % BigInt(58))] + out;
    value /= BigInt(58);
  }
  for (const byte of bytes) {
    if (byte === 0) out = '1' + out;
    else break;
  }
  return out;
}

export const initialStates = (batches: Batch[]): BatchState[] =>
  batches.map((b) => ({ index: b.index, recipients: b.recipients.length, status: 'pending' as BatchStatus }));
