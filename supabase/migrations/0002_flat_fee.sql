-- Flat pricing: one fee when at least one authority is revoked, nothing otherwise.
-- The column keeps its old name (revoke_fee_lamports) but from version 2 it holds the FLAT fee.
-- Keep FLAT_FEE_LAMPORTS in src/utils/token/feeCalculation.ts equal to this value.
update public.fee_config set is_active = false where is_active;

insert into public.fee_config (version, fee_receiver, revoke_fee_lamports, is_active, note)
values (2, 'nP7op2wbDbaGDoHmfFxv1ZiqRcuGL7fUSoiWzCuoWC3', 150000000, true, 'Flat 0.15 SOL when any authority is revoked; free when all are kept')
on conflict (version) do nothing;
