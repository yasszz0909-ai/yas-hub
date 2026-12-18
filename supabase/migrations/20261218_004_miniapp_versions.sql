-- Migration 20261218_004: MiniApp Version History & Changelog
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual.

create table if not exists public.mini_app_versions (
  id uuid default gen_random_uuid() primary key,
  mini_app_id text not null check (char_length(trim(mini_app_id)) between 1 and 120),
  version text not null check (version ~ '^\d+\.\d+\.\d+([-.][0-9A-Za-z.]+)?$'),
  release_date date not null default current_date,
  summary text not null check (char_length(trim(summary)) between 1 and 300),
  changes jsonb not null default '[]'::jsonb check (jsonb_typeof(changes) = 'array'),
  breaking boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (mini_app_id, version)
);

alter table public.mini_app_versions enable row level security;
alter table public.mini_app_versions force row level security;

revoke all on table public.mini_app_versions from public, anon, authenticated;
grant select on table public.mini_app_versions to anon, authenticated;
grant insert, update, delete on table public.mini_app_versions to authenticated;

drop policy if exists "Public read mini app versions" on public.mini_app_versions;
create policy "Public read mini app versions"
  on public.mini_app_versions for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins insert mini app versions" on public.mini_app_versions;
create policy "Admins insert mini app versions"
  on public.mini_app_versions for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update mini app versions" on public.mini_app_versions;
create policy "Admins update mini app versions"
  on public.mini_app_versions for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete mini app versions" on public.mini_app_versions;
create policy "Admins delete mini app versions"
  on public.mini_app_versions for delete
  to authenticated
  using (public.is_admin());

create index if not exists idx_mini_app_versions_app_date
  on public.mini_app_versions (mini_app_id, release_date desc, created_at desc);
