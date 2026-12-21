import { Connection, PublicKey } from '@solana/web3.js';
import { Metadata } from '@metaplex-foundation/mpl-token-metadata';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { metadataPda } from './inspectToken';

export interface CreatedToken {
  mint: string;
  name: string;
  symbol: string;
  wallet: string;
  network: string;
  createdAt: number;
}

const KEY = 'memebyte.createdTokens.v1';
const MAX_KEPT = 200;

const readAll = (): CreatedToken[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/** Remember a token this browser created. Per-browser convenience only, never required. */
export function rememberCreatedToken(token: CreatedToken): void {
  try {
    const rest = readAll().filter((t) => !(t.mint === token.mint && t.network === token.network));
    localStorage.setItem(KEY, JSON.stringify([token, ...rest].slice(0, MAX_KEPT)));
  } catch {
    // storage blocked (private window): the dashboard still works through on-chain lookups
  }
}

export const getCreatedTokens = (wallet: string, network: string): CreatedToken[] =>
  readAll().filter((t) => t.wallet === wallet && t.network === network);

export interface Holding {
  mint: string;
  raw: bigint;
  decimals: number;
  program: 'Token' | 'Token-2022';
  name?: string;
  symbol?: string;
}

const clean = (value: string) => value.replace(/\0+$/g, '').trim();

/** Every token the wallet currently holds (works on any RPC), with names where Metaplex has them. */
export async function loadHoldings(connection: Connection, owner: PublicKey): Promise<Holding[]> {
  const holdings: Holding[] = [];
  for (const programId of [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID]) {
    const { value } = await connection.getParsedTokenAccountsByOwner(owner, { programId }, 'confirmed');
    for (const { account } of value) {
      const info = account.data.parsed?.info;
      if (!info) continue;
      const raw = BigInt(info.tokenAmount.amount);
      if (raw === BigInt(0)) continue;
      holdings.push({
        mint: info.mint,
        raw,
        decimals: info.tokenAmount.decimals,
        program: programId.equals(TOKEN_2022_PROGRAM_ID) ? 'Token-2022' : 'Token',
      });
    }
  }

  // Names for classic tokens, in batches
  const classic = holdings.filter((h) => h.program === 'Token');
  for (let i = 0; i < classic.length; i += 100) {
    const slice = classic.slice(i, i + 100);
    const accounts = await connection.getMultipleAccountsInfo(
      slice.map((h) => metadataPda(new PublicKey(h.mint))),
      'confirmed'
    );
    accounts.forEach((account, index) => {
      if (!account) return;
      try {
        const [meta] = Metadata.deserialize(account.data);
        slice[index].name = clean(meta.data.name);
        slice[index].symbol = clean(meta.data.symbol);
      } catch {
        // unreadable metadata: keep the bare mint
      }
    });
  }
  return holdings.sort((a, b) => (a.symbol ?? 'zzz').localeCompare(b.symbol ?? 'zzz'));
}

/**
 * Mints where this wallet is STILL the mint authority. Many creators revoke it, so this only
 * finds tokens they can still mint more of. Some RPC endpoints refuse this scan.
 */
export async function findMintsControlledBy(
  connection: Connection,
  wallet: PublicKey
): Promise<{ mints: string[]; limited: boolean }> {
  const mints = new Set<string>();
  let limited = false;
  for (const programId of [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID]) {
    try {
      const accounts = await connection.getProgramAccounts(programId, {
        commitment: 'confirmed',
        dataSlice: { offset: 0, length: 0 },
        // mint authority is stored after a 4 byte "present" flag
        filters: [{ memcmp: { offset: 4, bytes: wallet.toBase58() } }, ...(programId.equals(TOKEN_PROGRAM_ID) ? [{ dataSize: 82 }] : [])],
      });
      accounts.forEach(({ pubkey }) => mints.add(pubkey.toBase58()));
    } catch {
      limited = true;
    }
  }
  return { mints: [...mints], limited };
}
