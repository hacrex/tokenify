import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FEE_RECEIVER, FLAT_FEE_LAMPORTS } from '@/utils/token/feeCalculation';

// Guards against the database seed and the app constants drifting apart
describe('fee_config seed matches the app', () => {
  const sql = readFileSync(resolve(__dirname, '../../../supabase/migrations/0001_init.sql'), 'utf8');

  it('uses the same fee receiver', () => {
    expect(sql).toContain(`'${FEE_RECEIVER.toBase58()}'`);
  });

  it('the active (flat) fee migration uses the same fee and receiver as the app', () => {
    const flat = readFileSync(resolve(__dirname, '../../../supabase/migrations/0002_flat_fee.sql'), 'utf8');
    expect(flat).toContain(String(FLAT_FEE_LAMPORTS));
    expect(flat).toContain(`'${FEE_RECEIVER.toBase58()}'`);
    expect(flat).toContain('is_active = false');
  });

  it('enables row level security on every table', () => {
    const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThanOrEqual(4);
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table}`);
    }
  });
});
