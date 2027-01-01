-- MemeByte backend schema. Apply with the Supabase CLI (`supabase db push`) or paste into the
-- SQL editor. Writes happen ONLY through Netlify functions using the service role key, which
-- bypasses RLS. The browser (anon key) never writes anything.

create extension if not exists pgcrypto;

-- 1. Versioned fee configuration -------------------------------------------------------------
-- Exactly one row is active. Changing fees = insert a new version and activate it; old rows are
-- kept so every payment can be checked against the fees in force when it was made.
create table if not exists public.fee_config (
  id               uuid primary key default gen_random_uuid(),
  version          integer not null unique,
  fee_receiver     text not null,
  revoke_fee_lamports bigint not null check (revoke_fee_lamports >= 0),
  is_active        boolean not null default false,
  note             text,
  created_at       timestamptz not null default now()
);
create unique index if not exists fee_config_one_active on public.fee_config (is_active) where is_active;

insert into public.fee_config (version, fee_receiver, revoke_fee_lamports, is_active, note)
values (1, 'nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3', 100000000, true, 'Initial: 0.1 SOL per revoked authority')
on conflict (version) do nothing;

-- 2. Tokens created through the site ---------------------------------------------------------
create table if not exists public.tokens (
  id            uuid primary key default gen_random_uuid(),
  network       text not null check (network in ('devnet', 'mainnet')),
  mint          text not null,
  creator       text not null,
  tx_signature  text not null,
  token_program text not null,
  mint_authority_revoked   boolean not null,
  freeze_authority_revoked boolean not null,
  created_at    timestamptz not null default now(),
  unique (network, mint)
);
create index if not exists tokens_creator_idx on public.tokens (network, creator, created_at desc);

-- 3. Fee reconciliation: what was paid vs what the active config says --------------------------
create table if not exists public.fee_records (
  id              uuid primary key default gen_random_uuid(),
  network         text not null,
  tx_signature    text not null,
  payer           text not null,
  paid_lamports   bigint not null,
  expected_min_lamports bigint not null,
  expected_max_lamports bigint not null,
  fee_config_version integer not null references public.fee_config (version),
  status          text not null check (status in ('ok', 'underpaid', 'overpaid')),
  created_at      timestamptz not null default now(),
  unique (network, tx_signature)
);
create index if not exists fee_records_status_idx on public.fee_records (status, created_at desc);

-- 4. Append-only audit log --------------------------------------------------------------------
create table if not exists public.audit_logs (
  id         bigint generated always as identity primary key,
  actor      text,                 -- wallet address, or 'system'
  action     text not null,        -- e.g. token.recorded, fee.underpaid, fee_config.changed
  subject    text,                 -- mint, signature, config version...
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_action_idx on public.audit_logs (action, created_at desc);

-- No updates or deletes on the audit log, for anyone (service role included, via trigger)
create or replace function public.audit_logs_immutable() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$;
drop trigger if exists audit_logs_no_update on public.audit_logs;
create trigger audit_logs_no_update before update or delete on public.audit_logs
  for each row execute function public.audit_logs_immutable();

-- Every fee configuration change is itself audited
create or replace function public.fee_config_audit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs (actor, action, subject, details)
  values ('system', 'fee_config.' || lower(tg_op), new.version::text,
          jsonb_build_object('receiver', new.fee_receiver, 'revoke_fee_lamports', new.revoke_fee_lamports, 'active', new.is_active));
  return new;
end;
$$;
drop trigger if exists fee_config_audit_trg on public.fee_config;
create trigger fee_config_audit_trg after insert or update on public.fee_config
  for each row execute function public.fee_config_audit();

-- 5. Row level security -----------------------------------------------------------------------
alter table public.fee_config  enable row level security;
alter table public.tokens      enable row level security;
alter table public.fee_records enable row level security;
alter table public.audit_logs  enable row level security;

-- Public chain-derived data may be read by anyone. Everything else is service-role only.
drop policy if exists "fee config is public" on public.fee_config;
create policy "fee config is public" on public.fee_config for select to anon, authenticated using (is_active);

drop policy if exists "tokens are public" on public.tokens;
create policy "tokens are public" on public.tokens for select to anon, authenticated using (true);

-- fee_records and audit_logs: no policies for anon/authenticated, so they cannot read or write.
-- No insert/update/delete policies anywhere: only the service role (Netlify functions) writes.
