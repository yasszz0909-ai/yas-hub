-- Migration 20261218_009: Notifications Center & Announcement Extensions
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_008.

-- Safely extend existing public.announcements without recreating/dropping
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'announcements'
  ) then
    alter table public.announcements
      add column if not exists category text not null default 'system'
        check (category in ('system', 'maintenance', 'update', 'feature', 'important'));
    alter table public.announcements
      add column if not exists is_pinned boolean not null default false;
    alter table public.announcements
      add column if not exists archived_at timestamp with time zone;
  end if;
end $$;

create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null default 'system'
    check (type in ('system', 'mini_app', 'security', 'story', 'chat', 'announcement')),
  title text not null check (char_length(trim(title)) between 1 and 160),
  body text not null default '' check (char_length(body) <= 1000),
  action_url text check (action_url is null or action_url ~ '^/'),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  is_read boolean not null default false,
  read_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  system_enabled boolean not null default true,
  mini_app_enabled boolean not null default true,
  security_enabled boolean not null default true,
  story_enabled boolean not null default true,
  chat_enabled boolean not null default true,
  announcement_enabled boolean not null default true,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notifications enable row level security;
alter table public.notifications force row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_preferences force row level security;

revoke all on table public.notifications from public, anon, authenticated;
grant select, insert, update, delete on table public.notifications to authenticated;

revoke all on table public.notification_preferences from public, anon, authenticated;
grant select, insert, update on table public.notification_preferences to authenticated;

drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select
  to authenticated
  using (auth.uid() = user_id);

-- Only admins (or service role) can create notifications for other users
drop policy if exists "Admins or owner insert notifications" on public.notifications;
create policy "Admins or owner insert notifications"
  on public.notifications for insert
  to authenticated
  with check (public.is_admin() or auth.uid() = user_id);

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications"
  on public.notifications for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own notification preferences" on public.notification_preferences;
create policy "Users read own notification preferences"
  on public.notification_preferences for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own notification preferences" on public.notification_preferences;
create policy "Users insert own notification preferences"
  on public.notification_preferences for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own notification preferences" on public.notification_preferences;
create policy "Users update own notification preferences"
  on public.notification_preferences for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, is_read, created_at desc);
create index if not exists idx_notifications_user_type
  on public.notifications (user_id, type, created_at desc);
