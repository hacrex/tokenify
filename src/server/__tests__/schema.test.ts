import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUTHORITY_REVOKE_FEE_SOL, FEE_RECEIVER } from '@/utils/token/feeCalculation';

// Guards against the database seed and the app constants drifting apart
describe('fee_config seed matches the app', () => {
  const sql = readFileSync(resolve(__dirname, '../../../supabase/migrations/0001_init.sql'), 'utf8');

  it('uses the same fee receiver', () => {
    expect(sql).toContain(`'${FEE_RECEIVER.toBase58()}'`);
  });

  it('uses the same revoke fee in lamports', () => {
    const lamports = Math.round(AUTHORITY_REVOKE_FEE_SOL * 1_000_000_000);
    expect(sql).toContain(String(lamports));
  });

  it('enables row level security on every table', () => {
    const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThanOrEqual(4);
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table}`);
    }
  });
});
