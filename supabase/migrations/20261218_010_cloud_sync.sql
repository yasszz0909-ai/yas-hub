-- Migration 20261218_010: Cloud Sync States & Conflict-Safe Events
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_009.

create table if not exists public.sync_states (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  scope text not null check (char_length(trim(scope)) between 1 and 120),
  sync_policy text not null default 'cloud' check (sync_policy in ('local_only', 'cloud', 'manual')),
  version integer not null default 1 check (version >= 1),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  checksum text check (checksum is null or char_length(checksum) <= 128),
  last_synced_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, scope)
);

create table if not exists public.sync_events (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  scope text not null check (char_length(trim(scope)) between 1 and 120),
  event_type text not null check (event_type in ('push', 'pull', 'conflict', 'resolved', 'reset')),
  client_version integer,
  server_version integer,
  detail text check (detail is null or char_length(detail) <= 500),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.sync_states enable row level security;
alter table public.sync_states force row level security;
alter table public.sync_events enable row level security;
alter table public.sync_events force row level security;

revoke all on table public.sync_states from public, anon, authenticated;
grant select, insert, update, delete on table public.sync_states to authenticated;

revoke all on table public.sync_events from public, anon, authenticated;
grant select, insert on table public.sync_events to authenticated;

drop policy if exists "Users read own sync states" on public.sync_states;
create policy "Users read own sync states"
  on public.sync_states for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own sync states" on public.sync_states;
create policy "Users insert own sync states"
  on public.sync_states for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own sync states" on public.sync_states;
create policy "Users update own sync states"
  on public.sync_states for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own sync states" on public.sync_states;
create policy "Users delete own sync states"
  on public.sync_states for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own sync events" on public.sync_events;
create policy "Users read own sync events"
  on public.sync_events for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own sync events" on public.sync_events;
create policy "Users insert own sync events"
  on public.sync_events for insert
  to authenticated
  with check (auth.uid() = user_id);

create index if not exists idx_sync_states_user_scope
  on public.sync_states (user_id, scope);
create index if not exists idx_sync_events_user_created
  on public.sync_events (user_id, created_at desc);
