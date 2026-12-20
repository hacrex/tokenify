import { formatRaw } from '@/utils/airdrop/parseRecipients';
import type { Holder } from './holders';

const plain = (raw: bigint, decimals: number) => formatRaw(raw, decimals).replace(/,/g, '');

export function holdersToCsv(holders: Holder[], decimals: number): string {
  const total = holders.reduce((sum, h) => sum + h.raw, BigInt(0));
  const lines = holders.map((h) => {
    // share with two decimals using integer math (basis points)
    const bps = total > BigInt(0) ? Number((h.raw * BigInt(10_000)) / total) / 100 : 0;
    return `${h.owner},${plain(h.raw, decimals)},${bps.toFixed(2)}`;
  });
  return ['owner,balance,share_percent', ...lines].join('\n') + '\n';
}

export type AirdropMode =
  | { kind: 'equal'; amount: string }
  | { kind: 'proportional'; pool: string };

export const PROPORTIONAL_DECIMALS = 6;

/**
 * Turn holders into an `address,amount` list for the airdrop tool.
 * Equal: everyone gets the same amount. Proportional: a pool is split by balance, rounded
 * DOWN to 6 decimals so the total never exceeds the pool. Holders whose share rounds to zero
 * are left out.
 */
export function holdersToAirdropCsv(holders: Holder[], mode: AirdropMode): { csv: string; rows: number } {
  if (mode.kind === 'equal') {
    const csv = ['address,amount', ...holders.map((h) => `${h.owner},${mode.amount}`)].join('\n');
    return { csv, rows: holders.length };
  }

  const poolMatch = /^(\d+)(?:\.(\d+))?$/.exec(mode.pool.trim());
  if (!poolMatch || (poolMatch[2]?.length ?? 0) > PROPORTIONAL_DECIMALS) {
    throw new Error(`Pool must be a number with at most ${PROPORTIONAL_DECIMALS} decimals.`);
  }
  const scale = BigInt(10) ** BigInt(PROPORTIONAL_DECIMALS);
  const poolUnits = BigInt(poolMatch[1]) * scale + BigInt((poolMatch[2] ?? '').padEnd(PROPORTIONAL_DECIMALS, '0') || '0');
  const total = holders.reduce((sum, h) => sum + h.raw, BigInt(0));
  if (total === BigInt(0)) throw new Error('No balances to split by.');

  const rows: string[] = [];
  for (const h of holders) {
    const units = (poolUnits * h.raw) / total;
    if (units > BigInt(0)) rows.push(`${h.owner},${plain(units, PROPORTIONAL_DECIMALS)}`);
  }
  return { csv: ['address,amount', ...rows].join('\n'), rows: rows.length };
}
