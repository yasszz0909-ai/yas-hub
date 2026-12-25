# Admin Bootstrap Guide — Yas-Hub MultiApp

**Project:** Yas-Hub MultiApp  
**Document:** `docs/security/ADMIN_BOOTSTRAP_GUIDE.md`  
**Version:** 3.0  
**Date:** 2026-12-17  
**Status:** Final — Siap Eksekusi di Supabase SQL Editor

---

## 1. Tujuan

Dokumen ini menjelaskan prosedur aman untuk mengaktifkan akun Admin pertama di platform Yas-Hub.

**Admin pertama yang direncanakan:** `yasszz0909@gmail.com`

**Desain Keamanan (Setelah Perbaikan KRITIS v3.3):**

- **`is_admin()`** — HANYA memeriksa `profiles.role` via `auth.uid()`. **TIDAK** menggunakan `current_user`.
- **Trigger `profiles_protect_role_column`** — Menggunakan `SECURITY INVOKER`. `current_user` = user database yang menjalankan query.
  - Database superuser (`postgres`, `supabase_admin`, `pg_admin`): **DIIZINKAN** untuk bootstrap.
  - Admin aplikasi (via `is_admin()` + `auth.uid()`): **DIIZINKAN**.
  - User biasa: **DITOLAK**.

**Bootstrap HARUS dijalankan sebagai database superuser** (via Supabase Dashboard → SQL Editor dengan akses Owner/Service Role).

---

## 2. Prasyarat

Sebelum menjalankan bootstrap, pastikan:

1. **Migration `security-final-phase-3.sql` (v3.3) sudah dijalankan**
   - Tabel `profiles`, `mini_apps`, `admin_audit_logs` terbuat
   - Trigger `trigger_profiles_protect_role` aktif (SECURITY INVOKER)
   - Fungsi `is_admin()` dan `profiles_protect_role_column()` terbuat dengan benar
   - RLS policies aktif di ketiga tabel

2. **Akun Google sudah terdaftar dan terverifikasi di Supabase Auth**
   - User `yasszz0909@gmail.com` sudah login melalui Google OAuth setidaknya sekali
   - Email terverifikasi (`email_confirmed_at` tidak null)
   - UUID user tersedia di `auth.users`

3. **Akses Supabase Dashboard → SQL Editor**
   - Memerlukan akses **Owner** atau **Service Role** (bukan anon/authenticated)
   - **Tidak** menggunakan client-side atau API key anon

---

## 3. Langkah-langkah Bootstrap

### Langkah 1: Temukan UUID Akun Admin

Jalankan query berikut di **Supabase Dashboard → SQL Editor** (sebagai Owner/Service Role):

```sql
-- Cari UUID user berdasarkan email Google
select id, email, email_confirmed_at, user_metadata, created_at
from auth.users
where email = 'yasszz0909@gmail.com';
```

**Validasi hasil:**
- Hanya **satu baris** yang dikembalikan
- `email_confirmed_at` tidak null (sudah terverifikasi)
- `user_metadata` tidak mengandung `role: admin` (akan diabaikan oleh sistem)
- Catat `id` (UUID) yang dikembalikan

> ⚠️ **Jika tidak ada hasil:** Akun belum login melalui Google OAuth. Minta user login dulu di aplikasi.
> ⚠️ **Jika lebih dari satu hasil:** Ada duplikasi akun. Hentikan dan investigasi.
> ⚠️ **Jika `email_confirmed_at` null:** Email belum terverifikasi. Jangan lanjutkan.

---

### Langkah 2: Pastikan Profil Ada di Tabel `profiles`

Jalankan query:

```sql
-- Cek apakah profil sudah ada
select id, role, full_name, created_at
from public.profiles
where id = 'UUID_DARI_LANGKAH_1';
```

**Jika profil SUDAH ada:**
- Catat role saat ini (harusnya `user`)
- Lanjut ke Langkah 3

**Jika profil BELUM ada:**
- Buat profil dengan role default `user`:
```sql
insert into public.profiles (id, role, full_name, created_at, updated_at)
values (
  'UUID_DARI_LANGKAH_1',
  'user',
  'Nama Lengkap dari Google',
  now(),
  now()
)
on conflict (id) do nothing;
```
- Verifikasi: `select * from public.profiles where id = 'UUID_DARI_LANGKAH_1';`

> **Catatan:** Karena query dijalankan sebagai database superuser (Owner/Service Role di SQL Editor), `current_user` = `postgres` atau `supabase_admin`. Trigger `SECURITY INVOKER` akan **mengizinkan** operasi ini.

---

### Langkah 3: Berikan Role Admin

**Hanya jalankan setelah validasi Langkah 1 dan 2 sukses.**

```sql
-- Berikan role admin
update public.profiles
set role = 'admin', updated_at = now()
where id = 'UUID_DARI_LANGKAH_1'
  and role = 'user';  -- Safety check: hanya upgrade dari user
```

**Verifikasi:**
```sql
select id, role, updated_at
from public.profiles
where id = 'UUID_DARI_LANGKAH_1';
```
Harus mengembalikan `role = 'admin'`.

> **Mengapa ini aman:** Trigger `profiles_protect_role_column` menggunakan `SECURITY INVOKER`. Di Supabase SQL Editor dengan akses Owner/Service Role, `current_user` = `postgres` atau `supabase_admin`. Trigger **mengizinkan** perubahan role ini.

---

### Langkah 4: Verifikasi Akses Admin

1. Login ke aplikasi Yas-Hub dengan akun `yasszz0909@gmail.com`
2. Akses `/admin` → Harus menampilkan Admin Overview
3. Akses `/admin/mini-apps` → Harus menampilkan CRUD UI
4. Akses `/admin/audit-logs` → Harus menampilkan log viewer
5. Coba akses `/api/admin/mini-apps` via browser → Harus return JSON (bukan 401)

---

## 4. Cara Mencabut Role Admin

Jika perlu mencabut akses admin (diperlukan akses database superuser):

```sql
-- Turunkan role kembali ke user
update public.profiles
set role = 'user', updated_at = now()
where id = 'UUID_ADMIN'
  and role = 'admin';
```

Verifikasi: `select id, role from public.profiles where id = 'UUID_ADMIN';` → harus `user`.

---

## 5. Cara Memastikan User Biasa Tidak Punya Akses Admin

### Test via Aplikasi (Manual Verification)

1. Buat akun Google baru (atau gunakan akun test)
2. Login ke aplikasi
3. Coba akses:
   - `/admin` → Harus redirect ke `/login?next=/admin`
   - `/api/admin/mini-apps` → Harus return 401 Unauthorized
   - `/api/admin/audit-logs` → Harus return 401 Unauthorized
4. Coba manipulasi `user_metadata` via browser DevTools:
   - Set `localStorage.setItem('supabase.auth.token', ...)` dengan role admin palsu
   - Refresh halaman `/admin` → Masih harus redirect ke login
   - **Alasan:** Server menggunakan `auth.uid()` dan `profiles.role`, bukan `user_metadata` atau `current_user`

### Test via SQL (Sebagai User Biasa)

```sql
-- Sebagai user biasa (non-admin)
-- Di Supabase SQL Editor, gunakan fungsi set_config untuk simulasi
-- Atau test via aplikasi dengan login user biasa

-- Coba akses mini_apps (harus hanya dapet active)
select * from public.mini_apps;
-- Harus hanya return rows dengan availability_status = 'active'

-- Coba akses admin_audit_logs (harus 0 rows / error)
select * from public.admin_audit_logs;
-- Harus return 0 rows (RLS deny)

-- Coba ubah role sendiri (harus gagal)
update public.profiles set role = 'admin' where id = auth.uid();
-- Harus error: "Tidak diizinkan mengubah kolom role. Hanya admin yang dapat mengubah role."
```

---

## 6. Keamanan yang Diterapkan

| Layer | Proteksi |
|-------|----------|
| **Fungsi `is_admin()`** | HANYA `auth.uid()` + `profiles.role`. **TIDAK** `current_user`. SECURITY DEFINER tapi aman. |
| **Trigger `profiles_protect_role_column`** | `SECURITY INVOKER`. `current_user` = pemanggil asli. Superuser DB diizinkan; admin aplikasi via `is_admin()` diizinkan; user biasa DITOLAK. |
| **RLS Policy `profiles`** | User hanya baca/update profil sendiri. Insert hanya `role='user'`. Admin full access via `is_admin()`. |
| **RLS Policy `mini_apps`** | Public read `active`. Admin full access via `is_admin()`. |
| **RLS Policy `admin_audit_logs`** | Admin only read/insert via `is_admin()`. |
| **API Layer** | Semua `/api/admin/*` memeriksa `checkAdminStatus()` via RPC `is_admin()`. |
| **Server Components** | `/admin/*` menggunakan `requireAdmin()` yang memanggil RPC. |
| **Client Navigation** | Link Admin hanya UI; otorisasi di server. |

---

## 7. Checklist Eksekusi

- [ ] Migration `security-final-phase-3.sql` (v3.3) dijalankan di Supabase SQL Editor (Owner/Service Role)
- [ ] Tabel `profiles` ada dengan kolom `role` dan constraint `check (role in ('user', 'admin'))`
- [ ] Trigger `trigger_profiles_protect_role` aktif di tabel `profiles` (SECURITY INVOKER)
- [ ] Fungsi `is_admin()` ada dan **HANYA** menggunakan `auth.uid()` (TIDAK `current_user`)
- [ ] Fungsi `profiles_protect_role_column()` ada dengan `SECURITY INVOKER`
- [ ] RLS policies aktif di `mini_apps`, `admin_audit_logs`, `profiles`
- [ ] Akun `yasszz0909@gmail.com` sudah login dan terverifikasi (`email_confirmed_at` not null)
- [ ] UUID akun dikonfirmasi unik dan terverifikasi
- [ ] Profil di tabel `profiles` sudah ada (role = 'user')
- [ ] Role admin di-update via SQL Editor sebagai Owner/Service Role
- [ ] Verifikasi akses `/admin`, `/admin/mini-apps`, `/admin/audit-logs`
- [ ] Verifikasi user biasa tidak bisa akses Admin

---

## 8. Catatan Penting

⚠️ **JANGAN:**
- Memberikan role via `user_metadata` (Supabase Auth → Users → Edit)
- Menggunakan `UPDATE auth.users SET user_metadata...` untuk role
- Menjalankan bootstrap tanpa validasi Langkah 1 dan 2
- Membagikan UUID atau query ini ke pihak tidak berwenang
- Menjalankan bootstrap sebagai user `authenticated` biasa (akan diblokir trigger)

✅ **HARUS:**
- Menggunakan `public.profiles.role` sebagai sumber otoritatif
- Memvalidasi email terverifikasi dan UUID unik
- Menjalankan SQL di Supabase Dashboard → SQL Editor dengan akses **Owner** atau **Service Role**
- Mencatat siapa dan kapan role diberikan (audit manual)

---

## 9. Referensi File Terkait

| File | Deskripsi |
|------|-----------|
| `supabase/archive/security-final.sql` | Migration final: tabel inti (`profiles`, `mini_apps`, `admin_audit_logs`), trigger `SECURITY INVOKER`, fungsi `is_admin()`, RLS, FORCE RLS |
| `src/lib/admin-auth.ts` | Server-side admin check via RPC `is_admin()` |
| `src/lib/supabase/admin.ts` | Server-only service role client (diperlukan khusus `/admin/users`; jangan gunakan prefix `NEXT_PUBLIC_`) |
| `src/app/admin/layout.tsx` | Server Component admin check |
| `src/app/api/admin/*/route.ts` | API routes dengan `checkAdminStatus()`, rate limiting, dan audit log |

---

## 10. Troubleshooting

| Masalah | Penyebab | Solusi |
|---------|----------|--------|
| `ERROR: Tidak diizinkan mengubah kolom role` | Menjalankan UPDATE sebagai user non-superuser | Jalankan di SQL Editor sebagai Owner/Service Role |
| `is_admin()` return false untuk admin | Profil belum terbuat atau role bukan 'admin' | Cek Langkah 2 & 3 |
| RLS deny untuk admin | `is_admin()` menggunakan `auth.uid()` tapi session tidak valid | Pastikan login ulang di aplikasi |
| UUID tidak ditemukan | Akun belum login via Google OAuth | Minta user login dulu |
| `/admin/users` menampilkan HTTP 503 | `SUPABASE_SERVICE_ROLE_KEY` belum disetel di server | Tambahkan `SUPABASE_SERVICE_ROLE_KEY` di environment server (bukan client) |

---

## 11. Arsitektur Otorisasi (Ringkasan)

```
┌─────────────────────────────────────────────────────────────┐
│                    APLIKASI USER                            │
├─────────────────────────────────────────────────────────────┤
│  is_admin() → auth.uid() → profiles.role = 'admin'         │
│  SECURITY DEFINER (owner=postgres) TAPI tidak pakai current_user │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    TRIGGER SECURITY INVOKER                 │
├─────────────────────────────────────────────────────────────┤
│  profiles_protect_role_column()                            │
│  current_user = pemanggil database asli                    │
│  - postgres/supabase_admin/pg_admin → IZINKAN (bootstrap)  │
│  - is_admin() + auth.uid() → IZINKAN (admin aplikasi)      │
│  - lainnya → TOLAK                                         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    BOOTSTRAP PATH                           │
├─────────────────────────────────────────────────────────────┤
│  Supabase SQL Editor (Owner/Service Role)                  │
│  current_user = postgres → trigger IZINKAN                 │
│  TIDAK bisa diakses oleh user aplikasi biasa               │
└─────────────────────────────────────────────────────────────┘
```

---

**Document Version:** 3.1  
**Last Updated:** 2026-12-18  
**Next Review:** Sebelum eksekusi bootstrap di production