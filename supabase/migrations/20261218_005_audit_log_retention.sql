-- Migration 20261218_005: Audit Log 1-Year Retention Helper
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis dan TIDAK dijadwalkan otomatis.
-- Admin dapat memanggil fungsi ini secara manual atau melalui pg_cron setelah meninjau kebijakan retensi.

create or replace function public.prune_expired_audit_logs(p_retention interval default interval '1 year')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  -- Pastikan hanya admin atau service_role yang dapat menjalankan retensi
  if current_user <> 'postgres' and current_user <> 'service_role' and not public.is_admin() then
    raise exception 'Unauthorized: admin or service_role required';
  end if;

  if p_retention < interval '90 days' then
    raise exception 'Retention window must be at least 90 days';
  end if;

  delete from public.admin_audit_logs
  where created_at < timezone('utc'::text, now()) - p_retention;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.prune_expired_audit_logs(interval) from public, anon, authenticated;
grant execute on function public.prune_expired_audit_logs(interval) to authenticated;

comment on function public.prune_expired_audit_logs(interval) is
  'Deletes admin_audit_logs older than p_retention (default 1 year, minimum 90 days). Does not auto-schedule.';
