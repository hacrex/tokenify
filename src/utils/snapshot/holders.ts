import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID, getMint } from '@solana/spl-token';

export interface Holder {
  owner: string;
  /** raw units, summed over every token account the owner has for this mint */
  raw: bigint;
}

export interface HolderSnapshot {
  mint: string;
  decimals: number;
  takenAt: string;
  slot: number;
  holders: Holder[];
  /** token accounts with a zero balance that were left out */
  emptyAccounts: number;
}

// Token account layout: mint (0..32) owner (32..64) amount (64..72). We only ask the RPC for the
// owner and amount bytes, which keeps the response small.
const OWNER_OFFSET = 32;
const SLICE_LENGTH = 40;

export function decodeSlice(data: Uint8Array): { owner: string; raw: bigint } {
  const owner = new PublicKey(data.slice(0, 32)).toBase58();
  let raw = BigInt(0);
  for (let i = 7; i >= 0; i--) raw = (raw << BigInt(8)) | BigInt(data[32 + i]);
  return { owner, raw };
}

/** Add up balances per owner and sort largest first. Pure, so it can be tested. */
export function aggregateHolders(
  accounts: { owner: string; raw: bigint }[],
  minRaw: bigint = BigInt(1)
): { holders: Holder[]; emptyAccounts: number } {
  const totals = new Map<string, bigint>();
  let emptyAccounts = 0;
  for (const { owner, raw } of accounts) {
    if (raw === BigInt(0)) {
      emptyAccounts++;
      continue;
    }
    totals.set(owner, (totals.get(owner) ?? BigInt(0)) + raw);
  }
  const holders = [...totals.entries()]
    .filter(([, raw]) => raw >= minRaw)
    .map(([owner, raw]) => ({ owner, raw }))
    .sort((a, b) => (a.raw === b.raw ? a.owner.localeCompare(b.owner) : a.raw > b.raw ? -1 : 1));
  return { holders, emptyAccounts };
}

/**
 * List every holder of a token. This reads all token accounts for the mint, which many public
 * RPC endpoints refuse for popular tokens. In that case a clear message tells the user to use
 * their own RPC (VITE_SOLANA_RPC_URL).
 */
export async function snapshotTokenHolders(
  connection: Connection,
  mintAddress: string,
  minRaw: bigint = BigInt(1)
): Promise<HolderSnapshot> {
  let mint: PublicKey;
  try {
    mint = new PublicKey(mintAddress.trim());
  } catch {
    throw new Error('That is not a valid token address.');
  }

  const info = await connection.getAccountInfo(mint, 'confirmed');
  if (!info) throw new Error('Token not found on this network. Check the address and the network.');
  const programId = info.owner.equals(TOKEN_2022_PROGRAM_ID)
    ? TOKEN_2022_PROGRAM_ID
    : info.owner.equals(TOKEN_PROGRAM_ID)
      ? TOKEN_PROGRAM_ID
      : null;
  if (!programId) throw new Error('That address is not a token mint.');

  const mintData = await getMint(connection, mint, 'confirmed', programId);

  // Legacy token accounts are exactly 165 bytes. Token-2022 accounts can be longer.
  const filters = [{ memcmp: { offset: 0, bytes: mint.toBase58() } }, ...(programId.equals(TOKEN_PROGRAM_ID) ? [{ dataSize: 165 }] : [])];

  let response;
  try {
    response = await connection.getProgramAccounts(programId, {
      commitment: 'confirmed',
      withContext: true,
      dataSlice: { offset: OWNER_OFFSET, length: SLICE_LENGTH },
      filters,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/too many|excluded|not available|403|429|large|timeout|scan/i.test(message)) {
      throw new Error(
        'The RPC endpoint refused to list all holders of this token (common on the free public endpoint for popular tokens). Set VITE_SOLANA_RPC_URL to your own RPC provider and try again.'
      );
    }
    throw new Error(`Could not read token accounts: ${message}`);
  }

  const decoded = response.value.map(({ account }) => decodeSlice(account.data));
  const { holders, emptyAccounts } = aggregateHolders(decoded, minRaw);

  return {
    mint: mint.toBase58(),
    decimals: mintData.decimals,
    takenAt: new Date().toISOString(),
    slot: response.context.slot,
    holders,
    emptyAccounts,
  };
}
