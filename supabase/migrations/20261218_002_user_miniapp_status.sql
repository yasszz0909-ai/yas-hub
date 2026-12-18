-- Migration 20261218_002: User MiniApp Install / Enable Status
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual.

create table if not exists public.user_miniapp_status (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mini_app_id text not null check (char_length(trim(mini_app_id)) between 1 and 120),
  installed boolean not null default true,
  enabled boolean not null default true,
  installed_version text check (installed_version is null or char_length(installed_version) <= 40),
  last_used_at timestamp with time zone,
  installed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, mini_app_id)
);

alter table public.user_miniapp_status enable row level security;
alter table public.user_miniapp_status force row level security;

revoke all on table public.user_miniapp_status from public, anon, authenticated;
grant select, insert, update, delete on table public.user_miniapp_status to authenticated;

drop policy if exists "Users read own miniapp status" on public.user_miniapp_status;
create policy "Users read own miniapp status"
  on public.user_miniapp_status for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own miniapp status" on public.user_miniapp_status;
create policy "Users insert own miniapp status"
  on public.user_miniapp_status for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own miniapp status" on public.user_miniapp_status;
create policy "Users update own miniapp status"
  on public.user_miniapp_status for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own miniapp status" on public.user_miniapp_status;
create policy "Users delete own miniapp status"
  on public.user_miniapp_status for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_user_miniapp_status_user
  on public.user_miniapp_status (user_id, last_used_at desc nulls last);
create index if not exists idx_user_miniapp_status_app
  on public.user_miniapp_status (mini_app_id);

create or replace function public.set_user_miniapp_status_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_user_miniapp_status_updated_at on public.user_miniapp_status;
create trigger trg_user_miniapp_status_updated_at
  before update on public.user_miniapp_status
  for each row execute function public.set_user_miniapp_status_updated_at();
