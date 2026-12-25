-- Yas-Hub MultiApp Security Final Migration
-- Filename: supabase/archive/security-final.sql (arsip)
-- Version: 1.1 (Corrected)
-- Date: 2026-12-18
-- Description: Complete database security implementation for MiniApp Registry and Admin Center

-- ========================================================================
-- EXECUTION ORDER DOCUMENTATION
-- ========================================================================
-- 1. Extension & Pre-flight Validation (validate existing schema)
-- 2. Tables (profiles, mini_apps, admin_audit_logs) - created first
-- 3. Functions (is_admin, update_mini_apps_updated_at, update_profiles_updated_at, profiles_protect_role_column)
-- 4. RLS Policies (profiles, mini_apps, admin_audit_logs)
-- 5. Triggers (profiles_protect_role_column, update_mini_apps_updated_at, update_profiles_updated_at)
-- 6. Seed Data (weather, file-converter)
-- 7. Privileges (GRANT/REVOKE for functions and tables)
-- ========================================================================

-- ========================================================================
-- 0. EXTENSION
-- ========================================================================
create extension if not exists "uuid-ossp";

-- ========================================================================
-- 0.1 PRE-FLIGHT SCHEMA VALIDATION
-- ========================================================================
-- Validates existing schema compatibility before migration.
-- Uses pg_catalog for accurate metadata (not information_schema where unreliable).
-- Fails with actionable error if existing schema is incompatible.
-- Does NOT modify or delete existing data.

do $$
declare
  v_profiles_exists boolean;
  v_mini_apps_exists boolean;
  v_audit_logs_exists boolean;
  v_constraint_def text;
begin
  -- ----------------------------------------------------------------------
  -- PROFILES TABLE VALIDATION
  -- ----------------------------------------------------------------------
  select exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'profiles' and c.relkind = 'r'
  ) into v_profiles_exists;

  if v_profiles_exists then
    -- Verify required columns with correct types
    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'profiles'
        and a.attname = 'id' and a.atttypid = 'uuid'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table profiles exists but column id is missing or not uuid. Migration aborted.';
    end if;

    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'profiles'
        and a.attname = 'role' and a.atttypid = 'text'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table profiles exists but column role is missing or not text. Migration aborted.';
    end if;

    -- Verify CHECK constraint on role (user/admin)
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'profiles'
        and c.contype = 'c'
        and pg_get_constraintdef(c.oid) like '%role%'
        and pg_get_constraintdef(c.oid) like '%user%'
        and pg_get_constraintdef(c.oid) like '%admin%'
    ) then
      raise exception 'Table profiles exists but CHECK constraint on role (user/admin) is missing or incorrect. Migration aborted.';
    end if;

    -- Verify PRIMARY KEY on id
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'profiles'
        and c.contype = 'p'
        and array_to_string(c.conkey, ',') = (select attnum::text from pg_attribute where attrelid = t.oid and attname = 'id')
    ) then
      raise exception 'Table profiles exists but PRIMARY KEY on id is missing. Migration aborted.';
    end if;

    -- Verify FOREIGN KEY to auth.users(id) ON DELETE CASCADE
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      join pg_class rt on rt.oid = c.confrelid
      join pg_namespace rn on rn.oid = rt.relnamespace
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
      where n.nspname = 'public' and t.relname = 'profiles'
        and c.contype = 'f'
        and rn.nspname = 'auth' and rt.relname = 'users'
        and c.confdeltype = 'c'  -- CASCADE
        and a.attname = 'id'
    ) then
      raise exception 'Table profiles exists but FK to auth.users(id) ON DELETE CASCADE is missing or incorrect. Migration aborted.';
    end if;
  end if;

  -- ----------------------------------------------------------------------
  -- MINI_APPS TABLE VALIDATION
  -- ----------------------------------------------------------------------
  select exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'mini_apps' and c.relkind = 'r'
  ) into v_mini_apps_exists;

  if v_mini_apps_exists then
    -- Verify required columns
    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'mini_apps'
        and a.attname = 'id' and a.atttypid = 'text'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table mini_apps exists but column id is missing or not text. Migration aborted.';
    end if;

    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'mini_apps'
        and a.attname = 'slug' and a.atttypid = 'text'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table mini_apps exists but column slug is missing or not text. Migration aborted.';
    end if;

    -- Verify UNIQUE constraint on slug
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'mini_apps'
        and c.contype = 'u'
        and exists (
          select 1 from pg_attribute a
          where a.attrelid = c.conrelid and a.attnum = any(c.conkey)
            and a.attname = 'slug'
        )
    ) then
      raise exception 'Table mini_apps exists but UNIQUE constraint on slug is missing. Migration aborted.';
    end if;

    -- Verify CHECK constraint on implementation_status (implemented/planned)
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'mini_apps'
        and c.contype = 'c'
        and pg_get_constraintdef(c.oid) like '%implementation_status%'
        and pg_get_constraintdef(c.oid) like '%implemented%'
        and pg_get_constraintdef(c.oid) like '%planned%'
    ) then
      raise exception 'Table mini_apps exists but CHECK constraint on implementation_status (implemented/planned) is missing or incorrect. Migration aborted.';
    end if;

    -- Verify CHECK constraint on availability_status
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'mini_apps'
        and c.contype = 'c'
        and pg_get_constraintdef(c.oid) like '%availability_status%'
        and pg_get_constraintdef(c.oid) like '%active%'
        and pg_get_constraintdef(c.oid) like '%hidden%'
        and pg_get_constraintdef(c.oid) like '%maintenance%'
    ) then
      raise exception 'Table mini_apps exists but CHECK constraint on availability_status is missing or incorrect. Migration aborted.';
    end if;

    -- Verify FOREIGN KEY created_by -> auth.users(id) ON DELETE SET NULL
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      join pg_class rt on rt.oid = c.confrelid
      join pg_namespace rn on rn.oid = rt.relnamespace
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
      where n.nspname = 'public' and t.relname = 'mini_apps'
        and c.contype = 'f'
        and rn.nspname = 'auth' and rt.relname = 'users'
        and c.confdeltype = 'n'  -- SET NULL
        and a.attname = 'created_by'
    ) then
      raise exception 'Table mini_apps exists but FK created_by to auth.users(id) ON DELETE SET NULL is missing or incorrect. Migration aborted.';
    end if;

    -- Verify FOREIGN KEY updated_by -> auth.users(id) ON DELETE SET NULL
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      join pg_class rt on rt.oid = c.confrelid
      join pg_namespace rn on rn.oid = rt.relnamespace
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
      where n.nspname = 'public' and t.relname = 'mini_apps'
        and c.contype = 'f'
        and rn.nspname = 'auth' and rt.relname = 'users'
        and c.confdeltype = 'n'  -- SET NULL
        and a.attname = 'updated_by'
    ) then
      raise exception 'Table mini_apps exists but FK updated_by to auth.users(id) ON DELETE SET NULL is missing or incorrect. Migration aborted.';
    end if;
  end if;

  -- ----------------------------------------------------------------------
  -- ADMIN_AUDIT_LOGS TABLE VALIDATION
  -- ----------------------------------------------------------------------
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
        and a.attname = 'id' and a.atttypid = 'uuid'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table admin_audit_logs exists but column id is missing or not uuid. Migration aborted.';
    end if;

    if not exists (
      select 1 from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'admin_audit_logs'
        and a.attname = 'admin_user_id' and a.atttypid = 'uuid'::regtype
        and not a.attisdropped
    ) then
      raise exception 'Table admin_audit_logs exists but column admin_user_id is missing or not uuid. Migration aborted.';
    end if;

    -- Verify FOREIGN KEY admin_user_id -> auth.users(id) ON DELETE SET NULL
    if not exists (
      select 1 from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      join pg_class rt on rt.oid = c.confrelid
      join pg_namespace rn on rn.oid = rt.relnamespace
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
      where n.nspname = 'public' and t.relname = 'admin_audit_logs'
        and c.contype = 'f'
        and rn.nspname = 'auth' and rt.relname = 'users'
        and c.confdeltype = 'n'  -- SET NULL
        and a.attname = 'admin_user_id'
    ) then
      raise exception 'Table admin_audit_logs exists but FK admin_user_id to auth.users(id) ON DELETE SET NULL is missing or incorrect. Migration aborted.';
    end if;
  end if;

  raise notice 'Pre-flight checks passed. All existing tables have compatible schemas.';
end $$;

-- ========================================================================
-- 1. TABLES (created first, before functions that reference them)
-- ========================================================================

-- ----------------------------------------------------------------------
-- 1.1 PROFILES TABLE
-- ----------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Index for role-based queries
create index if not exists idx_profiles_role on public.profiles(role);

-- ----------------------------------------------------------------------
-- 1.2 MINI_APPS TABLE
-- ----------------------------------------------------------------------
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
  created_by uuid references auth.users on delete set null,
  updated_by uuid references auth.users on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes for query performance
create index if not exists idx_mini_apps_slug on public.mini_apps(slug);
create index if not exists idx_mini_apps_category on public.mini_apps(category);
create index if not exists idx_mini_apps_implementation_status on public.mini_apps(implementation_status);
create index if not exists idx_mini_apps_availability_status on public.mini_apps(availability_status);
create index if not exists idx_mini_apps_sort_order on public.mini_apps(sort_order);
create index if not exists idx_mini_apps_created_by on public.mini_apps(created_by);

-- ----------------------------------------------------------------------
-- 1.3 ADMIN_AUDIT_LOGS TABLE
-- ========================================================================

create table if not exists public.admin_audit_logs (
  id uuid default gen_random_uuid() primary key,
  admin_user_id uuid references auth.users on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes for query performance
create index if not exists idx_admin_audit_logs_admin_user_id on public.admin_audit_logs(admin_user_id);
create index if not exists idx_admin_audit_logs_resource on public.admin_audit_logs(resource_type, resource_id);
create index if not exists idx_admin_audit_logs_created_at on public.admin_audit_logs(created_at desc);

-- ========================================================================
-- 2. FUNCTIONS (created after tables they reference)
-- ========================================================================

-- ----------------------------------------------------------------------
-- 2.1 is_admin() - Application Authorization
-- SECURITY DEFINER needed to read profiles behind RLS
-- Uses auth.uid() only - NO current_user, user_metadata, or parameters
-- ----------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = pg_catalog, public
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

comment on function public.is_admin() is 'Checks if current application user is admin via profiles.role using auth.uid(). SECURITY DEFINER with safe search_path. Does NOT use current_user, user_metadata, or parameters.';

-- ----------------------------------------------------------------------
-- 2.2 update_mini_apps_updated_at() - Timestamp Trigger
-- SECURITY DEFINER (simple timestamp update, could be INVOKER but DEFINER is fine)
-- ----------------------------------------------------------------------
create or replace function public.update_mini_apps_updated_at()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

comment on function public.update_mini_apps_updated_at() is 'Trigger function to update updated_at timestamp on mini_apps table.';

-- ----------------------------------------------------------------------
-- 2.3 update_profiles_updated_at() - Timestamp Trigger for profiles
-- SECURITY DEFINER
-- ----------------------------------------------------------------------
create or replace function public.update_profiles_updated_at()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

comment on function public.update_profiles_updated_at() is 'Trigger function to update updated_at timestamp on profiles table.';

-- ----------------------------------------------------------------------
-- 2.4 profiles_protect_role_column() - Role Protection Trigger
-- SECURITY INVOKER: current_user = actual database caller
-- Allows: postgres superuser (bootstrap), application admins via is_admin()
-- Blocks: normal users attempting role changes
-- ----------------------------------------------------------------------
create or replace function public.profiles_protect_role_column()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  -- Allow if role column not being changed
  if OLD.role is not distinct from NEW.role then
    return NEW;
  end if;

  -- Allow postgres superuser (bootstrap via SQL Editor as Owner/Service Role)
  if current_user = 'postgres' then
    return NEW;
  end if;

  -- Allow application admins (via is_admin() which uses auth.uid())
  if auth.uid() is not null and public.is_admin() then
    return NEW;
  end if;

  -- Deny normal users
  raise exception 'Cannot modify role column. Only admins can change roles.';
  return NEW; -- unreachable
end;
$$;

comment on function public.profiles_protect_role_column() is 'Prevents non-admins from modifying role column. SECURITY INVOKER: current_user = actual DB caller. Allows postgres superuser (bootstrap) and application admins via is_admin().';

-- ----------------------------------------------------------------------
-- 2.5 mini_app_mutate() - Atomic MiniApp Mutation with Audit Log
-- SECURITY DEFINER: performs both mutation and audit log in single transaction
-- ----------------------------------------------------------------------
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
  v_is_admin boolean;
  v_old_data jsonb;
  v_new_data jsonb;
  v_new_row public.mini_apps%ROWTYPE;
begin
  -- Verify user is authenticated
  if v_user_id is null then
    raise exception 'Unauthenticated';
  end if;

  -- Check admin authorization
  select public.is_admin() into v_is_admin;
  if not v_is_admin then
    raise exception 'Unauthorized: Admin access required';
  end if;

  -- Validate action
  if p_action not in ('CREATE', 'UPDATE', 'DEPRECATE') then
    raise exception 'Invalid action: %', p_action;
  end if;

  -- Validate required fields for CREATE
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
    if p_implementation_status = 'planned' and p_entry_point is not null and p_entry_point != '' then raise exception 'Entry point must be empty for planned MiniApps'; end if;
  end if;

  -- Check for duplicate slug (for CREATE or UPDATE changing slug)
  if p_action = 'CREATE' or (p_action = 'UPDATE' and p_slug is not null) then
    if exists (select 1 from public.mini_apps where slug = p_slug and id != p_id) then
      raise exception 'Slug already in use';
    end if;
  end if;

  -- Check for duplicate ID (CREATE only)
  if p_action = 'CREATE' and exists (select 1 from public.mini_apps where id = p_id) then
    raise exception 'ID already in use';
  end if;

  -- Check for duplicate entry_point
  if p_entry_point is not null and p_entry_point != '' then
    if exists (select 1 from public.mini_apps where entry_point = p_entry_point and id != p_id) then
      raise exception 'Entry point already in use by another MiniApp';
    end if;
  end if;

  -- Perform mutation and capture old/new data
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
      p_auth_required, p_entry_point, p_tags, p_permissions, p_author,
      p_sort_order, auth.uid(), auth.uid()
    )
    returning * into v_new_row;
    v_new_data := to_jsonb(v_new_row);
  elsif p_action = 'UPDATE' then
    -- Capture old data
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
      updated_by = auth.uid(),
      updated_at = timezone('utc'::text, now())
    where id = p_id
    returning * into v_new_row;

    if v_new_row.implementation_status = 'implemented' and (v_new_row.entry_point is null or v_new_row.entry_point = '') then
      raise exception 'Entry point required for implemented MiniApps';
    end if;

    v_new_data := to_jsonb(v_new_row);
  elsif p_action = 'DEPRECATE' then
    -- Capture old data
    select to_jsonb(t) into v_old_data from public.mini_apps t where id = p_id;
    if v_old_data is null then
      raise exception 'MiniApp not found';
    end if;

    update public.mini_apps
    set
      availability_status = 'deprecated',
      updated_by = auth.uid(),
      updated_at = timezone('utc'::text, now())
    where id = p_id
    returning * into v_new_row;
    v_new_data := to_jsonb(v_new_row);
  end if;

  -- Insert audit log (same transaction)
  insert into public.admin_audit_logs (
    admin_user_id, action, resource_type, resource_id, before_data, after_data
  ) values (
    v_user_id, p_action, 'mini_app', p_id, v_old_data, v_new_data
  );

  return jsonb_build_object(
    'success', true,
    'data', v_new_data
  );
end;
$$;

comment on function public.mini_app_mutate(text, text, text, text, text, text, text, text, text, text, boolean, text, text[], text[], text, integer) is 'Atomic MiniApp mutation with audit log. SECURITY DEFINER with safe search_path. Performs mutation and audit log in single transaction. Requires admin authorization via is_admin().';

-- ========================================================================
-- 3. RLS POLICIES
-- ========================================================================

-- ----------------------------------------------------------------------
-- 3.1 PROFILES TABLE RLS
-- ----------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

-- Users can view their own profile
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- Users can update their own profile (non-role columns)
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Users can insert their own profile with role='user' only
drop policy if exists "Users can insert own profile with default role" on public.profiles;
create policy "Users can insert own profile with default role"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');

-- Admins have full access to profiles
drop policy if exists "Admins have full access to profiles" on public.profiles;
create policy "Admins have full access to profiles"
  on public.profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------
-- 3.2 MINI_APPS TABLE RLS
-- ----------------------------------------------------------------------
alter table public.mini_apps enable row level security;
alter table public.mini_apps force row level security;

-- Public/anon can read only active MiniApps (for public catalog)
drop policy if exists "Public can read active mini apps" on public.mini_apps;
create policy "Public can read active mini apps"
  on public.mini_apps for select
  to authenticated, anon
  using (availability_status = 'active');

-- Admins have full access to mini_apps
drop policy if exists "Admins have full access to mini_apps" on public.mini_apps;
create policy "Admins have full access to mini_apps"
  on public.mini_apps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------
-- 3.3 ADMIN_AUDIT_LOGS TABLE RLS
-- ----------------------------------------------------------------------
alter table public.admin_audit_logs enable row level security;
alter table public.admin_audit_logs force row level security;

-- Admins can read all audit logs
drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

-- Admins can insert audit logs - admin_user_id must match authenticated user
drop policy if exists "Admins can insert audit logs" on public.admin_audit_logs;
create policy "Admins can insert audit logs"
  on public.admin_audit_logs for insert
  to authenticated
  with check (public.is_admin() and admin_user_id = auth.uid());

-- No policies for normal users -> default deny (no read, insert, update, delete)

-- ========================================================================
-- 4. TRIGGERS
-- ========================================================================

-- Profile role protection trigger
drop trigger if exists trigger_profiles_protect_role on public.profiles;
create trigger trigger_profiles_protect_role
  before update on public.profiles
  for each row
  execute function public.profiles_protect_role_column();

-- Updated_at timestamp trigger for profiles
drop trigger if exists trigger_update_profiles_updated_at on public.profiles;
create trigger trigger_update_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.update_profiles_updated_at();

-- Updated_at timestamp trigger for mini_apps
drop trigger if exists trigger_update_mini_apps_updated_at on public.mini_apps;
create trigger trigger_update_mini_apps_updated_at
  before update on public.mini_apps
  for each row
  execute function public.update_mini_apps_updated_at();

-- ========================================================================
-- 5. SEED DATA (safe, idempotent)
-- ========================================================================

-- Pre-check: fail if slug conflict exists with different ID (data inconsistency)
do $$
begin
  if exists (
    select 1 from public.mini_apps
    where slug in ('weather', 'file-converter')
      and id not in ('weather', 'file-converter')
  ) then
    raise exception 'Slug conflict: another MiniApp uses slug weather or file-converter with different ID. Migration aborted. Manual resolution required.';
  end if;
end $$;

-- Seed: initial MiniApps (only inserted if ID doesn't exist)
insert into public.mini_apps (
  id, slug, name, description, category,
  implementation_status, availability_status, version, icon,
  auth_required, entry_point, tags, permissions, author,
  sort_order, created_by, updated_by
) values
  (
    'weather', 'weather', 'Cuaca',
    'Informasi cuaca terkini untuk kota Anda.',
    'Informasi',
    'planned', 'coming-soon', '0.1.0', '🌤️',
    false, null, ARRAY['cuaca', 'informasi'], ARRAY[]::text[],
    'Yas-Hub Team', 10, null, null
  ),
  (
    'file-converter', 'file-converter', 'File Converter',
    'Konversi file gambar, teks, dan data secara lokal di browser.',
    'Utilities',
    'implemented', 'active', '1.0.0', '🔄',
    false, 'file-converter', ARRAY['konversi', 'file', 'gambar', 'teks', 'data'], ARRAY[]::text[],
    'Yas-Hub Team', 1, null, null
  )
on conflict (id) do nothing;

-- ========================================================================
-- 5. PRIVILEGES (explicit GRANT/REVOKE)
-- ========================================================================

-- ----------------------------------------------------------------------
-- 5.1 FUNCTION PRIVILEGES
-- ----------------------------------------------------------------------
revoke all on function public.is_admin() from public;
revoke all on function public.profiles_protect_role_column() from public;
revoke all on function public.update_mini_apps_updated_at() from public;
revoke all on function public.update_profiles_updated_at() from public;
revoke all on function public.mini_app_mutate(text, text, text, text, text, text, text, text, text, text, boolean, text, text[], text[], text, integer) from public;

-- is_admin() called via RPC by authenticated application users
grant execute on function public.is_admin() to authenticated;

-- mini_app_mutate() called via RPC by authenticated admin users
grant execute on function public.mini_app_mutate(text, text, text, text, text, text, text, text, text, text, boolean, text, text[], text[], text, integer) to authenticated;

-- Trigger functions don't need explicit grants (executed by trigger mechanism)

-- ----------------------------------------------------------------------
-- 5.2 TABLE PRIVILEGES (layered with RLS)
-- ----------------------------------------------------------------------
revoke all on table public.profiles from public;
revoke all on table public.mini_apps from public;
revoke all on table public.admin_audit_logs from public;

-- authenticated role: access controlled by RLS policies
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.mini_apps to authenticated;
grant select, insert, update, delete on table public.admin_audit_logs to authenticated;

-- anon role: only read active mini_apps (public catalog)
grant select on table public.mini_apps to anon;

-- ========================================================================
-- VERIFICATION NOTES
-- ========================================================================
-- 1. Execution Order: Extension -> Pre-flight -> Tables -> Functions -> RLS Policies -> Triggers -> Seed -> Privileges
-- 2. is_admin(): SECURITY DEFINER, search_path = pg_catalog, public. Uses ONLY auth.uid() -> profiles.role. NO current_user, NO user_metadata, NO parameters.
-- 3. profiles_protect_role_column(): SECURITY INVOKER. current_user = actual DB caller.
--    - postgres superuser (SQL Editor Owner/Service Role): ALLOWED (bootstrap)
--    - Application admins via is_admin() + auth.uid(): ALLOWED
--    - Normal users: DENIED
-- 4. Admin bootstrap: Run as Owner/Service Role in Supabase SQL Editor.
--    current_user = 'postgres' -> trigger allows role change.
--    Do NOT run bootstrap as regular authenticated user.
-- 5. Audit log INSERT policy: with check (public.is_admin() and admin_user_id = auth.uid())
--    Prevents admins from forging other admins' identity in audit log.
-- 6. Migration is idempotent - safe to run repeatedly.
-- 6. DO NOT run remotely without explicit approval.
-- 7. Admin bootstrap: see docs/security/FINAL_SUPABASE_MIGRATION_GUIDE.md