-- Migration 20261218_003: Explicit User MiniApp Permissions
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual.

create table if not exists public.user_miniapp_permissions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mini_app_id text not null check (char_length(trim(mini_app_id)) between 1 and 120),
  permission_id text not null check (
    permission_id in (
      'storage:local',
      'storage:cloud',
      'file:read',
      'file:write',
      'notifications',
      'camera'
    )
  ),
  granted boolean not null default false,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, mini_app_id, permission_id)
);

alter table public.user_miniapp_permissions enable row level security;
alter table public.user_miniapp_permissions force row level security;

revoke all on table public.user_miniapp_permissions from public, anon, authenticated;
grant select, insert, update, delete on table public.user_miniapp_permissions to authenticated;

drop policy if exists "Users read own miniapp permissions" on public.user_miniapp_permissions;
create policy "Users read own miniapp permissions"
  on public.user_miniapp_permissions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own miniapp permissions" on public.user_miniapp_permissions;
create policy "Users insert own miniapp permissions"
  on public.user_miniapp_permissions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own miniapp permissions" on public.user_miniapp_permissions;
create policy "Users update own miniapp permissions"
  on public.user_miniapp_permissions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own miniapp permissions" on public.user_miniapp_permissions;
create policy "Users delete own miniapp permissions"
  on public.user_miniapp_permissions for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_user_miniapp_permissions_user_app
  on public.user_miniapp_permissions (user_id, mini_app_id);
