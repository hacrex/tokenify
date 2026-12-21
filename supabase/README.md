# MemeByte backend (Supabase)

What it does today: when a token is created, the site asks `record-token` to look at the
transaction on-chain, then stores the token, checks the fee that was paid against the active fee
configuration, and writes an audit log row. The site works without it.

## Set up

1. Create a Supabase project.
2. Run `supabase/migrations/0001_init.sql` (SQL editor, or `supabase db push`).
3. In Netlify, add: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SOLANA_RPC_URL_DEVNET`,
   `SOLANA_RPC_URL_MAINNET`. Redeploy.
4. Create a token on devnet, then check the `tokens`, `fee_records` and `audit_logs` tables.

## Changing fees

Fees live in `fee_config`. Insert a NEW row with a higher `version`, then set it active (and the
old one inactive) in one transaction. Never edit old rows: past payments are checked against the
version in force. The checker has a test that the seeded values match the app's constants, but the
app's own constants (`src/utils/token/feeCalculation.ts`) must be changed in step with the table.

## What this does NOT do

The fee is paid by a transaction the user's browser builds, so this is a check after the fact
(detect and report), not a lock. Anyone running a modified copy of the site can skip the fee.
That is true of every on-chain tool. Use `fee_records` where `status = 'underpaid'` to see it.

## Access rules (RLS)

- `fee_config` (active row) and `tokens` are readable by anyone. They only hold public data.
- `fee_records` and `audit_logs` cannot be read or written from the browser at all.
- Nothing is writable from the browser. Only the Netlify functions (service role) write.
- `audit_logs` rejects updates and deletes.

## Still to do before real money

- Make the fee wallet a multisig (docs 07) and rotate to it with a new `fee_config` version.
- Add rate limiting in front of `record-token`.
