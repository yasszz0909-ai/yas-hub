# Panduan Setup Supabase untuk Yas-Hub

## 1. Buat Project di Supabase

1. Buka [Supabase Dashboard](https://supabase.com/dashboard)
2. Klik "New Project"
3. Pilih organization, masukkan nama project (misal: `yas-hub`)
4. Set database password (simpan aman, tidak perlu untuk aplikasi frontend)
5. Pilih region terdekat
6. Klik "Create Project"

## 2. Dapatkan API Keys

1. Di Supabase Dashboard, buka **Settings → API**
2. Salin nilai berikut:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Project API Key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/public key, **bukan** service role key)

## 3. Buat File `.env.local`

Di root proyek, buat file `.env.local` (jangan commit ke git):

```bash
cp .env.example .env.local
```

Isi `.env.local` dengan nilai sebenarnya:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**Penting:** Jangan masukkan kredensial palsu. Gunakan nilai asli dari Supabase Dashboard. Jangan bagikan file `.env.local` kepada siapa pun.

## 4. Konfigurasi Template Email Supabase (Wajib untuk OTP)

Untuk fitur verifikasi email OTP, Anda perlu mengubah template email di Supabase Dashboard:

1. Buka **Authentication → Email Templates**
2. Edit template **Confirm signup**:
   - Ganti isi email dengan kode OTP menggunakan `{{ .Token }}`
   - Contoh isi email:
     ```
     Kode verifikasi Anda: {{ .Token }}
     Kode ini akan kedaluwarsa dalam 60 menit.
     ```
   - Hapus atau ganti link konfirmasi (`{{ .ConfirmationURL }}`) dengan kode OTP (`{{ .Token }}`)
3. Edit template **Magic Link**:
   - Ganti isi email dengan kode OTP menggunakan `{{ .Token }}`
   - Contoh isi email:
     ```
     Kode masuk Anda: {{ .Token }}
     Kode ini akan kedaluwarsa dalam 60 menit.
     ```
   - Hapus atau ganti link magic link (`{{ .ConfirmationURL }}`) dengan kode OTP (`{{ .Token }}`)

**Penting:** Jangan mengubah template email sebelum halaman OTP di aplikasi selesai dibuat dan diuji. Template email harus menggunakan `{{ .Token }}` bukan `{{ .ConfirmationURL }}` agar kode OTP dapat dikirim melalui email.

## 5. Buat Tabel `favorites` dengan RLS

1. Di Supabase Dashboard, buka **SQL Editor**
2. Salin isi file `supabase/migrations/20261225_018_favorites_table.sql` dan tempelkan ke SQL Editor. Berkas `supabase/archive/favorites.sql` hanya arsip; jangan dijalankan terpisah.
3. Klik "Run" untuk menjalankan migrasi

SQL akan membuat:
- Tabel `public.favorites` dengan kolom `id`, `user_id`, `mini_app_id`, `created_at`
- Row Level Security (RLS) aktif
- 4 kebijakan: SELECT, INSERT, UPDATE, dan DELETE (hanya untuk baris milik sendiri berdasarkan `auth.uid() = user_id`)
- Index untuk query cepat

## 6. Jalankan Project

```bash
# Instal dependencies (jika belum)
npm install

# Jalankan development server
npm run dev

# Buka http://localhost:3000
```

## 7. Verifikasi Integrasi

1. Buka `http://localhost:3000/login` dan buat akun baru
2. Login dengan akun yang dibuat
3. Buka `http://localhost:3000/` (Dashboard)
4. Klik ikon hati pada kartu mini-app untuk menambahkan ke favorit
5. Buka `http://localhost:3000/favorit` untuk melihat daftar favorit
6. Coba logout dan coba akses `/akun` atau `/favorit` — seharusnya diarahkan ke `/login`

## 7. Variabel Environment yang Diperlukan

| Variabel | Sumber | Contoh |
|----------|--------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Settings → API → Project URL | `https://abcdefgh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Settings → API → Project API Key | `eyJhbGciOiJIUzI1NiIs...` |

**Tidak perlu service role key.** Anon key sudah cukup untuk operasi frontend dengan RLS yang benar.

## 8. Struktur File yang Terkait

```
src/lib/supabase/
├── client.ts          — Browser Supabase client
├── server.ts          — Server Supabase client
├── favorites.client.ts — Fungsi favorit sisi klien
├── favorites.server.ts — Fungsi favorit sisi server
src/app/
├── login/page.tsx     — Halaman login (Server Component)
├── login/LoginForm.tsx — Form login (Client Component)
├── signup/page.tsx    — Halaman daftar (Server Component)
├── signup/SignupForm.tsx — Form daftar (Client Component)
├── verifikasi-email/page.tsx — Halaman verifikasi OTP (Server Component)
├── verifikasi-email/OTPForm.tsx — Form OTP (Client Component)
├── akun/page.tsx      — Halaman akun (dilindungi)
├── favorit/page.tsx   — Halaman favorit (dilindungi)
src/middleware.ts      — Proteksi route dan session
src/app/providers.tsx   — ThemeProvider + AuthProvider
supabase/
├── migrations/        — Urutan migrasi (001–018)
└── archive/           — SQL lepas lama, hanya arsip
```

## 9. Keamanan

- Service role key **tidak pernah** digunakan di browser/client
- Semua query favorites difilter oleh `user_id` (auth.uid())
- `supabase/archive/favorites.sql` mendefinisikan empat policy owner-scoped; verifikasi policy dan grants yang aktif di Supabase Dashboard sebelum menganggap proteksi live sesuai.
- Audit live 2026-12-14 menemukan policy UPDATE tidak ada, role aplikasi tidak memiliki privilege DML efektif, dan role `anon`/`authenticated` memiliki privilege TRUNCATE/TRIGGER. Lihat [`docs/security/RLS_AUDIT.md`](docs/security/RLS_AUDIT.md); jangan menganggap SQL lokal mencerminkan database live.
- Middleware melindungi route `/akun` dan `/favorit`
- `.env.local` **tidak di-commit** (sudah di `.gitignore`)
- OTP code **tidak disimpan** di localStorage
