-- Trigger functions must not be callable through the public REST API (/rest/v1/rpc/...).
-- Triggers still run them: trigger execution does not need the EXECUTE privilege.
revoke execute on function public.fee_config_audit() from public, anon, authenticated;
revoke execute on function public.audit_logs_immutable() from public, anon, authenticated;
