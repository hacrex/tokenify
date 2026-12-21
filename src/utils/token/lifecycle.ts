import { Connection, PublicKey, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createBurnCheckedInstruction,
  createMintToCheckedInstruction,
  getAssociatedTokenAddressSync,
  getMint,
  getTokenMetadata,
} from '@solana/spl-token';
import { Metadata, createUpdateMetadataAccountV2Instruction } from '@metaplex-foundation/mpl-token-metadata';
import { createUpdateFieldInstruction, pack } from '@solana/spl-token-metadata';
import type { SendTransactionFn } from './createToken';
import { U64_MAX } from './amounts';
import { metadataPda } from './inspectToken';
import { simulateBeforeSigning } from './simulate';
import { assertExpectedCluster } from '@/utils/network';
import { parseAmount } from '@/utils/airdrop/parseRecipients';
import { MAX_NAME_BYTES, MAX_SYMBOL_BYTES, MAX_URI_BYTES } from '@/lib/validation';

const byteLength = (value: string) => new TextEncoder().encode(value).length;

interface MintContext {
  mintKey: PublicKey;
  programId: PublicKey;
  decimals: number;
  supply: bigint;
  mintAuthority: PublicKey | null;
}

async function loadMint(connection: Connection, mintAddress: string): Promise<MintContext> {
  let mintKey: PublicKey;
  try {
    mintKey = new PublicKey(mintAddress);
  } catch {
    throw new Error('That is not a valid token address.');
  }
  const info = await connection.getAccountInfo(mintKey, 'confirmed');
  if (!info) throw new Error('Token not found on this network.');
  const programId = info.owner.equals(TOKEN_2022_PROGRAM_ID)
    ? TOKEN_2022_PROGRAM_ID
    : info.owner.equals(TOKEN_PROGRAM_ID)
      ? TOKEN_PROGRAM_ID
      : null;
  if (!programId) throw new Error('That address is not a token mint.');
  const mint = await getMint(connection, mintKey, 'confirmed', programId);
  return { mintKey, programId, decimals: mint.decimals, supply: mint.supply, mintAuthority: mint.mintAuthority };
}

/** Dry-run, sign, send and wait for confirmation. Throws a readable error on any failure. */
async function execute(
  connection: Connection,
  wallet: PublicKey,
  sendTransaction: SendTransactionFn,
  instructions: TransactionInstruction[]
): Promise<string> {
  await assertExpectedCluster(connection);
  const tx = new Transaction().add(...instructions);
  await simulateBeforeSigning(connection, tx, wallet);

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  tx.recentBlockhash = blockhash;
  tx.lastValidBlockHeight = lastValidBlockHeight;
  tx.feePayer = wallet;

  const signature = await sendTransaction(tx, connection, { preflightCommitment: 'confirmed' });
  const result = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');
  if (result.value.err) throw new Error(`Transaction failed on-chain: ${JSON.stringify(result.value.err)}`);
  return signature;
}

/** Create more supply. Only possible while you still hold the mint authority. */
export async function mintMoreTokens(
  connection: Connection,
  wallet: PublicKey,
  sendTransaction: SendTransactionFn,
  mintAddress: string,
  amountText: string,
  recipientAddress?: string
): Promise<string> {
  const ctx = await loadMint(connection, mintAddress);
  if (!ctx.mintAuthority?.equals(wallet)) throw new Error('Your wallet is not this token\'s mint authority.');

  const amount = parseAmount(amountText.trim(), ctx.decimals);
  if ('error' in amount) throw new Error(amount.error);
  if (ctx.supply + amount.raw > U64_MAX) throw new Error('That would exceed the maximum possible supply for this token.');

  let recipient = wallet;
  if (recipientAddress?.trim()) {
    try {
      recipient = new PublicKey(recipientAddress.trim());
    } catch {
      throw new Error('The recipient is not a valid address.');
    }
  }
  const destination = getAssociatedTokenAddressSync(ctx.mintKey, recipient, true, ctx.programId);

  return execute(connection, wallet, sendTransaction, [
    createAssociatedTokenAccountIdempotentInstruction(wallet, destination, recipient, ctx.mintKey, ctx.programId),
    createMintToCheckedInstruction(ctx.mintKey, destination, wallet, amount.raw, ctx.decimals, [], ctx.programId),
  ]);
}

/** Permanently destroy some of your own tokens, reducing the total supply. */
export async function burnTokens(
  connection: Connection,
  wallet: PublicKey,
  sendTransaction: SendTransactionFn,
  mintAddress: string,
  amountText: string
): Promise<string> {
  const ctx = await loadMint(connection, mintAddress);
  const amount = parseAmount(amountText.trim(), ctx.decimals);
  if ('error' in amount) throw new Error(amount.error);

  const source = getAssociatedTokenAddressSync(ctx.mintKey, wallet, true, ctx.programId);
  let balance = BigInt(0);
  try {
    balance = BigInt((await connection.getTokenAccountBalance(source, 'confirmed')).value.amount);
  } catch {
    // no token account means no balance
  }
  if (amount.raw > balance) throw new Error('You are trying to burn more than your wallet holds.');

  return execute(connection, wallet, sendTransaction, [
    createBurnCheckedInstruction(source, ctx.mintKey, wallet, amount.raw, ctx.decimals, [], ctx.programId),
  ]);
}

export interface MetadataEdit {
  name: string;
  symbol: string;
  uri: string;
}

export function validateMetadataEdit(edit: MetadataEdit): string | null {
  if (!edit.name.trim()) return 'Name is required.';
  if (!edit.symbol.trim()) return 'Symbol is required.';
  if (byteLength(edit.name.trim()) > MAX_NAME_BYTES) return `Name is too long (maximum ${MAX_NAME_BYTES} bytes).`;
  if (byteLength(edit.symbol.trim()) > MAX_SYMBOL_BYTES) return `Symbol is too long (maximum ${MAX_SYMBOL_BYTES} bytes).`;
  if (byteLength(edit.uri.trim()) > MAX_URI_BYTES) return `Metadata link is too long (maximum ${MAX_URI_BYTES} bytes).`;
  if (edit.uri.trim() && !/^(https:\/\/|ipfs:\/\/|ar:\/\/)/.test(edit.uri.trim())) {
    return 'Metadata link must start with https://, ipfs:// or ar://.';
  }
  return null;
}

const clean = (value: string) => value.replace(/\0+$/g, '').trim();

/** Change name, symbol or metadata link. Only works while the metadata is still mutable. */
export async function updateTokenMetadata(
  connection: Connection,
  wallet: PublicKey,
  sendTransaction: SendTransactionFn,
  mintAddress: string,
  edit: MetadataEdit
): Promise<string> {
  const problem = validateMetadataEdit(edit);
  if (problem) throw new Error(problem);
  const ctx = await loadMint(connection, mintAddress);
  const next = { name: edit.name.trim(), symbol: edit.symbol.trim(), uri: edit.uri.trim() };

  if (ctx.programId.equals(TOKEN_2022_PROGRAM_ID)) {
    const current = await getTokenMetadata(connection, ctx.mintKey, 'confirmed', ctx.programId);
    if (!current?.updateAuthority) throw new Error('This token\'s metadata can no longer be changed.');
    if (!current.updateAuthority.equals(wallet)) throw new Error('Your wallet is not this token\'s update authority.');
    const fields: [string, string][] = [
      ['name', next.name],
      ['symbol', next.symbol],
      ['uri', next.uri],
    ];
    // Only send fields that changed. Growing a field needs extra rent, which the update pays.
    const changed = fields.filter(([key, value]) => (current as unknown as Record<string, string>)[key] !== value);
    if (changed.length === 0) throw new Error('Nothing changed.');

    // A longer name or link makes the mint account bigger, and the account must hold enough
    // SOL for its new size, so top it up first (paid by the wallet, shown in the wallet popup).
    const updated = { ...current, ...next };
    const growth = pack(updated).length - pack(current).length;
    const topUp: TransactionInstruction[] = [];
    if (growth > 0) {
      const account = await connection.getAccountInfo(ctx.mintKey, 'confirmed');
      if (!account) throw new Error('Token not found on this network.');
      const needed = await connection.getMinimumBalanceForRentExemption(account.data.length + growth);
      if (needed > account.lamports) {
        topUp.push(
          SystemProgram.transfer({ fromPubkey: wallet, toPubkey: ctx.mintKey, lamports: needed - account.lamports })
        );
      }
    }
    return execute(connection, wallet, sendTransaction, [
      ...topUp,
      ...changed.map(([field, value]) =>
        createUpdateFieldInstruction({
          programId: ctx.programId,
          metadata: ctx.mintKey,
          updateAuthority: wallet,
          field,
          value,
        })
      ),
    ]);
  }

  const pda = metadataPda(ctx.mintKey);
  const meta = await Metadata.fromAccountAddress(connection, pda, 'confirmed');
  if (!meta.isMutable) throw new Error('This token\'s metadata is permanently locked.');
  if (!meta.updateAuthority.equals(wallet)) throw new Error('Your wallet is not this token\'s update authority.');
  if (clean(meta.data.name) === next.name && clean(meta.data.symbol) === next.symbol && clean(meta.data.uri) === next.uri) {
    throw new Error('Nothing changed.');
  }

  return execute(connection, wallet, sendTransaction, [
    createUpdateMetadataAccountV2Instruction(
      { metadata: pda, updateAuthority: wallet },
      {
        updateMetadataAccountArgsV2: {
          data: {
            ...next,
            // keep everything else exactly as it is
            sellerFeeBasisPoints: meta.data.sellerFeeBasisPoints,
            creators: meta.data.creators,
            collection: meta.collection,
            uses: meta.uses,
          },
          updateAuthority: null,
          primarySaleHappened: null,
          isMutable: null,
        },
      }
    ),
  ]);
}
