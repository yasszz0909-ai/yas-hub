-- Migration 20261218_007: User Preferences & Dashboard Layouts
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_006.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  appearance_version integer not null default 1,
  color_mode text not null default 'system' check (color_mode in ('light', 'dark', 'system')),
  ui_style text not null default 'glass' check (ui_style in ('modern', 'glass', 'minimal', 'bento', 'gradient')),
  accent_color text not null default 'teal' check (accent_color in ('teal', 'violet', 'blue', 'rose', 'green')),
  density text not null default 'comfortable' check (density in ('compact', 'comfortable', 'spacious')),
  animation text not null default 'on' check (animation in ('on', 'reduced', 'off')),
  border_radius text not null default 'rounded' check (border_radius in ('sharp', 'rounded', 'pill')),
  background_style text not null default 'default' check (background_style in ('default', 'subtle', 'plain')),
  version integer not null default 1 check (version >= 1),
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.dashboard_layouts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preset text not null default 'default' check (preset in ('default', 'compact', 'creator')),
  widgets jsonb not null default '{}'::jsonb check (jsonb_typeof(widgets) = 'object'),
  version integer not null default 1 check (version >= 1),
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_preferences enable row level security;
alter table public.user_preferences force row level security;
alter table public.dashboard_layouts enable row level security;
alter table public.dashboard_layouts force row level security;

revoke all on table public.user_preferences from public, anon, authenticated;
grant select, insert, update, delete on table public.user_preferences to authenticated;

revoke all on table public.dashboard_layouts from public, anon, authenticated;
grant select, insert, update, delete on table public.dashboard_layouts to authenticated;

drop policy if exists "Users read own preferences" on public.user_preferences;
create policy "Users read own preferences"
  on public.user_preferences for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own preferences" on public.user_preferences;
create policy "Users insert own preferences"
  on public.user_preferences for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own preferences" on public.user_preferences;
create policy "Users update own preferences"
  on public.user_preferences for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own preferences" on public.user_preferences;
create policy "Users delete own preferences"
  on public.user_preferences for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own dashboard layout" on public.dashboard_layouts;
create policy "Users read own dashboard layout"
  on public.dashboard_layouts for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own dashboard layout" on public.dashboard_layouts;
create policy "Users insert own dashboard layout"
  on public.dashboard_layouts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own dashboard layout" on public.dashboard_layouts;
create policy "Users update own dashboard layout"
  on public.dashboard_layouts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own dashboard layout" on public.dashboard_layouts;
create policy "Users delete own dashboard layout"
  on public.dashboard_layouts for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.bump_preferences_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  new.version := coalesce(old.version, 0) + 1;
  return new;
end;
$$;

drop trigger if exists trg_user_preferences_version on public.user_preferences;
create trigger trg_user_preferences_version
  before update on public.user_preferences
  for each row execute function public.bump_preferences_version();

drop trigger if exists trg_dashboard_layouts_version on public.dashboard_layouts;
create trigger trg_dashboard_layouts_version
  before update on public.dashboard_layouts
  for each row execute function public.bump_preferences_version();
