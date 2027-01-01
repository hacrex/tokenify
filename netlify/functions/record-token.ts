// Records a finished token creation and reconciles the fee that was paid.
//
// POST /.netlify/functions/record-token   { "signature": "<tx signature>", "network": "devnet" | "mainnet" }
//
// The browser only tells us WHICH transaction to look at. Everything stored comes from the
// chain itself (fetched here with the server's RPC), so a caller cannot invent tokens, creators
// or payments. Needs these environment variables (Netlify, no VITE_ prefix):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SOLANA_RPC_URL_DEVNET, SOLANA_RPC_URL_MAINNET
// If they are missing the function answers 501 and the site keeps working without it.

import { verifyCreationTransaction, type FeeConfig, type ParsedTransactionLike } from '../../src/server/verifyCreation';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const SIGNATURE = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return json(501, { recorded: false, reason: 'Recording is not configured.' });

  // Same-origin only
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return json(403, { error: 'Forbidden' });

  let body: { signature?: unknown; network?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Invalid JSON body.' });
  }
  const signature = typeof body.signature === 'string' ? body.signature : '';
  const network = body.network === 'mainnet' || body.network === 'devnet' ? body.network : null;
  if (!SIGNATURE.test(signature) || !network) return json(400, { error: 'Invalid signature or network.' });

  const rpcUrl = network === 'mainnet' ? process.env.SOLANA_RPC_URL_MAINNET : process.env.SOLANA_RPC_URL_DEVNET;
  if (!rpcUrl) return json(501, { recorded: false, reason: 'No RPC endpoint configured for this network.' });

  const db = async (path: string, init: RequestInit = {}) =>
    fetch(`${supabaseUrl}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

  try {
    // Already recorded? Then there is nothing to do.
    const existing = await (await db(`fee_records?select=status&network=eq.${network}&tx_signature=eq.${signature}`)).json();
    if (Array.isArray(existing) && existing.length > 0) return json(200, { recorded: true, status: existing[0].status });

    // Fee rules currently in force
    const configRows = await (await db('fee_config?select=version,fee_receiver,revoke_fee_lamports&is_active=eq.true')).json();
    const row = Array.isArray(configRows) ? configRows[0] : null;
    if (!row) return json(503, { error: 'No active fee configuration.' });
    const config: FeeConfig = {
      version: row.version,
      feeReceiver: row.fee_receiver,
      flatFeeLamports: BigInt(row.revoke_fee_lamports) // column name kept; it holds the flat fee since version 2,
    };

    // The transaction itself, straight from the chain. A just-confirmed transaction can take a
    // moment to appear on the RPC, so try a few times.
    let tx: ParsedTransactionLike | null = null;
    for (let attempt = 0; attempt < 4 && !tx; attempt++) {
      const rpc = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getTransaction',
          params: [signature, { encoding: 'jsonParsed', commitment: 'confirmed', maxSupportedTransactionVersion: 0 }],
        }),
      });
      tx = ((await rpc.json()) as { result?: ParsedTransactionLike | null }).result ?? null;
      if (!tx) await sleep(1500);
    }

    const result = verifyCreationTransaction(tx, config);
    if ('reason' in result) {
      await db('audit_logs', {
        method: 'POST',
        body: JSON.stringify({ actor: 'system', action: 'token.rejected', subject: signature, details: { network, reason: result.reason } }),
      });
      return json(422, { recorded: false, reason: result.reason });
    }

    const insert = (table: string, payload: unknown) =>
      db(table, { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(payload) });

    await insert('tokens', {
      network,
      mint: result.mint,
      creator: result.creator,
      tx_signature: signature,
      token_program: result.tokenProgram,
      mint_authority_revoked: result.mintAuthorityRevoked,
      freeze_authority_revoked: result.freezeAuthorityRevoked,
    });
    await insert('fee_records', {
      network,
      tx_signature: signature,
      payer: result.creator,
      paid_lamports: result.paidLamports.toString(),
      expected_min_lamports: result.expectedMinLamports.toString(),
      expected_max_lamports: result.expectedMaxLamports.toString(),
      fee_config_version: config.version,
      status: result.status,
    });
    await db('audit_logs', {
      method: 'POST',
      body: JSON.stringify({
        actor: result.creator,
        action: result.status === 'ok' ? 'token.recorded' : `fee.${result.status}`,
        subject: result.mint,
        details: { network, signature, paid: result.paidLamports.toString(), expected_min: result.expectedMinLamports.toString(), expected_max: result.expectedMaxLamports.toString() },
      }),
    });

    return json(200, { recorded: true, status: result.status });
  } catch (err) {
    console.error('record-token failed', err);
    return json(502, { error: 'Could not record this token right now.' });
  }
};
