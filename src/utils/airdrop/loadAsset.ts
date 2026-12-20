import { Connection, PublicKey } from '@solana/web3.js';
import {
  ExtensionType,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  getExtensionTypes,
  getMint,
} from '@solana/spl-token';
import { Metadata } from '@metaplex-foundation/mpl-token-metadata';
import { metadataPda } from '@/utils/token/inspectToken';
import type { Asset } from './plan';
import type { Recipient } from './parseRecipients';

export const SOL_ASSET: Asset = { kind: 'sol', decimals: 9, symbol: 'SOL' };

export interface LoadedAsset {
  asset: Asset;
  warnings: string[];
}

/**
 * Look up the token the user wants to send. Refuses token types that cannot be sent safely
 * with plain transfers (transfer hooks, non-transferable tokens).
 */
export async function loadSplAsset(connection: Connection, mintAddress: string): Promise<LoadedAsset> {
  let mint: PublicKey;
  try {
    mint = new PublicKey(mintAddress.trim());
  } catch {
    throw new Error('That is not a valid token address.');
  }

  const info = await connection.getAccountInfo(mint, 'confirmed');
  if (!info) throw new Error('Token not found on this network. Check the address and the network.');

  let programId: PublicKey;
  if (info.owner.equals(TOKEN_PROGRAM_ID)) programId = TOKEN_PROGRAM_ID;
  else if (info.owner.equals(TOKEN_2022_PROGRAM_ID)) programId = TOKEN_2022_PROGRAM_ID;
  else throw new Error('That address is not a token mint.');

  const mintData = await getMint(connection, mint, 'confirmed', programId);
  if (mintData.decimals > 9) {
    throw new Error(`Tokens with ${mintData.decimals} decimals are not supported yet (maximum 9).`);
  }

  const warnings: string[] = [];
  if (programId.equals(TOKEN_2022_PROGRAM_ID)) {
    const extensions = getExtensionTypes(mintData.tlvData);
    if (extensions.includes(ExtensionType.TransferHook)) {
      throw new Error('This token has a transfer hook. Sending it needs extra accounts, which is not supported yet.');
    }
    if (extensions.includes(ExtensionType.NonTransferable)) {
      throw new Error('This token is non-transferable, so it cannot be airdropped.');
    }
    if (extensions.includes(ExtensionType.TransferFeeConfig)) {
      warnings.push('This token charges a transfer fee. Recipients will receive slightly less than the amounts listed.');
    }
  }

  let symbol = 'tokens';
  try {
    const metadata = await Metadata.fromAccountAddress(connection, metadataPda(mint));
    const clean = metadata.data.symbol.replace(/\0/g, '').trim();
    if (clean) symbol = clean;
  } catch {
    // No Metaplex metadata. The mint address is still shown.
  }

  return { asset: { kind: 'spl', mint, decimals: mintData.decimals, programId, symbol }, warnings };
}

export interface SenderBalances {
  /** raw units of the asset the sender holds (lamports for SOL) */
  assetRaw: bigint;
  lamports: number;
}

export async function loadSenderBalances(
  connection: Connection,
  sender: PublicKey,
  asset: Asset
): Promise<SenderBalances> {
  const lamports = await connection.getBalance(sender, 'confirmed');
  if (asset.kind === 'sol') return { assetRaw: BigInt(lamports), lamports };

  const ata = getAssociatedTokenAddressSync(asset.mint, sender, true, asset.programId);
  try {
    const balance = await connection.getTokenAccountBalance(ata, 'confirmed');
    return { assetRaw: BigInt(balance.value.amount), lamports };
  } catch {
    return { assetRaw: BigInt(0), lamports };
  }
}

/** How many recipients do not have a token account yet (the sender pays rent for each). */
export async function countMissingTokenAccounts(
  connection: Connection,
  recipients: Recipient[],
  asset: Asset
): Promise<number> {
  if (asset.kind !== 'spl') return 0;
  const addresses = recipients.map((r) =>
    getAssociatedTokenAddressSync(asset.mint, new PublicKey(r.address), true, asset.programId)
  );
  let missing = 0;
  for (let i = 0; i < addresses.length; i += 100) {
    const accounts = await connection.getMultipleAccountsInfo(addresses.slice(i, i + 100), 'confirmed');
    missing += accounts.filter((account) => account === null).length;
  }
  return missing;
}

export const tokenAccountRent = (connection: Connection, asset: Asset): Promise<number> =>
  // Token-2022 accounts carry an extra extension, so they are slightly larger than 165 bytes
  connection.getMinimumBalanceForRentExemption(asset.kind === 'spl' && asset.programId.equals(TOKEN_2022_PROGRAM_ID) ? 170 : 165);
