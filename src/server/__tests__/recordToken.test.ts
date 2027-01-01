import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../../netlify/functions/record-token';

const SIG = '5'.repeat(88);
const RECEIVER = 'nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3';
const CREATOR = 'Creator111111111111111111111111111111111111';
const MINT = 'Mint1111111111111111111111111111111111111111';
const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

const chainTx = (paid: number, keepFreeze = true) => ({
  meta: { err: null },
  transaction: {
    message: {
      accountKeys: [{ pubkey: CREATOR, signer: true }],
      instructions: [
        { program: 'system', programId: '1111', parsed: { type: 'transfer', info: { source: CREATOR, destination: RECEIVER, lamports: paid } } },
        { program: 'spl-token', programId: TOKEN, parsed: { type: 'initializeMint2', info: { mint: MINT, decimals: 9, mintAuthority: CREATOR, ...(keepFreeze ? { freezeAuthority: CREATOR } : {}) } } },
        { program: 'spl-token', programId: TOKEN, parsed: { type: 'setAuthority', info: { mint: MINT, authorityType: 'mintTokens', newAuthority: null } } },
      ],
    },
  },
});

const request = (body: unknown, extra: Record<string, string> = {}) =>
  new Request('https://memebyte.fun/.netlify/functions/record-token', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'memebyte.fun', ...extra },
    body: JSON.stringify(body),
  });

describe('record-token function', () => {
  let writes: { url: string; body: unknown }[];

  beforeEach(() => {
    writes = [];
    process.env.SUPABASE_URL = 'https://db.example.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
    process.env.SOLANA_RPC_URL_DEVNET = 'https://rpc.example.com';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SOLANA_RPC_URL_DEVNET;
  });

  const stubBackend = (paid: number, alreadyRecorded = false) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        const ok = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });
        if (u.startsWith('https://rpc.example.com')) return ok({ result: chainTx(paid) });
        if (u.includes('fee_records?select')) return ok(alreadyRecorded ? [{ status: 'ok' }] : []);
        if (u.includes('fee_config?select')) return ok([{ version: 1, fee_receiver: RECEIVER, revoke_fee_lamports: 100000000 }]);
        if (init?.method === 'POST') writes.push({ url: u, body: JSON.parse(String(init.body)) });
        return ok([]);
      })
    );

  it('answers 501 when the backend is not configured', async () => {
    delete process.env.SUPABASE_URL;
    expect((await handler(request({ signature: SIG, network: 'devnet' }))).status).toBe(501);
  });

  it('rejects other origins, bad input and wrong methods', async () => {
    expect((await handler(request({ signature: SIG, network: 'devnet' }, { origin: 'https://evil.example' }))).status).toBe(403);
    expect((await handler(request({ signature: 'nope', network: 'devnet' }))).status).toBe(400);
    expect((await handler(request({ signature: SIG, network: 'testnet' }))).status).toBe(400);
    expect((await handler(new Request('https://memebyte.fun/x', { method: 'GET' }))).status).toBe(405);
  });

  it('stores token, fee record and audit row from the CHAIN data, not the request', async () => {
    stubBackend(100_000_000); // only mint revoked => flat fee due; 0.1 paid with a 0.1 flat config => ok
    const res = await handler(request({ signature: SIG, network: 'devnet', creator: 'Spoofed', mint: 'Spoofed' }));
    expect(await res.json()).toEqual({ recorded: true, status: 'ok' });
    const tables = writes.map((w) => w.url.split('/rest/v1/')[1]);
    expect(tables).toEqual(['tokens', 'fee_records', 'audit_logs']);
    expect(writes[0].body).toMatchObject({ mint: MINT, creator: CREATOR, mint_authority_revoked: true, freeze_authority_revoked: false, network: 'devnet' });
  });

  it('records underpayment in fee_records and the audit log', async () => {
    // freeze + mint revoked => at least 0.2 SOL due, only 0.05 paid
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        const ok = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });
        if (u.startsWith('https://rpc.example.com')) return ok({ result: chainTx(50_000_000, false) });
        if (u.includes('fee_records?select')) return ok([]);
        if (u.includes('fee_config?select')) return ok([{ version: 1, fee_receiver: RECEIVER, revoke_fee_lamports: 100000000 }]);
        if (init?.method === 'POST') writes.push({ url: u, body: JSON.parse(String(init.body)) });
        return ok([]);
      })
    );
    const res = await handler(request({ signature: SIG, network: 'devnet' }));
    expect(await res.json()).toEqual({ recorded: true, status: 'underpaid' });
    expect(writes.find((w) => w.url.endsWith('audit_logs'))?.body).toMatchObject({ action: 'fee.underpaid', subject: MINT });
  });

  it('does nothing twice for a signature that is already recorded', async () => {
    stubBackend(100_000_000, true);
    const res = await handler(request({ signature: SIG, network: 'devnet' }));
    expect(await res.json()).toEqual({ recorded: true, status: 'ok' });
    expect(writes).toHaveLength(0);
  });
});
