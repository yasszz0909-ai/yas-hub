-- Security Hardening Migration for Phase 3.1
-- Jalankan SQL ini di Supabase Dashboard → SQL Editor SETELAH migrasi mini-apps-registry.sql
-- Versi: 1.0
-- Tanggal: 2026-12-17
-- Tujuan: Memperbaiki keamanan role authorization, menghapus dependency pada user_metadata

-- ============================================
-- PERBAIKAN FUNGSI: is_admin()
-- ============================================
-- Menggunakan hanya profiles.role dengan auth.uid()
-- Tidak mempercayai user_metadata yang dapat diedit pengguna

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

comment on function public.is_admin() is 'Mengecek apakah user saat ini adalah admin berdasarkan profiles.role. Menggunakan auth.uid() untuk mencegah privilege escalation.';

-- ============================================
-- PERBAIKAN RLS POLICIES UNTUK mini_apps
-- ============================================
-- Drop policy lama dan buat policy baru yang menggunakan is_admin() tanpa parameter

drop policy if exists "Admins have full access to mini_apps" on public.mini_apps;

create policy "Admins have full access to mini_apps"
  on public.mini_apps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================
-- PERBAIKAN RLS POLICIES UNTUK admin_audit_logs
-- ============================================

drop policy if exists "Admins can read audit logs" on public.admin_audit_logs;
drop policy if exists "Admins can insert audit logs" on public.admin_audit_logs;

create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert audit logs"
  on public.admin_audit_logs for insert
  to authenticated
  with check (public.is_admin());

-- ============================================
-- PROTEKSI TABEL profiles
-- ============================================
-- Pastikan user tidak bisa mengubah role sendiri atau orang lain
-- Jika tabel profiles sudah ada, tambahkan policy proteksi

-- Cek apakah tabel profiles ada, jika ya tambahkan policy
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'profiles') then
    -- Hapus policy yang mungkin memungkinkan update role
    drop policy if exists "Users can update own profile" on public.profiles;
    drop policy if exists "Users can insert own profile" on public.profiles;
    
    -- Policy: User hanya bisa membaca profil sendiri
    create policy "Users can view own profile"
      on public.profiles for select
      to authenticated
      using (auth.uid() = id);
    
    -- Policy: User bisa update profil TAPI tidak bisa ubah role
    -- Gunakan check constraint atau trigger untuk mencegah update role
    create policy "Users can update own profile (except role)"
      on public.profiles for update
      to authenticated
      using (auth.uid() = id)
      with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));
    
    -- Policy: User bisa insert profil baru dengan role default 'user'
    create policy "Users can insert own profile with default role"
      on public.profiles for insert
      to authenticated
      with check (auth.uid() = id and role = 'user');
  end if;
end $$;

-- ============================================
-- CONSTRAINT UNTUK MENCEGAH ROLE ESCALATION
-- ============================================
-- Tambahkan check constraint di tabel profiles jika kolom role ada
do $$
begin
  if exists (
    select 1 from information_schema.columns 
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'role'
  ) then
    -- Pastikan hanya nilai yang valid yang bisa dimasukkan
    alter table public.profiles
    drop constraint if exists profiles_role_check;
    
    alter table public.profiles
    add constraint profiles_role_check
    check (role in ('user', 'admin'));
  end if;
end $$;

-- ============================================
-- VERIFIKASI DAN TESTING
-- ============================================
-- Query untuk verifikasi setelah migration:
/*
-- 1. Cek fungsi is_admin
select public.is_admin();

-- 2. Cek policy mini_apps
select * from pg_policies where tablename = 'mini_apps';

-- 3. Cek policy admin_audit_logs
select * from pg_policies where tablename = 'admin_audit_logs';

-- 4. Cek policy profiles (jika ada)
select * from pg_policies where tablename = 'profiles';

-- 5. Test sebagai user biasa: harus hanya bisa baca mini_apps dengan availability_status='active'
-- 6. Test sebagai admin: harus bisa baca semua mini_apps
*/

-- ============================================
-- CATATAN PENTING:
-- ============================================
-- 1. Migration ini HARUS dijalankan SETELAH mini-apps-registry.sql
-- 2. Tabel profiles harus sudah ada dengan kolom role sebelum menjalankan migration ini
-- 3. Jika tabel profiles belum ada, buat terlebih dahulu:
/*
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "Users can update own profile (except role)"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

create policy "Users can insert own profile with default role"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');
*/
-- 4. Role Admin HARUS di-set manual melalui SQL Editor:
--    UPDATE public.profiles SET role = 'admin' WHERE id = 'uuid-admin-di-sini';
-- 5. JANGAN menggunakan user_metadata.role untuk memberikan akses admin