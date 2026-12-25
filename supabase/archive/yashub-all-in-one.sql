-- ============================================================================
-- YAS-HUB MULTIAPP — ALL-IN-ONE SUPABASE SQL SCHEMA
-- ============================================================================
-- File     : supabase/archive/yashub-all-in-one.sql (arsip)
-- Version  : 2.0 (Consolidated Full Platform Schema)
-- Usage    : Salin seluruh isi file ini -> buka Supabase Dashboard ->
--            SQL Editor -> New Query -> tempel -> klik RUN.
-- Sifat    : Idempotent (aman dijalankan pada project Supabase baru maupun
--            yang sudah memiliki sebagian tabel Yas-Hub sebelumnya).
--
-- Cakupan (26 tabel + fungsi + trigger + RLS + seed + reload schema cache):
--   1.  Extensions & Pre-flight Checks
--   2.  Core: profiles, mini_apps, admin_audit_logs + is_admin(),
--       profiles_protect_role_column(), handle_new_user(), mini_app_mutate()
--   3.  favorites
--   4.  announcements & announcement_reads (+ kolom category, is_pinned, archived_at)
--   5.  user_miniapp_status
--   6.  user_miniapp_permissions
--   7.  mini_app_versions
--   8.  prune_expired_audit_logs(interval)
--   9.  mini_app_events
--   10. user_preferences & dashboard_layouts
--   11. Developer System: developer_profiles, mini_app_submissions,
--       mini_app_submission_reviews + is_developer() + lifecycle guards
--   12. Notifications: notifications, notification_preferences
--   13. Cloud Sync: sync_states, sync_events
--   14. Stories: yas_stories + queue_expired_stories_cleanup()
--   15. Private 1:1 Chat: conversations, conversation_members, messages,
--       user_blocks, user_reports (TANPA bypass baca untuk Admin)
--   16. Monitoring: app_error_logs
--   17. Seed Data awal: file-converter, qr-generator, weather (deferred)
--   18. NOTIFY pgrst, 'reload schema' + contoh bootstrap Admin (dikomentari)
--
-- Catatan Keamanan Utama:
--   - Semua tabel memakai ENABLE + FORCE ROW LEVEL SECURITY.
--   - Akses default dicabut (REVOKE ALL) dan hanya diberi GRANT minimum.
--   - Hak Admin HANYA dibaca dari public.profiles.role via auth.uid().
--   - Percakapan pribadi (conversations, conversation_members, messages)
--     bersifat khusus anggota; Admin TIDAK memiliki akses baca.
--   - Pengajuan MiniApp mencegah self-approval & self-publish.
-- ============================================================================

-- ============================================================================
-- 0. EXTENSIONS
-- ============================================================================
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- ============================================================================
-- 0.1 PRE-FLIGHT COMPATIBILITY CHECK (hanya berjalan jika tabel sudah ada)
-- ============================================================================
do $$
declare
  v_profiles_exists boolean;
  v_mini_apps_exists boolean;
  v_audit_logs_exists boolean;
begin
  select exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'profiles' and c.relkind = 'r'
  ) into v_profiles_exists;

  if v_profiles_exists then
    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'profiles'
        and a.attname = 'id' and a.atttypid = 'uuid'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table public.profiles exists but column id is missing or not uuid.';
    end if;

    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'profiles'
        and a.attname = 'role' and a.atttypid = 'text'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table public.profiles exists but column role is missing or not text.';
    end if;
  end if;

  select exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'mini_apps' and c.relkind = 'r'
  ) into v_mini_apps_exists;

  if v_mini_apps_exists then
    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'mini_apps'
        and a.attname = 'id' and a.atttypid = 'text'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table public.mini_apps exists but column id is missing or not text.';
    end if;

    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'mini_apps'
        and a.attname = 'slug' and a.atttypid = 'text'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table public.mini_apps exists but column slug is missing or not text.';
    end if;
  end if;

  select exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'admin_audit_logs' and c.relkind = 'r'
  ) into v_audit_logs_exists;

  if v_audit_logs_exists then
    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'admin_audit_logs'
        and a.attname = 'admin_user_id' and a.atttypid = 'uuid'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table public.admin_audit_logs exists but column admin_user_id is missing or not uuid.';
    end if;
  end if;
end $$;

-- ============================================================================
-- 1. CORE TABLES (profiles, mini_apps, admin_audit_logs)
-- ============================================================================

-- 1.1 public.profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_profiles_role on public.profiles(role);

-- 1.2 public.mini_apps
create table if not exists public.mini_apps (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text not null,
  category text not null,
  implementation_status text not null check (implementation_status in ('implemented', 'planned')),
  availability_status text not null check (availability_status in ('active', 'hidden', 'maintenance', 'coming-soon', 'disabled', 'deprecated')),
  version text not null,
  icon text not null,
  auth_required boolean not null default false,
  entry_point text,
  tags text[] not null default '{}',
  permissions text[] not null default '{}',
  author text not null default 'Yas-Hub Team',
  sort_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_mini_apps_slug on public.mini_apps(slug);
create index if not exists idx_mini_apps_category on public.mini_apps(category);
create index if not exists idx_mini_apps_implementation_status on public.mini_apps(implementation_status);
create index if not exists idx_mini_apps_availability_status on public.mini_apps(availability_status);
create index if not exists idx_mini_apps_sort_order on public.mini_apps(sort_order);
create index if not exists idx_mini_apps_created_by on public.mini_apps(created_by);

-- 1.3 public.admin_audit_logs
create table if not exists public.admin_audit_logs (
  id uuid default gen_random_uuid() primary key,
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_admin_audit_logs_admin_user_id on public.admin_audit_logs(admin_user_id);
create index if not exists idx_admin_audit_logs_resource on public.admin_audit_logs(resource_type, resource_id);
create index if not exists idx_admin_audit_logs_created_at on public.admin_audit_logs(created_at desc);

-- ============================================================================
-- 2. CORE FUNCTIONS & TRIGGERS
-- ============================================================================

-- 2.1 public.is_admin()
-- Hanya memeriksa profiles.role berdasarkan auth.uid().
-- Tidak mempercayai user_metadata, parameter client, atau current_user.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

comment on function public.is_admin() is
  'Checks if current authenticated user is admin via public.profiles.role using auth.uid().';

-- 2.2 Timestamp triggers for core tables
create or replace function public.update_profiles_updated_at()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

create or replace function public.update_mini_apps_updated_at()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

-- 2.3 Role column protection trigger (SECURITY INVOKER)
create or replace function public.profiles_protect_role_column()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if old.role is not distinct from new.role then
    return new;
  end if;

  if current_user in ('postgres', 'service_role') then
    return new;
  end if;

  if auth.uid() is not null and public.is_admin() then
    return new;
  end if;

  raise exception 'Cannot modify role column. Only admins can change roles.';
end;
$$;

comment on function public.profiles_protect_role_column() is
  'Prevents non-admins from changing profiles.role. Allows postgres/service_role bootstrap and app admins.';

-- 2.4 Auto-create profile row on Google OAuth sign-up (always role='user')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name, avatar_url)
  values (
    new.id,
    'user',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profil untuk akun Google OAuth yang sudah ada sebelum SQL dijalankan
insert into public.profiles (id, role, full_name, avatar_url)
select
  u.id,
  'user',
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
  coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
from auth.users u
on conflict (id) do nothing;

-- 2.5 Atomic MiniApp mutation RPC with audit log
create or replace function public.mini_app_mutate(
  p_action text,
  p_id text,
  p_slug text,
  p_name text,
  p_description text,
  p_category text,
  p_implementation_status text,
  p_availability_status text,
  p_version text,
  p_icon text,
  p_auth_required boolean,
  p_entry_point text,
  p_tags text[],
  p_permissions text[],
  p_author text,
  p_sort_order integer
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_old_data jsonb;
  v_new_data jsonb;
  v_new_row public.mini_apps%rowtype;
begin
  if v_user_id is null then
    raise exception 'Unauthenticated';
  end if;

  if not public.is_admin() then
    raise exception 'Unauthorized: Admin access required';
  end if;

  if p_action not in ('CREATE', 'UPDATE', 'DEPRECATE') then
    raise exception 'Invalid action: %', p_action;
  end if;

  if p_action = 'CREATE' then
    if p_id is null or p_id = '' then raise exception 'ID is required'; end if;
    if p_slug is null or p_slug = '' then raise exception 'Slug is required'; end if;
    if p_name is null or p_name = '' then raise exception 'Name is required'; end if;
    if p_description is null or p_description = '' then raise exception 'Description is required'; end if;
    if p_category is null or p_category = '' then raise exception 'Category is required'; end if;
    if p_implementation_status is null or p_implementation_status not in ('implemented', 'planned') then raise exception 'Invalid implementation_status'; end if;
    if p_availability_status is null or p_availability_status not in ('active', 'hidden', 'maintenance', 'coming-soon', 'disabled', 'deprecated') then raise exception 'Invalid availability_status'; end if;
    if p_version is null or p_version !~ '^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?(\+[a-zA-Z0-9.-]+)?$' then raise exception 'Invalid version format'; end if;
    if p_icon is null or p_icon = '' then raise exception 'Icon is required'; end if;
    if p_implementation_status = 'implemented' and (p_entry_point is null or p_entry_point = '') then raise exception 'Entry point required for implemented MiniApps'; end if;
    if p_implementation_status = 'planned' and p_entry_point is not null and p_entry_point <> '' then raise exception 'Entry point must be empty for planned MiniApps'; end if;
  end if;

  if p_action = 'CREATE' or (p_action = 'UPDATE' and p_slug is not null) then
    if exists (select 1 from public.mini_apps where slug = p_slug and id <> p_id) then
      raise exception 'Slug already in use';
    end if;
  end if;

  if p_action = 'CREATE' and exists (select 1 from public.mini_apps where id = p_id) then
    raise exception 'ID already in use';
  end if;

  if p_entry_point is not null and p_entry_point <> '' then
    if exists (select 1 from public.mini_apps where entry_point = p_entry_point and id <> p_id) then
      raise exception 'Entry point already in use by another MiniApp';
    end if;
  end if;

  if p_action = 'CREATE' then
    v_old_data := null;
    insert into public.mini_apps (
      id, slug, name, description, category,
      implementation_status, availability_status, version, icon,
      auth_required, entry_point, tags, permissions, author,
      sort_order, created_by, updated_by
    ) values (
      p_id, p_slug, p_name, p_description, p_category,
      p_implementation_status, p_availability_status, p_version, p_icon,
      coalesce(p_auth_required, false), p_entry_point,
      coalesce(p_tags, '{}'::text[]), coalesce(p_permissions, '{}'::text[]),
      coalesce(p_author, 'Yas-Hub Team'), coalesce(p_sort_order, 0),
      v_user_id, v_user_id
    )
    returning * into v_new_row;
    v_new_data := to_jsonb(v_new_row);

  elsif p_action = 'UPDATE' then
    select to_jsonb(t) into v_old_data from public.mini_apps t where id = p_id;
    if v_old_data is null then
      raise exception 'MiniApp not found';
    end if;

    update public.mini_apps
    set
      slug = coalesce(p_slug, slug),
      name = coalesce(p_name, name),
      description = coalesce(p_description, description),
      category = coalesce(p_category, category),
      implementation_status = coalesce(p_implementation_status, implementation_status),
      availability_status = coalesce(p_availability_status, availability_status),
      version = coalesce(p_version, version),
      icon = coalesce(p_icon, icon),
      auth_required = coalesce(p_auth_required, auth_required),
      entry_point = case
        when coalesce(p_implementation_status, implementation_status) = 'planned' then null
        when p_entry_point = '' then null
        else coalesce(p_entry_point, entry_point)
      end,
      tags = coalesce(p_tags, tags),
      permissions = coalesce(p_permissions, permissions),
      author = coalesce(p_author, author),
      sort_order = coalesce(p_sort_order, sort_order),
      updated_by = v_user_id,
      updated_at = timezone('utc'::text, now())
    where id = p_id
    returning * into v_new_row;

    if v_new_row.implementation_status = 'implemented' and (v_new_row.entry_point is null or v_new_row.entry_point = '') then
      raise exception 'Entry point required for implemented MiniApps';
    end if;

    v_new_data := to_jsonb(v_new_row);

  elsif p_action = 'DEPRECATE' then
    select to_jsonb(t) into v_old_data from public.mini_apps t where id = p_id;
    if v_old_data is null then
      raise exception 'MiniApp not found';
    end if;

    update public.mini_apps
    set
      availability_status = 'deprecated',
      updated_by = v_user_id,
      updated_at = timezone('utc'::text, now())
    where id = p_id
    returning * into v_new_row;
    v_new_data := to_jsonb(v_new_row);
  end if;

  insert into public.admin_audit_logs (
    admin_user_id, action, resource_type, resource_id, before_data, after_data
  ) values (
    v_user_id, p_action, 'mini_app', p_id, v_old_data, v_new_data
  );

  return jsonb_build_object('success', true, 'data', v_new_data);
end;
$$;

-- Core table triggers
drop trigger if exists trigger_profiles_protect_role on public.profiles;
create trigger trigger_profiles_protect_role
  before update on public.profiles
  for each row execute function public.profiles_protect_role_column();

drop trigger if exists trigger_update_profiles_updated_at on public.profiles;
create trigger trigger_update_profiles_updated_at
  before update on public.profiles
  for each row execute function public.update_profiles_updated_at();

drop trigger if exists trigger_update_mini_apps_updated_at on public.mini_apps;
create trigger trigger_update_mini_apps_updated_at
  before update on public.mini_apps
  for each row execute function public.update_mini_apps_updated_at();

-- Core RLS & Privileges
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.mini_apps enable row level security;
alter table public.mini_apps force row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.admin_audit_logs force row level security;

revoke all on table public.profiles from public, anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;

revoke all on table public.mini_apps from public, anon, authenticated;
grant select on table public.mini_apps to anon;
grant select, insert, update, delete on table public.mini_apps to authenticated;

revoke all on table public.admin_audit_logs from public, anon, authenticated;
grant select, insert on table public.admin_audit_logs to authenticated;

-- profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile (except role)" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can insert own profile with default role" on public.profiles;
create policy "Users can insert own profile with default role"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');

drop policy if exists "Admins have full access to profiles" on public.profiles;
create policy "Admins have full access to profiles"
  on public.profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- mini_apps policies
drop policy if exists "Public can read active mini apps" on public.mini_apps;
create policy "Public can read active mini apps"
  on public.mini_apps for select
  to authenticated, anon
  using (availability_status = 'active');

drop policy if exists "Admins have full access to mini_apps" on public.mini_apps;
create policy "Admins have full access to mini_apps"
  on public.mini_apps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- admin_audit_logs policies (append-only for admins; pruning via RPC)
drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert audit logs" on public.admin_audit_logs;
create policy "Admins can insert audit logs"
  on public.admin_audit_logs for insert
  to authenticated
  with check (public.is_admin() and admin_user_id = auth.uid());

-- Function privileges (is_admin granted to anon & authenticated because public catalog/announcement RLS evaluates it)
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.profiles_protect_role_column() from public, anon, authenticated;
revoke all on function public.update_profiles_updated_at() from public, anon, authenticated;
revoke all on function public.update_mini_apps_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke all on function public.mini_app_mutate(text, text, text, text, text, text, text, text, text, text, boolean, text, text[], text[], text, integer) from public, anon, authenticated;
grant execute on function public.mini_app_mutate(text, text, text, text, text, text, text, text, text, text, boolean, text, text[], text[], text, integer) to authenticated;

-- ============================================================================
-- 3. FAVORITES
-- ============================================================================
create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mini_app_id text not null check (char_length(trim(mini_app_id)) > 0 and char_length(mini_app_id) <= 120),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, mini_app_id)
);

alter table public.favorites enable row level security;
alter table public.favorites force row level security;

revoke all on table public.favorites from public, anon, authenticated;
grant select, insert, delete on table public.favorites to authenticated;

drop policy if exists "Users can view own favorites" on public.favorites;
create policy "Users can view own favorites"
  on public.favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own favorites" on public.favorites;
create policy "Users can insert own favorites"
  on public.favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own favorites" on public.favorites;
create policy "Users can delete own favorites"
  on public.favorites for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_favorites_user_id on public.favorites(user_id);
create index if not exists idx_favorites_mini_app_id on public.favorites(mini_app_id);
create index if not exists idx_favorites_user_created on public.favorites(user_id, created_at desc);

-- ============================================================================
-- 4. ANNOUNCEMENTS & ANNOUNCEMENT READS (001 + kolom perluasan 009)
-- ============================================================================
create table if not exists public.announcements (
  id uuid default gen_random_uuid() primary key,
  title text not null check (char_length(trim(title)) between 1 and 160),
  content text not null check (char_length(trim(content)) between 1 and 4000),
  severity text not null default 'info' check (severity in ('info', 'warning', 'success', 'critical')),
  target_role text not null default 'all' check (target_role in ('all', 'authenticated', 'admin')),
  category text not null default 'system' check (category in ('system', 'maintenance', 'update', 'feature', 'important')),
  is_pinned boolean not null default false,
  archived_at timestamp with time zone,
  is_published boolean not null default false,
  starts_at timestamp with time zone,
  ends_at timestamp with time zone,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

-- Pastikan kolom tambahan ada jika tabel announcements dibuat dari versi lama
alter table public.announcements
  add column if not exists category text not null default 'system'
    check (category in ('system', 'maintenance', 'update', 'feature', 'important'));
alter table public.announcements
  add column if not exists is_pinned boolean not null default false;
alter table public.announcements
  add column if not exists archived_at timestamp with time zone;

create table if not exists public.announcement_reads (
  id uuid default gen_random_uuid() primary key,
  announcement_id uuid references public.announcements(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  read_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (announcement_id, user_id)
);

alter table public.announcements enable row level security;
alter table public.announcements force row level security;
alter table public.announcement_reads enable row level security;
alter table public.announcement_reads force row level security;

revoke all on table public.announcements from public, anon, authenticated;
grant select on table public.announcements to anon, authenticated;
grant insert, update, delete on table public.announcements to authenticated;

revoke all on table public.announcement_reads from public, anon, authenticated;
grant select, insert, delete on table public.announcement_reads to authenticated;

drop policy if exists "Read active announcements" on public.announcements;
create policy "Read active announcements"
  on public.announcements for select
  to anon, authenticated
  using (
    (
      is_published = true
      and (starts_at is null or starts_at <= timezone('utc'::text, now()))
      and (ends_at is null or ends_at >= timezone('utc'::text, now()))
      and (
        target_role = 'all'
        or (target_role = 'authenticated' and auth.uid() is not null)
        or (target_role = 'admin' and public.is_admin())
      )
    )
    or public.is_admin()
  );

drop policy if exists "Admins insert announcements" on public.announcements;
create policy "Admins insert announcements"
  on public.announcements for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update announcements" on public.announcements;
create policy "Admins update announcements"
  on public.announcements for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete announcements" on public.announcements;
create policy "Admins delete announcements"
  on public.announcements for delete
  to authenticated
  using (public.is_admin());

drop policy if exists "Users read own announcement receipts" on public.announcement_reads;
create policy "Users read own announcement receipts"
  on public.announcement_reads for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own announcement receipts" on public.announcement_reads;
create policy "Users insert own announcement receipts"
  on public.announcement_reads for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own announcement receipts" on public.announcement_reads;
create policy "Users delete own announcement receipts"
  on public.announcement_reads for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_announcements_published_window
  on public.announcements (is_published, starts_at, ends_at, created_at desc);
create index if not exists idx_announcement_reads_user
  on public.announcement_reads (user_id, announcement_id);

create or replace function public.set_announcements_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

revoke all on function public.set_announcements_updated_at() from public, anon, authenticated;

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row execute function public.set_announcements_updated_at();

-- ============================================================================
-- 5. USER MINIAPP INSTALL / ENABLE STATUS (002)
-- ============================================================================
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

revoke all on function public.set_user_miniapp_status_updated_at() from public, anon, authenticated;

drop trigger if exists trg_user_miniapp_status_updated_at on public.user_miniapp_status;
create trigger trg_user_miniapp_status_updated_at
  before update on public.user_miniapp_status
  for each row execute function public.set_user_miniapp_status_updated_at();

-- ============================================================================
-- 6. EXPLICIT USER MINIAPP PERMISSIONS (003)
-- ============================================================================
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

-- ============================================================================
-- 7. MINIAPP VERSION HISTORY & CHANGELOG (004)
-- ============================================================================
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

-- ============================================================================
-- 8. AUDIT LOG RETENTION HELPER (005)
-- ============================================================================
create or replace function public.prune_expired_audit_logs(p_retention interval default interval '1 year')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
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
  'Deletes admin_audit_logs older than p_retention (default 1 year, minimum 90 days).';

-- ============================================================================
-- 9. PRIVACY-FIRST MINIAPP ANALYTICS EVENTS (006)
-- ============================================================================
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

drop policy if exists "Insert allowlisted mini app events" on public.mini_app_events;
create policy "Insert allowlisted mini app events"
  on public.mini_app_events for insert
  to anon, authenticated
  with check (
    (auth.uid() is null and user_id is null)
    or (auth.uid() is not null and (user_id is null or user_id = auth.uid()))
  );

drop policy if exists "Admins read mini app events" on public.mini_app_events;
create policy "Admins read mini app events"
  on public.mini_app_events for select
  to authenticated
  using (public.is_admin());

create index if not exists idx_mini_app_events_created
  on public.mini_app_events (created_at desc);
create index if not exists idx_mini_app_events_app_type
  on public.mini_app_events (mini_app_id, event_type, created_at desc);

-- ============================================================================
-- 10. USER PREFERENCES & DASHBOARD LAYOUTS (007)
-- ============================================================================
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

revoke all on function public.bump_preferences_version() from public, anon, authenticated;

drop trigger if exists trg_user_preferences_version on public.user_preferences;
create trigger trg_user_preferences_version
  before update on public.user_preferences
  for each row execute function public.bump_preferences_version();

drop trigger if exists trg_dashboard_layouts_version on public.dashboard_layouts;
create trigger trg_dashboard_layouts_version
  before update on public.dashboard_layouts
  for each row execute function public.bump_preferences_version();

-- ============================================================================
-- 11. DEVELOPER SYSTEM & MINIAPP SUBMISSION WORKFLOW (008)
-- ============================================================================
create table if not exists public.developer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  handle text unique check (handle is null or handle ~ '^[a-z0-9][a-z0-9_-]{2,31}$'),
  bio text not null default '' check (char_length(bio) <= 500),
  website_url text check (website_url is null or website_url ~ '^https://'),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'suspended', 'rejected')),
  is_active boolean not null default false,
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.mini_app_submissions (
  id uuid default gen_random_uuid() primary key,
  developer_user_id uuid references auth.users(id) on delete cascade not null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  name text not null check (char_length(trim(name)) between 2 and 80),
  short_description text not null check (char_length(trim(short_description)) between 10 and 200),
  description text not null check (char_length(trim(description)) between 10 and 4000),
  category text not null check (char_length(trim(category)) between 2 and 40),
  version text not null default '1.0.0' check (version ~ '^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$'),
  icon_name text not null default 'Box' check (char_length(icon_name) between 1 and 40),
  entry_url text check (entry_url is null or entry_url ~ '^(/|https://)'),
  docs_url text check (docs_url is null or docs_url ~ '^https://'),
  requested_permissions jsonb not null default '[]'::jsonb check (jsonb_typeof(requested_permissions) = 'array'),
  release_notes text not null default '' check (char_length(release_notes) <= 2000),
  status text not null default 'draft' check (
    status in (
      'draft',
      'submitted',
      'under_review',
      'changes_requested',
      'approved',
      'rejected',
      'published'
    )
  ),
  reviewer_notes text check (reviewer_notes is null or char_length(reviewer_notes) <= 2000),
  submitted_at timestamp with time zone,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamp with time zone,
  published_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (slug, version)
);

create table if not exists public.mini_app_submission_reviews (
  id uuid default gen_random_uuid() primary key,
  submission_id uuid references public.mini_app_submissions(id) on delete cascade not null,
  reviewer_user_id uuid references auth.users(id) on delete set null,
  previous_status text not null,
  next_status text not null check (
    next_status in (
      'draft',
      'submitted',
      'under_review',
      'changes_requested',
      'approved',
      'rejected',
      'published'
    )
  ),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.developer_profiles dp
    where dp.user_id = auth.uid()
      and dp.verification_status = 'approved'
      and dp.is_active = true
  );
$$;

revoke all on function public.is_developer() from public, anon, authenticated;
grant execute on function public.is_developer() to authenticated;

create or replace function public.guard_developer_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending';
      new.is_active := false;
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    elsif tg_op = 'UPDATE' then
      if new.verification_status is distinct from old.verification_status
        or new.is_active is distinct from old.is_active
        or new.review_note is distinct from old.review_note
        or new.reviewed_by is distinct from old.reviewed_by
        or new.reviewed_at is distinct from old.reviewed_at
        or new.user_id is distinct from old.user_id then
        raise exception 'Hanya Admin yang dapat mengubah status verifikasi developer.';
      end if;
    end if;
  end if;
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

revoke all on function public.guard_developer_profile_update() from public, anon, authenticated;

drop trigger if exists trg_guard_developer_profile on public.developer_profiles;
create trigger trg_guard_developer_profile
  before insert or update on public.developer_profiles
  for each row execute function public.guard_developer_profile_update();

create or replace function public.guard_submission_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin_actor boolean := public.is_admin();
begin
  new.updated_at := timezone('utc'::text, now());

  if tg_op = 'INSERT' then
    if not admin_actor then
      new.developer_user_id := auth.uid();
      new.status := 'draft';
      new.reviewer_notes := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
      new.published_at := null;
      new.submitted_at := null;
    end if;
    return new;
  end if;

  if new.developer_user_id is distinct from old.developer_user_id then
    raise exception 'Kepemilikan pengajuan tidak dapat diubah.';
  end if;

  if new.status is distinct from old.status then
    -- Blokir self-approval / self-publish bahkan untuk Admin pemilik pengajuan
    if new.status in ('approved', 'rejected', 'published')
       and new.developer_user_id = auth.uid() then
      raise exception 'Developer tidak dapat menyetujui, menolak, atau memublikasikan pengajuannya sendiri.';
    end if;

    if not admin_actor then
      if not (
        old.status in ('draft', 'changes_requested')
        and new.status = 'submitted'
      ) then
        raise exception 'Transisi status % ke % tidak diizinkan untuk developer.', old.status, new.status;
      end if;
      new.submitted_at := timezone('utc'::text, now());
      new.reviewer_notes := old.reviewer_notes;
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
      new.published_at := old.published_at;
    else
      if old.status = 'draft' and new.status not in ('draft', 'submitted') then
        raise exception 'Transisi status dari draft tidak valid.';
      end if;
      if old.status = 'submitted' and new.status not in ('under_review', 'changes_requested', 'rejected') then
        raise exception 'Pengajuan harus ditinjau sebelum disetujui atau dipublikasikan.';
      end if;
      if old.status = 'under_review' and new.status not in ('changes_requested', 'approved', 'rejected') then
        raise exception 'Transisi status dari under_review tidak valid.';
      end if;
      if old.status = 'approved' and new.status not in ('published', 'changes_requested', 'rejected') then
        raise exception 'Transisi status dari approved tidak valid.';
      end if;
      if old.status = 'published' and new.status not in ('published', 'changes_requested') then
        raise exception 'Pengajuan yang sudah dipublikasikan tidak dapat diturunkan ke %.', new.status;
      end if;
      if new.status in ('approved', 'rejected', 'changes_requested') then
        new.reviewed_by := auth.uid();
        new.reviewed_at := timezone('utc'::text, now());
      end if;
      if new.status = 'published' then
        new.published_at := timezone('utc'::text, now());
      end if;
    end if;
  elsif not admin_actor and old.status not in ('draft', 'changes_requested') then
    raise exception 'Pengajuan dalam status % tidak dapat diedit.', old.status;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_submission_lifecycle() from public, anon, authenticated;

drop trigger if exists trg_guard_submission_lifecycle on public.mini_app_submissions;
create trigger trg_guard_submission_lifecycle
  before insert or update on public.mini_app_submissions
  for each row execute function public.guard_submission_lifecycle();

alter table public.developer_profiles enable row level security;
alter table public.developer_profiles force row level security;
alter table public.mini_app_submissions enable row level security;
alter table public.mini_app_submissions force row level security;
alter table public.mini_app_submission_reviews enable row level security;
alter table public.mini_app_submission_reviews force row level security;

revoke all on table public.developer_profiles from public, anon, authenticated;
grant select, insert, update on table public.developer_profiles to authenticated;

revoke all on table public.mini_app_submissions from public, anon, authenticated;
grant select, insert, update, delete on table public.mini_app_submissions to authenticated;

revoke all on table public.mini_app_submission_reviews from public, anon, authenticated;
grant select, insert on table public.mini_app_submission_reviews to authenticated;

drop policy if exists "Read own or admin developer profile" on public.developer_profiles;
create policy "Read own or admin developer profile"
  on public.developer_profiles for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users apply as developer" on public.developer_profiles;
create policy "Users apply as developer"
  on public.developer_profiles for insert
  to authenticated
  with check (auth.uid() = user_id and verification_status = 'pending' and is_active = false);

drop policy if exists "Owners or admins update developer profile" on public.developer_profiles;
create policy "Owners or admins update developer profile"
  on public.developer_profiles for update
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Read own or admin submissions" on public.mini_app_submissions;
create policy "Read own or admin submissions"
  on public.mini_app_submissions for select
  to authenticated
  using (auth.uid() = developer_user_id or public.is_admin());

drop policy if exists "Developers insert draft submissions" on public.mini_app_submissions;
create policy "Developers insert draft submissions"
  on public.mini_app_submissions for insert
  to authenticated
  with check (auth.uid() = developer_user_id and public.is_developer() and status = 'draft');

drop policy if exists "Owners or admins update submissions" on public.mini_app_submissions;
create policy "Owners or admins update submissions"
  on public.mini_app_submissions for update
  to authenticated
  using (auth.uid() = developer_user_id or public.is_admin())
  with check (auth.uid() = developer_user_id or public.is_admin());

drop policy if exists "Owners delete draft submissions" on public.mini_app_submissions;
create policy "Owners delete draft submissions"
  on public.mini_app_submissions for delete
  to authenticated
  using (auth.uid() = developer_user_id and status = 'draft');

drop policy if exists "Read reviews for own or admin submissions" on public.mini_app_submission_reviews;
create policy "Read reviews for own or admin submissions"
  on public.mini_app_submission_reviews for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.mini_app_submissions s
      where s.id = submission_id and s.developer_user_id = auth.uid()
    )
  );

drop policy if exists "Admins insert submission reviews" on public.mini_app_submission_reviews;
create policy "Admins insert submission reviews"
  on public.mini_app_submission_reviews for insert
  to authenticated
  with check (public.is_admin());

create index if not exists idx_developer_profiles_status
  on public.developer_profiles (verification_status, is_active);
create index if not exists idx_submissions_developer
  on public.mini_app_submissions (developer_user_id, updated_at desc);
create index if not exists idx_submissions_status
  on public.mini_app_submissions (status, updated_at desc);
create index if not exists idx_submission_reviews_sub
  on public.mini_app_submission_reviews (submission_id, created_at desc);

-- ============================================================================
-- 12. NOTIFICATIONS CENTER (009)
-- ============================================================================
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

-- ============================================================================
-- 13. CLOUD SYNC STATES & EVENTS (010)
-- ============================================================================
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

-- ============================================================================
-- 14. YAS-HUB STORIES (24h expiration + retryable cleanup) (011)
-- ============================================================================
create table if not exists public.yas_stories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  media_type text not null default 'text' check (media_type in ('text', 'image', 'video')),
  text_content text not null default '' check (char_length(text_content) <= 500),
  media_url text check (media_url is null or media_url ~ '^https://'),
  music_url text check (music_url is null or music_url ~ '^https://'),
  cloudinary_public_id text check (cloudinary_public_id is null or char_length(cloudinary_public_id) <= 255),
  reactions jsonb not null default '{}'::jsonb,
  media_size_bytes integer check (media_size_bytes is null or (media_size_bytes > 0 and media_size_bytes <= 10485760)),
  video_duration_sec integer check (video_duration_sec is null or (video_duration_sec > 0 and video_duration_sec <= 60)),
  expires_at timestamp with time zone default (timezone('utc'::text, now()) + interval '24 hours') not null,
  cleanup_status text not null default 'pending' check (cleanup_status in ('pending', 'queued', 'cleaned', 'failed')),
  cleanup_attempts integer not null default 0 check (cleanup_attempts >= 0),
  last_cleanup_error text check (last_cleanup_error is null or char_length(last_cleanup_error) <= 500),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (
    (media_type = 'text' and char_length(trim(text_content)) >= 1)
    or (media_type in ('image', 'video') and media_url is not null)
  ),
  check (media_type <> 'video' or (video_duration_sec is not null and video_duration_sec <= 60))
);

alter table public.yas_stories enable row level security;
alter table public.yas_stories force row level security;

revoke all on table public.yas_stories from public, anon, authenticated;
grant select, insert, delete on table public.yas_stories to authenticated;

drop policy if exists "Authenticated read active stories" on public.yas_stories;
create policy "Authenticated read active stories"
  on public.yas_stories for select
  to authenticated
  using (
    expires_at > timezone('utc'::text, now())
    or auth.uid() = user_id
  );

drop policy if exists "Users create own stories" on public.yas_stories;
create policy "Users create own stories"
  on public.yas_stories for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own stories" on public.yas_stories;
create policy "Users delete own stories"
  on public.yas_stories for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_yas_stories_expires
  on public.yas_stories (expires_at desc, created_at desc);
create index if not exists idx_yas_stories_cleanup
  on public.yas_stories (cleanup_status, expires_at)
  where cleanup_status in ('pending', 'queued', 'failed');

create or replace function public.queue_expired_stories_cleanup()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected integer;
begin
  if current_user <> 'postgres' and current_user <> 'service_role' and not public.is_admin() then
    raise exception 'Hanya Admin yang dapat menjadwalkan pembersihan story.';
  end if;

  update public.yas_stories
  set cleanup_status = 'queued'
  where expires_at <= timezone('utc'::text, now())
    and cleanup_status in ('pending', 'failed')
    and cleanup_attempts < 5;

  get diagnostics affected = row_count;
  return affected;
end;
$$;

revoke all on function public.queue_expired_stories_cleanup() from public, anon, authenticated;
grant execute on function public.queue_expired_stories_cleanup() to authenticated;

-- ============================================================================
-- 15. PRIVATE 1:1 CHAT (Membership-Only RLS — TANPA Admin Read Bypass) (012)
-- ============================================================================
create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  direct_pair_key text unique check (direct_pair_key is null or char_length(direct_pair_key) <= 100),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.conversation_members (
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_read_at timestamp with time zone,
  hidden_at timestamp with time zone,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  status text not null default 'sent' check (status in ('sent', 'read')),
  read_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.user_blocks (
  blocker_id uuid references auth.users(id) on delete cascade not null,
  blocked_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (blocker_id <> blocked_id),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.user_reports (
  id uuid default gen_random_uuid() primary key,
  reporter_id uuid references auth.users(id) on delete set null,
  reported_user_id uuid references auth.users(id) on delete cascade not null,
  reason text not null check (reason in ('spam', 'harassment', 'impersonation', 'abuse', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create or replace function public.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_conversation_member(uuid) from public, anon, authenticated;
grant execute on function public.is_conversation_member(uuid) to authenticated;

alter table public.conversations enable row level security;
alter table public.conversations force row level security;
alter table public.conversation_members enable row level security;
alter table public.conversation_members force row level security;
alter table public.messages enable row level security;
alter table public.messages force row level security;
alter table public.user_blocks enable row level security;
alter table public.user_blocks force row level security;
alter table public.user_reports enable row level security;
alter table public.user_reports force row level security;

revoke all on table public.conversations from public, anon, authenticated;
grant select, insert, update on table public.conversations to authenticated;

revoke all on table public.conversation_members from public, anon, authenticated;
grant select, insert, update on table public.conversation_members to authenticated;

revoke all on table public.messages from public, anon, authenticated;
grant select, insert, update on table public.messages to authenticated;

revoke all on table public.user_blocks from public, anon, authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;

revoke all on table public.user_reports from public, anon, authenticated;
grant select, insert, update on table public.user_reports to authenticated;

-- STRICT PRIVACY: TIDAK ADA policy baca is_admin() pada conversations, conversation_members, atau messages.
drop policy if exists "Members read own conversations" on public.conversations;
create policy "Members read own conversations"
  on public.conversations for select
  to authenticated
  using (public.is_conversation_member(id));

drop policy if exists "Authenticated create conversations" on public.conversations;
create policy "Authenticated create conversations"
  on public.conversations for insert
  to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "Members update conversation timestamp" on public.conversations;
create policy "Members update conversation timestamp"
  on public.conversations for update
  to authenticated
  using (public.is_conversation_member(id))
  with check (public.is_conversation_member(id));

drop policy if exists "Members read conversation membership" on public.conversation_members;
create policy "Members read conversation membership"
  on public.conversation_members for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

drop policy if exists "Creator adds initial members" on public.conversation_members;
create policy "Creator adds initial members"
  on public.conversation_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.created_by = auth.uid()
    )
  );

drop policy if exists "Users update own membership state" on public.conversation_members;
create policy "Users update own membership state"
  on public.conversation_members for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Members read private messages" on public.messages;
create policy "Members read private messages"
  on public.messages for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

drop policy if exists "Members send private messages when not blocked" on public.messages;
create policy "Members send private messages when not blocked"
  on public.messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and public.is_conversation_member(conversation_id)
    and not exists (
      select 1
      from public.conversation_members other
      join public.user_blocks ub
        on (ub.blocker_id = other.user_id and ub.blocked_id = auth.uid())
        or (ub.blocker_id = auth.uid() and ub.blocked_id = other.user_id)
      where other.conversation_id = messages.conversation_id
        and other.user_id <> auth.uid()
    )
  );

drop policy if exists "Recipients mark messages read" on public.messages;
create policy "Recipients mark messages read"
  on public.messages for update
  to authenticated
  using (
    public.is_conversation_member(conversation_id)
    and sender_id <> auth.uid()
  )
  with check (
    public.is_conversation_member(conversation_id)
    and sender_id <> auth.uid()
  );

drop policy if exists "Users manage own blocks" on public.user_blocks;
create policy "Users manage own blocks"
  on public.user_blocks for all
  to authenticated
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

drop policy if exists "Users insert reports" on public.user_reports;
create policy "Users insert reports"
  on public.user_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Reporter or admin read reports" on public.user_reports;
create policy "Reporter or admin read reports"
  on public.user_reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "Admins update report status" on public.user_reports;
create policy "Admins update report status"
  on public.user_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_conversation_members_user
  on public.conversation_members (user_id, hidden_at);
create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at desc);
create index if not exists idx_user_reports_status
  on public.user_reports (status, created_at desc);

-- ============================================================================
-- 16. MONITORING: APPLICATION ERROR LOGS (013)
-- ============================================================================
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

-- ============================================================================
-- 17. SEED DATA (idempotent — sesuai src/mini-apps/registry.ts saat ini)
-- ============================================================================
do $$
begin
  if exists (
    select 1 from public.mini_apps
    where slug in ('file-converter', 'qr-generator', 'weather')
      and id not in ('file-converter', 'qr-generator', 'weather')
  ) then
    raise exception 'Slug conflict detected on file-converter, qr-generator, or weather. Resolve manually.';
  end if;
end $$;

insert into public.mini_apps (
  id, slug, name, description, category,
  implementation_status, availability_status, version, icon,
  auth_required, entry_point, tags, permissions, author,
  sort_order, created_by, updated_by
) values
  (
    'file-converter',
    'file-converter',
    'File Converter',
    'Konversi file gambar, teks, dan data secara lokal di browser.',
    'Utilities',
    'implemented',
    'active',
    '1.0.0',
    '🔄',
    false,
    'file-converter',
    array['konversi', 'file', 'gambar', 'teks', 'data'],
    array['file:read', 'file:write'],
    'Yas-Hub Team',
    1,
    null,
    null
  ),
  (
    'qr-generator',
    'qr-generator',
    'QR Generator',
    'Buat kode QR untuk URL, teks, dan Wi-Fi dengan ekspor PNG atau SVG.',
    'Utilities',
    'implemented',
    'active',
    '1.0.0',
    '📱',
    false,
    'qr-generator',
    array['qr', 'qrcode', 'url', 'wifi', 'svg', 'png'],
    array['file:write'],
    'Yas-Hub Team',
    2,
    null,
    null
  ),
  (
    'weather',
    'weather',
    'Cuaca',
    'Informasi cuaca terkini (ditunda hingga ketentuan data sumber difinalisasi).',
    'Informasi',
    'planned',
    'coming-soon',
    '0.1.0',
    '🌤️',
    false,
    null,
    array['cuaca', 'informasi'],
    array[]::text[],
    'Yas-Hub Team',
    10,
    null,
    null
  )
on conflict (id) do nothing;

-- Seed riwayat versi awal MiniApp aktif
insert into public.mini_app_versions (
  mini_app_id, version, release_date, summary, changes, breaking, created_by
) values
  (
    'file-converter',
    '1.0.0',
    '2024-01-20',
    'Rilis stabil pertama konverter file lokal di browser.',
    '["Mendukung konversi PNG, JPG, WEBP, TXT, MD, CSV, dan JSON.", "Pemrosesan 100% lokal di browser tanpa unggah ke server."]'::jsonb,
    false,
    null
  ),
  (
    'qr-generator',
    '1.0.0',
    '2026-12-18',
    'Rilis perdana QR Generator lokal berbasis qrcode (MIT).',
    '["Mendukung mode URL, teks, dan konfigurasi Wi-Fi (WPA/WEP/nopass).", "Unduh PNG, unduh/salin SVG, pilihan ukuran dan error correction level L/M/Q/H."]'::jsonb,
    false,
    null
  )
on conflict (mini_app_id, version) do nothing;

-- ============================================================================
-- 18. RELOAD POSTGREST SCHEMA CACHE
-- ============================================================================
notify pgrst, 'reload schema';

-- ============================================================================
-- 19. OPSIONAL — BOOTSTRAP ADMIN (JALANKAN SETELAH LOGIN GOOGLE PERTAMA)
-- ============================================================================
-- Hapus komentar (--) di bawah ini setelah Anda login minimal satu kali
-- menggunakan Google OAuth di aplikasi Yas-Hub:
--
-- insert into public.profiles (id, role, full_name, avatar_url)
-- select
--   u.id,
--   'admin',
--   coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
--   coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
-- from auth.users u
-- where lower(u.email) = 'yasszz0909@gmail.com'
-- on conflict (id) do update set role = 'admin', updated_at = timezone('utc'::text, now());
--
-- ============================================================================
-- 20. OPSIONAL — QUERY VERIFIKASI CEPAT
-- ============================================================================
-- select tablename, rowsecurity
-- from pg_tables
-- where schemaname = 'public'
-- order by tablename;

-- Reaksi emoji pada story (low-burden: JSONB pada baris story)
create or replace function public.increment_story_reaction(p_story_id uuid, p_emoji text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_reactions jsonb;
begin
  if p_emoji is null or char_length(p_emoji) > 8 then
    raise exception 'Emoji tidak valid';
  end if;

  update public.yas_stories
  set reactions = coalesce(reactions, '{}'::jsonb) || jsonb_build_object(
        p_emoji,
        coalesce((reactions ->> p_emoji)::int, 0) + 1
      )
  where id = p_story_id
    and expires_at > timezone('utc'::text, now())
  returning reactions into new_reactions;

  if new_reactions is null then
    raise exception 'Story tidak ditemukan atau sudah kedaluwarsa';
  end if;

  return new_reactions;
end;
$$;

revoke all on function public.increment_story_reaction(uuid, text) from public;
grant execute on function public.increment_story_reaction(uuid, text) to authenticated;

-- Migration 20261219_014: Feedback, Bug Reports, Story Reports
-- STATIC MIGRATION FILE: tinjau lalu jalankan manual.

create table if not exists public.yas_feedback (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text check (name is null or char_length(name) <= 120),
  email text check (email is null or char_length(email) <= 255),
  message text not null check (char_length(message) >= 5 and char_length(message) <= 4000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.yas_bug_reports (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) >= 3 and char_length(title) <= 200),
  description text not null check (char_length(description) >= 10 and char_length(description) <= 4000),
  steps text check (steps is null or char_length(steps) <= 4000),
  url text check (url is null or url ~ '^https?://'),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.yas_story_reports (
  id uuid default gen_random_uuid() primary key,
  story_id uuid references public.yas_stories(id) on delete cascade not null,
  reporter_id uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) >= 3 and char_length(reason) <= 500),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.yas_feedback enable row level security;
alter table public.yas_feedback force row level security;
alter table public.yas_bug_reports enable row level security;
alter table public.yas_bug_reports force row level security;
alter table public.yas_story_reports enable row level security;
alter table public.yas_story_reports force row level security;

revoke all on table public.yas_feedback from public, anon, authenticated;
revoke all on table public.yas_bug_reports from public, anon, authenticated;
revoke all on table public.yas_story_reports from public, anon, authenticated;

grant insert on table public.yas_feedback to anon, authenticated;
grant insert on table public.yas_bug_reports to anon, authenticated;
grant insert on table public.yas_story_reports to authenticated;

drop policy if exists "Anyone can submit feedback" on public.yas_feedback;
create policy "Anyone can submit feedback"
  on public.yas_feedback for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Anyone can submit bug report" on public.yas_bug_reports;
create policy "Anyone can submit bug report"
  on public.yas_bug_reports for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated users can report stories" on public.yas_story_reports;
create policy "Authenticated users can report stories"
  on public.yas_story_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id or reporter_id is null);

drop policy if exists "Admins can read feedback" on public.yas_feedback;
create policy "Admins can read feedback"
  on public.yas_feedback for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can read bug reports" on public.yas_bug_reports;
create policy "Admins can read bug reports"
  on public.yas_bug_reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can read story reports" on public.yas_story_reports;
create policy "Admins can read story reports"
  on public.yas_story_reports for select
  to authenticated
  using (public.is_admin());
