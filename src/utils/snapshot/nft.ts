import { Connection, PublicKey } from '@solana/web3.js';

export interface NftHolder {
  mint: string;
  owner: string;
}

export interface NftSnapshot {
  takenAt: string;
  holders: NftHolder[];
  failed: { mint: string; reason: string }[];
}

export const MAX_NFT_MINTS = 500;

export function parseMintList(text: string): { mints: string[]; invalid: string[] } {
  const seen = new Set<string>();
  const invalid: string[] = [];
  for (const token of text.replace(/^\uFEFF/, '').split(/[\s,;]+/).filter(Boolean)) {
    if (/^(mint|address)s?$/i.test(token) && seen.size === 0) continue; // header
    try {
      seen.add(new PublicKey(token).toBase58());
    } catch {
      invalid.push(token);
    }
  }
  return { mints: [...seen], invalid };
}

/**
 * Find the current owner of each NFT in a list of mint addresses. An NFT has supply 1, so the
 * single token account holding it belongs to the owner. This works on any RPC and does not need
 * a special NFT indexer; collections are supplied as a list of mints.
 */
export async function snapshotNftOwners(connection: Connection, mints: string[]): Promise<NftSnapshot> {
  const holders: NftHolder[] = [];
  const failed: { mint: string; reason: string }[] = [];

  const queue = [...mints];
  const worker = async () => {
    for (let mint = queue.shift(); mint; mint = queue.shift()) {
      try {
        const largest = await connection.getTokenLargestAccounts(new PublicKey(mint), 'confirmed');
        const holding = largest.value.find((account) => account.amount !== '0');
        if (!holding) {
          failed.push({ mint, reason: 'No one holds this token (burned or empty).' });
          continue;
        }
        const account = await connection.getParsedAccountInfo(holding.address, 'confirmed');
        const data = account.value?.data;
        const owner = data && 'parsed' in data ? (data.parsed?.info?.owner as string | undefined) : undefined;
        if (!owner) {
          failed.push({ mint, reason: 'Could not read the owner.' });
          continue;
        }
        holders.push({ mint, owner });
      } catch (err) {
        failed.push({ mint, reason: err instanceof Error ? err.message.slice(0, 120) : 'Lookup failed.' });
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));

  holders.sort((a, b) => a.mint.localeCompare(b.mint));
  return { takenAt: new Date().toISOString(), holders, failed };
}

/** One row per owner with how many NFTs they hold */
export function countByOwner(holders: NftHolder[]): { owner: string; count: number }[] {
  const counts = new Map<string, number>();
  holders.forEach((h) => counts.set(h.owner, (counts.get(h.owner) ?? 0) + 1));
  return [...counts.entries()]
    .map(([owner, count]) => ({ owner, count }))
    .sort((a, b) => b.count - a.count || a.owner.localeCompare(b.owner));
}
