import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID, unpackAccount, unpackMint } from '@solana/spl-token';

/** Tokens sent here are gone for good: nobody holds this key. */
export const INCINERATOR = new PublicKey('1nc1nerator11111111111111111111111111111111');

export type HolderKind = 'burned' | 'program' | 'wallet';

export interface LpHolder {
  tokenAccount: string;
  owner: string;
  kind: HolderKind;
  raw: bigint;
  percent: number;
}

export interface LpSafetyReport {
  mint: string;
  supplyRaw: bigint;
  holders: LpHolder[];
  burnedPercent: number;
  programPercent: number;
  walletPercent: number;
  /** share of supply not covered by the 20 largest accounts */
  unseenPercent: number;
  verdict: 'strong' | 'partial' | 'weak';
  summary: string;
}

const pct = (part: bigint, total: bigint) => (total === BigInt(0) ? 0 : Number((part * BigInt(10000)) / total) / 100);

export function classifyHolder(owner: PublicKey): HolderKind {
  if (owner.equals(INCINERATOR)) return 'burned';
  // A program-derived address has no private key, so only a program can move its tokens.
  return PublicKey.isOnCurve(owner.toBytes()) ? 'wallet' : 'program';
}

export function buildReport(mint: string, supplyRaw: bigint, holders: LpHolder[]): LpSafetyReport {
  const sum = (kind: HolderKind) => holders.filter((h) => h.kind === kind).reduce((s, h) => s + h.raw, BigInt(0));
  const seen = holders.reduce((s, h) => s + h.raw, BigInt(0));
  const burnedPercent = pct(sum('burned'), supplyRaw);
  const programPercent = pct(sum('program'), supplyRaw);
  const walletPercent = pct(sum('wallet'), supplyRaw);
  const unseenPercent = pct(supplyRaw - seen, supplyRaw);

  // Wallets (plus the unseen tail) can pull liquidity. Program-held share may be a locker OR a vault anyone could be behind.
  const withdrawable = walletPercent + unseenPercent;
  let verdict: LpSafetyReport['verdict'];
  let summary: string;
  if (supplyRaw === BigInt(0)) {
    verdict = 'weak';
    summary = 'The LP supply is zero. Either the pool is empty or this is not an LP mint.';
  } else if (burnedPercent >= 95) {
    verdict = 'strong';
    summary = `${burnedPercent.toFixed(1)}% of the LP supply sits in the burn address. That liquidity cannot be pulled.`;
  } else if (withdrawable <= 5) {
    verdict = 'partial';
    summary = `Almost all LP tokens (${programPercent.toFixed(1)}%) sit in program-controlled accounts. That is a lock only if the program is a real locker with an unlock date. Check the owner program before trusting it.`;
  } else {
    verdict = 'weak';
    summary = `Up to ${withdrawable.toFixed(1)}% of the LP supply is held by ordinary wallets or small accounts. Whoever holds them can remove liquidity.`;
  }
  return { mint, supplyRaw, holders, burnedPercent, programPercent, walletPercent, unseenPercent, verdict, summary };
}

/** Read-only check of who holds an LP mint. */
export async function checkLpSafety(connection: Connection, lpMint: PublicKey): Promise<LpSafetyReport> {
  const mintInfo = await connection.getAccountInfo(lpMint, 'confirmed');
  if (!mintInfo) throw new Error('Mint not found on this network.');
  const programId = mintInfo.owner.equals(TOKEN_2022_PROGRAM_ID) ? TOKEN_2022_PROGRAM_ID : mintInfo.owner;
  if (!programId.equals(TOKEN_PROGRAM_ID) && !programId.equals(TOKEN_2022_PROGRAM_ID)) throw new Error('That address is not a token mint.');
  const supply = unpackMint(lpMint, mintInfo, programId).supply;

  const largest = await connection.getTokenLargestAccounts(lpMint, 'confirmed');
  const keys = largest.value.map((v) => v.address);
  const infos = keys.length ? await connection.getMultipleAccountsInfo(keys, 'confirmed') : [];
  const holders: LpHolder[] = [];
  infos.forEach((info, i) => {
    if (!info) return;
    const acc = unpackAccount(keys[i], info, programId);
    if (acc.amount === BigInt(0)) return;
    holders.push({
      tokenAccount: keys[i].toBase58(),
      owner: acc.owner.toBase58(),
      kind: classifyHolder(acc.owner),
      raw: acc.amount,
      percent: pct(acc.amount, supply),
    });
  });
  return buildReport(lpMint.toBase58(), supply, holders);
}
