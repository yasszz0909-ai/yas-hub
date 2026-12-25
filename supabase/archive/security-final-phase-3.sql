-- Consolidated Security Final Migration for Phase 3 (Security Audit v3.5)
-- Jalankan SQL ini di Supabase Dashboard → SQL Editor
-- Versi: 3.5
-- Tanggal: 2026-12-18
-- Koreksi: Urutan migrasi (tabel sebelum fungsi), hardening SECURITY DEFINER,
-- audit log integrity (admin_user_id = auth.uid()), table privileges,
-- migration idempotency verification

-- ============================================
-- 0. EKSTENSI DAN PRE-FLIGHT CHECKS
-- ============================================

create extension if not exists "uuid-ossp";

-- Pre-flight check: verifikasi struktur tabel yang sudah ada
-- Jika tabel sudah ada, verifikasi struktur kompatibel; jika tidak, hentikan migration
do $$
declare
  v_profiles_exists boolean;
  v_mini_apps_exists boolean;
  v_audit_logs_exists boolean;
begin
  -- Cek profiles
  select exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'profiles'
  ) into v_profiles_exists;
  
  if v_profiles_exists then
    -- Verifikasi kolom wajib dan tipe data
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'id' and data_type = 'uuid'
    ) then
      raise exception 'Tabel profiles sudah ada tapi kolom id tidak sesuai (harus uuid). Migration dihentikan.';
    end if;
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'role' and data_type = 'text'
    ) then
      raise exception 'Tabel profiles sudah ada tapi kolom role tidak sesuai (harus text). Migration dihentikan.';
    end if;
    -- Verifikasi check constraint role
    if not exists (
      select 1 from information_schema.check_constraints cc
      join information_schema.constraint_column_usage ccu on cc.constraint_name = ccu.constraint_name
      where cc.constraint_schema = 'public' and ccu.table_name = 'profiles'
      and ccu.column_name = 'role'
      and cc.check_clause like '%user%' and cc.check_clause like '%admin%'
    ) then
      raise exception 'Tabel profiles sudah ada tapi check constraint role tidak sesuai. Migration dihentikan.';
    end if;
    -- Verifikasi primary key
    if not exists (
      select 1 from information_schema.table_constraints
      where constraint_schema = 'public' and table_name = 'profiles'
      and constraint_type = 'PRIMARY KEY' and constraint_name like '%profiles%'
    ) then
      raise exception 'Tabel profiles sudah ada tapi primary key tidak sesuai. Migration dihentikan.';
    end if;
    -- Verifikasi foreign key ke auth.users
    if not exists (
      select 1 from information_schema.referential_constraints rc
      join information_schema.constraint_column_usage ccu on rc.constraint_name = ccu.constraint_name
      where rc.constraint_schema = 'public' and ccu.table_name = 'profiles'
      and ccu.column_name = 'id' and rc.unique_constraint_schema = 'auth'
    ) then
      raise exception 'Tabel profiles sudah ada tapi foreign key ke auth.users tidak sesuai. Migration dihentikan.';
    end if;
  end if;
  
  -- Cek mini_apps
  select exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'mini_apps'
  ) into v_mini_apps_exists;
  
  if v_mini_apps_exists then
    -- Verifikasi kolom wajib
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'mini_apps'
      and column_name = 'id' and data_type = 'text'
    ) then
      raise exception 'Tabel mini_apps sudah ada tapi kolom id tidak sesuai (harus text). Migration dihentikan.';
    end if;
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'mini_apps'
      and column_name = 'slug' and data_type = 'text'
    ) then
      raise exception 'Tabel mini_apps sudah ada tapi kolom slug tidak sesuai (harus text). Migration dihentikan.';
    end if;
    -- Verifikasi unique constraint pada slug
    if not exists (
      select 1 from information_schema.table_constraints
      where constraint_schema = 'public' and table_name = 'mini_apps'
      and constraint_type = 'UNIQUE' and constraint_name like '%slug%'
    ) then
      raise exception 'Tabel mini_apps sudah ada tapi unique constraint slug tidak sesuai. Migration dihentikan.';
    end if;
    -- Verifikasi check constraints
    if not exists (
      select 1 from information_schema.check_constraints cc
      join information_schema.constraint_column_usage ccu on cc.constraint_name = ccu.constraint_name
      where cc.constraint_schema = 'public' and ccu.table_name = 'mini_apps'
      and ccu.column_name = 'implementation_status'
      and cc.check_clause like '%implemented%' and cc.check_clause like '%planned%'
    ) then
      raise exception 'Tabel mini_apps sudah ada tapi check constraint implementation_status tidak sesuai. Migration dihentikan.';
    end if;
    if not exists (
      select 1 from information_schema.check_constraints cc
      join information_schema.constraint_column_usage ccu on cc.constraint_name = ccu.constraint_name
      where cc.constraint_schema = 'public' and ccu.table_name = 'mini_apps'
      and ccu.column_name = 'availability_status'
      and cc.check_clause like '%active%' and cc.check_clause like '%hidden%' and cc.check_clause like '%maintenance%'
    ) then
      raise exception 'Tabel mini_apps sudah ada tapi check constraint availability_status tidak sesuai. Migration dihentikan.';
    end if;
    -- Verifikasi foreign keys
    if not exists (
      select 1 from information_schema.referential_constraints rc
      join information_schema.constraint_column_usage ccu on rc.constraint_name = ccu.constraint_name
      where rc.constraint_schema = 'public' and ccu.table_name = 'mini_apps'
      and ccu.column_name in ('created_by', 'updated_by') and rc.unique_constraint_schema = 'auth'
    ) then
      raise exception 'Tabel mini_apps sudah ada tapi foreign key created_by/updated_by tidak sesuai. Migration dihentikan.';
    end if;
  end if;
  
  -- Cek admin_audit_logs
  select exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'admin_audit_logs'
  ) into v_audit_logs_exists;
  
  if v_audit_logs_exists then
    -- Verifikasi kolom wajib
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admin_audit_logs'
      and column_name = 'id' and data_type = 'uuid'
    ) then
      raise exception 'Tabel admin_audit_logs sudah ada tapi kolom id tidak sesuai (harus uuid). Migration dihentikan.';
    end if;
    if not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'admin_audit_logs'
      and column_name = 'admin_user_id' and data_type = 'uuid'
    ) then
      raise exception 'Tabel admin_audit_logs sudah ada tapi kolom admin_user_id tidak sesuai (harus uuid). Migration dihentikan.';
    end if;
    -- Verifikasi foreign key
    if not exists (
      select 1 from information_schema.referential_constraints rc
      join information_schema.constraint_column_usage ccu on rc.constraint_name = ccu.constraint_name
      where rc.constraint_schema = 'public' and ccu.table_name = 'admin_audit_logs'
      and ccu.column_name = 'admin_user_id' and rc.unique_constraint_schema = 'auth'
    ) then
      raise exception 'Tabel admin_audit_logs sudah ada tapi foreign key admin_user_id tidak sesuai. Migration dihentikan.';
    end if;
  end if;
  
  raise notice 'Pre-flight checks passed. Semua tabel yang sudah ada memiliki struktur kompatibel.';
end $$;

-- ============================================
-- 1. TABEL PROFILES (dibuat sebelum fungsi yang mereferensikannya)
-- ============================================

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Index untuk performa
create index if not exists idx_profiles_role on public.profiles(role);

-- ============================================
-- 2. TABEL MINI_APPS
-- ============================================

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
  created_by uuid references auth.users,
  updated_by uuid references auth.users,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Index untuk performa query
create index if not exists idx_mini_apps_slug on public.mini_apps(slug);
create index if not exists idx_mini_apps_category on public.mini_apps(category);
create index if not exists idx_mini_apps_implementation_status on public.mini_apps(implementation_status);
create index if not exists idx_mini_apps_availability_status on public.mini_apps(availability_status);
create index if not exists idx_mini_apps_sort_order on public.mini_apps(sort_order);
create index if not exists idx_mini_apps_created_by on public.mini_apps(created_by);

-- ============================================
-- 3. TABEL ADMIN_AUDIT_LOGS
-- ============================================

create table if not exists public.admin_audit_logs (
  id uuid default gen_random_uuid() primary key,
  admin_user_id uuid not null references auth.users,
  action text not null,
  resource_type text not null,
  resource_id text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Index untuk performa query
create index if not exists idx_admin_audit_logs_admin_user_id on public.admin_audit_logs(admin_user_id);
create index if not exists idx_admin_audit_logs_resource on public.admin_audit_logs(resource_type, resource_id);
create index if not exists idx_admin_audit_logs_created_at on public.admin_audit_logs(created_at desc);

-- ============================================
-- 4. FUNGSI UTAMA (dibuat setelah tabel yang mereferensikan)
-- ============================================

-- Fungsi: is_admin() - HANYA untuk otorisasi aplikasi
-- Menggunakan SECURITY DEFINER tapi TIDAK menggunakan current_user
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

comment on function public.is_admin() is 'Mengecek apakah user aplikasi adalah admin berdasarkan profiles.role. Menggunakan auth.uid(). TIDAK menggunakan current_user.';

-- Fungsi: update_mini_apps_updated_at() - Trigger timestamp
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

comment on function public.update_mini_apps_updated_at() is 'Trigger function untuk update kolom updated_at pada tabel mini_apps.';

-- Fungsi: profiles_protect_role_column() - Proteksi kolom role
-- Menggunakan SECURITY INVOKER agar current_user = pemanggil database asli
create or replace function public.profiles_protect_role_column()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  -- Jika kolom role tidak diubah, izinkan
  if OLD.role is not distinct from NEW.role then
    return NEW;
  end if;

  -- Cek apakah pemanggil adalah database superuser 'postgres'
  -- Di SECURITY INVOKER, current_user = user database yang menjalankan query
  -- Hanya 'postgres' yang dijamin ada di semua PostgreSQL/Supabase
  if current_user = 'postgres' then
    return NEW;
  end if;

  -- Cek apakah user aplikasi adalah admin (via is_admin() yang menggunakan auth.uid())
  if auth.uid() is not null and public.is_admin() then
    return NEW;
  end if;

  -- User biasa mencoba mengubah role - tolak
  raise exception 'Tidak diizinkan mengubah kolom role. Hanya admin yang dapat mengubah role.';
  return NEW; -- unreachable
end;
$$;

comment on function public.profiles_protect_role_column() is 'Mencegah user non-admin mengubah kolom role. SECURITY INVOKER: postgres diizinkan untuk bootstrap; admin aplikasi via is_admin().';

-- ============================================
-- 5. AKTIFKAN RLS DAN BUAT POLICY
-- ============================================

-- --- TABEL PROFILES ---
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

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

-- --- TABEL MINI_APPS ---
alter table public.mini_apps enable row level security;
alter table public.mini_apps force row level security;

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

-- --- TABEL ADMIN_AUDIT_LOGS ---
alter table public.admin_audit_logs enable row level security;
alter table public.admin_audit_logs force row level security;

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

-- User biasa TIDAK boleh membaca, menulis, atau menghapus audit log
-- (Tidak ada policy untuk authenticated non-admin → default deny)

-- ============================================
-- 6. TRIGGER
-- ============================================

-- Trigger proteksi kolom role pada profiles
drop trigger if exists trigger_profiles_protect_role on public.profiles;
create trigger trigger_profiles_protect_role
  before update on public.profiles
  for each row
  execute function public.profiles_protect_role_column();

-- Trigger updated_at pada mini_apps
drop trigger if exists trigger_update_mini_apps_updated_at on public.mini_apps;
create trigger trigger_update_mini_apps_updated_at
  before update on public.mini_apps
  for each row
  execute function public.update_mini_apps_updated_at();

-- ============================================
-- 7. DATA SEED: MiniApp awal
-- ============================================

-- Pre-check: fail jika ada konflik slug dengan ID berbeda (data tidak konsisten)
do $$
begin
  if exists (
    select 1 from public.mini_apps
    where slug in ('weather', 'file-converter')
    and id not in ('weather', 'file-converter')
  ) then
    raise exception 'Konflik slug: ada MiniApp lain dengan slug weather atau file-converter. Migration dihentikan untuk mencegah duplikasi. Silakan resolusi manual.';
  end if;
end $$;

-- Seed: MiniApp awal (hanya insert jika ID belum ada)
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

-- ============================================
-- 8. GRANT & REVOKE KEAMANAN
-- ============================================

-- Batasi EXECUTE pada fungsi sensitif
revoke all on function public.is_admin() from public;
revoke all on function public.profiles_protect_role_column() from public;
revoke all on function public.update_mini_apps_updated_at() from public;

-- Berikan EXECUTE hanya yang diperlukan
-- is_admin() dipanggil via RPC dari aplikasi (authenticated users)
grant execute on function public.is_admin() to authenticated;

-- Table privileges: batasi akses langsung ke tabel
-- RLS mengontrol baris yang dapat diakses; ini adalah lapisan tambahan
revoke all on table public.profiles from public;
revoke all on table public.mini_apps from public;
revoke all on table public.admin_audit_logs from public;

-- authenticated role: dapat mengakses melalui RLS policies
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.mini_apps to authenticated;
grant select, insert, update, delete on table public.admin_audit_logs to authenticated;

-- anon role: hanya select pada mini_apps (untuk katalog publik)
grant select on table public.mini_apps to anon;

-- ============================================
-- 9. CATATAN PENTING & VERIFIKASI
-- ============================================
-- 1. Urutan eksekusi: Extension → Tabel → Fungsi → RLS Policy → Trigger → Seed → Grant
--    Fungsi dibuat SETELAH tabel yang mereferensikan (is_admin mereferensi profiles)
-- 2. Fungsi is_admin() HANYA menggunakan profiles.role dengan auth.uid()
--    TIDAK menggunakan current_user, user_metadata, atau parameter user_id
--    SECURITY DEFINER tapi current_user TIDAK digunakan untuk otorisasi aplikasi
-- 3. Trigger profiles_protect_role_column menggunakan SECURITY INVOKER
--    - current_user = pemanggil database asli
--    - postgres: diizinkan untuk bootstrap (SQL Editor Owner)
--    - Admin aplikasi (via is_admin() + auth.uid()): diizinkan
--    - User biasa: DITOLAK
-- 4. Audit log INSERT policy: with check (public.is_admin() and admin_user_id = auth.uid())
--    Mencegah admin memalsukan identitas admin lain dalam audit log
-- 5. Role Admin HARUS di-set di server melalui tabel profiles:
--    UPDATE public.profiles SET role = 'admin' WHERE id = 'uuid-admin-di-sini';
--    JANGAN percaya role dari client, user_metadata, atau request body
-- 6. Migration ini idempotent - bisa dijalankan berulang tanpa error
-- 7. Setelah migration, verify RLS dengan:
--    - Login sebagai user biasa → coba SELECT * FROM mini_apps (harus hanya dapet active)
--    - Login sebagai admin → coba SELECT * FROM mini_apps (harus dapet semua)
--    - Test role protection: UPDATE profiles SET role = 'admin' WHERE id = auth.uid() (harus gagal untuk user biasa)
--    - Test admin role change: UPDATE profiles SET role = 'admin' WHERE id = 'target-uuid' (harus berhasil untuk admin aplikasi)
--    - Test bootstrap: UPDATE profiles SET role = 'admin' WHERE id = 'uuid' sebagai postgres (harus berhasil)
-- 8. JANGAN jalankan migration ini remote tanpa persetujuan eksplisit
-- 9. Admin bootstrap: lihat docs/security/ADMIN_BOOTSTRAP_GUIDE.md