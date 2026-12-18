-- Migration 20261218_006: Privacy-First MiniApp Analytics Events
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual.
-- Hanya mencatat event allowlisted tanpa PII, konten file, query regex, atau pesan chat.

create table if not exists public.mini_app_events (
  id uuid default gen_random_uuid() primary key,
  mini_app_id text not null check (char_length(trim(mini_app_id)) between 1 and 120),
  event_type text not null check (
    event_type in (
      'app_open',
      'app_install',
      'app_uninstall',
      'app_favorite',
      'app_unfavorite',
      'app_error'
    )
  ),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.mini_app_events enable row level security;
alter table public.mini_app_events force row level security;

revoke all on table public.mini_app_events from public, anon, authenticated;
grant insert on table public.mini_app_events to anon, authenticated;
grant select on table public.mini_app_events to authenticated;

-- Allow anonymous or authenticated clients to record allowlisted events without reading others
drop policy if exists "Insert allowlisted mini app events" on public.mini_app_events;
create policy "Insert allowlisted mini app events"
  on public.mini_app_events for insert
  to anon, authenticated
  with check (
    (auth.uid() is null and user_id is null)
    or (auth.uid() is not null and (user_id is null or user_id = auth.uid()))
  );

-- Only admins may read aggregate events
drop policy if exists "Admins read mini app events" on public.mini_app_events;
create policy "Admins read mini app events"
  on public.mini_app_events for select
  to authenticated
  using (public.is_admin());

create index if not exists idx_mini_app_events_created
  on public.mini_app_events (created_at desc);
create index if not exists idx_mini_app_events_app_type
  on public.mini_app_events (mini_app_id, event_type, created_at desc);
