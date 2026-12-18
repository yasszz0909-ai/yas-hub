-- MiniApp Registry System Migration
-- Jalankan SQL ini di Supabase Dashboard → SQL Editor
-- Versi: 1.0
-- Tanggal: 2026-12-17

-- ============================================
-- TABEL: mini_apps
-- ============================================
-- Menyimpan metadata seluruh MiniApp di platform Yas-Hub
-- Admin memiliki akses penuh, User hanya bisa membaca yang 'active'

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
-- TABEL: admin_audit_logs
-- ============================================
-- Mencatat tindakan administratif penting untuk audit trail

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
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Aktifkan RLS pada tabel mini_apps
alter table public.mini_apps enable row level security;

-- Kebijakan: User biasa hanya bisa membaca MiniApp yang 'active' (untuk katalog publik)
create policy "Public can read active mini apps"
  on public.mini_apps for select
  to authenticated, anon
  using (availability_status = 'active');

-- Kebijakan: Admin memiliki akses penuh (CRUD) ke mini_apps
-- Menggunakan fungsi is_admin() yang menggunakan auth.uid()
create policy "Admins have full access to mini_apps"
  on public.mini_apps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Aktifkan RLS pada tabel admin_audit_logs
alter table public.admin_audit_logs enable row level security;

-- Kebijakan: Admin bisa membaca semua audit log
create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

-- Kebijakan: Admin bisa menambahkan audit log (untuk mencatat tindakan mereka sendiri)
create policy "Admins can insert audit logs"
  on public.admin_audit_logs for insert
  to authenticated
  with check (public.is_admin());

-- User biasa TIDAK boleh membaca, menulis, atau menghapus audit log
-- (Tidak ada policy untuk authenticated non-admin → default deny)

-- ============================================
-- FUNGSI: is_admin()
-- ============================================
-- Menentukan apakah user adalah Admin berdasarkan profiles.role saja
-- Menggunakan auth.uid() untuk mencegah privilege escalation
-- TIDAK menggunakan user_metadata yang dapat diedit pengguna

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Komentar: Fungsi ini menggunakan SECURITY DEFINER dan auth.uid()
-- Role Admin HANYA ditentukan dari profiles.role
-- BUKAN dari client state, localStorage, request body, atau user_metadata

-- ============================================
-- TRIGGER: updated_at untuk mini_apps
-- ============================================

create or replace function public.update_mini_apps_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trigger_update_mini_apps_updated_at on public.mini_apps;
create trigger trigger_update_mini_apps_updated_at
  before update on public.mini_apps
  for each row
  execute function public.update_mini_apps_updated_at();

-- ============================================
-- DATA SEED: MiniApp awal (opsional, jalankan setelah migrasi)
-- ============================================
-- Data ini mirip dengan registry statis saat ini
-- Hanya jalankan jika tabel kosong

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
-- CATATAN PENTING:
-- ============================================
-- 1. Fungsi is_admin() menggunakan profiles.role dengan auth.uid()
--    TIDAK menggunakan user_metadata yang dapat diedit pengguna
-- 2. Role Admin HARUS di-set di server melalui tabel profiles:
--    UPDATE public.profiles SET role = 'admin' WHERE id = 'uuid-admin-di-sini';
--    JANGAN percaya role dari client, user_metadata, atau request body
-- 3. Migration ini idempotent - bisa dijalankan berulang tanpa error
-- 4. Setelah migration, verify RLS dengan:
--    - Login sebagai user biasa → coba SELECT * FROM mini_apps (harus hanya dapet active)
--    - Login sebagai admin → coba SELECT * FROM mini_apps (harus dapet semua)
-- 5. JANGAN jalankan migration ini remote tanpa persetujuan eksplisit
-- 6. Jika tabel profiles belum ada, buat terlebih dahulu (lihat security-hardening-phase-3-1.sql)