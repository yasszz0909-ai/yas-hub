-- Migration 20261218_013: Safe Application Error Logs for Admin Monitoring
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_012.

create table if not exists public.app_error_logs (
  id uuid default gen_random_uuid() primary key,
  severity text not null default 'error' check (severity in ('warn', 'error', 'critical')),
  source text not null check (char_length(trim(source)) between 1 and 80),
  message text not null check (char_length(trim(message)) between 1 and 500),
  route text check (route is null or char_length(route) <= 200),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.app_error_logs enable row level security;
alter table public.app_error_logs force row level security;

revoke all on table public.app_error_logs from public, anon, authenticated;
grant select, insert on table public.app_error_logs to authenticated;

drop policy if exists "Admins read error logs" on public.app_error_logs;
create policy "Admins read error logs"
  on public.app_error_logs for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Authenticated insert sanitized error logs" on public.app_error_logs;
create policy "Authenticated insert sanitized error logs"
  on public.app_error_logs for insert
  to authenticated
  with check (true);

create index if not exists idx_app_error_logs_created
  on public.app_error_logs (created_at desc);
create index if not exists idx_app_error_logs_severity
  on public.app_error_logs (severity, created_at desc);
