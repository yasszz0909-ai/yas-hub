# Yas-Hub — Satu Hub, Banyak Dunia

Platform **MultiApp & MiniApp** modern, ringan, dan terpusat berbasis **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, dan **Supabase (Auth SSR + PostgreSQL RLS)**.

## Fitur Utama

- **4 MiniApp Aktif (100% Lokal di Browser)**:
  - **File Converter** (`/apps/file-converter`) — konversi gambar, teks, dan data lokal tanpa unggah ke server.
  - **JSON Formatter** (`/apps/json-formatter`) — pretty print (2/4/tab), minify, validasi dengan baris/kolom error, sort keys, salin, dan unduh `.json`.
  - **Regex Tester** (`/apps/regex-tester`) — flag `g/i/m/s/u`, preset, sorotan kecocokan, capture groups, deteksi quantifier bersarang, serta isolasi **Web Worker dengan timeout perlindungan ReDoS**.
  - **QR Generator** (`/apps/qr-generator`) — mode URL, teks, dan Wi-Fi menggunakan paket MIT `qrcode`, ekspor PNG dan SVG.
  - **Cuaca** (`/apps/weather`) — **DEFERRED** (`planned` / `coming-soon`) menunggu keputusan lisensi data cuaca komersial.
- **Appearance Studio**: 5 gaya UI independen (`Modern`, `Glass`, `Minimal`, `Bento`, `Gradient`), 3 mode warna (`Light`, `Dark`, `System`), 5 aksen, 3 kepadatan, dan kontrol animasi. Mendukung migrasi otomatis preferensi lama (`aurora` → `gradient`, `solid` → `modern`).
- **Google OAuth Only**: Login dan registrasi eksklusif melalui Google OAuth (Supabase Auth SSR). Tidak ada email/password, OTP, forgot password, atau reset password.
- **Platform Features**: Favorit (`/favorit`), Pengumuman dengan tanda sudah dibaca, Instalasi & status aktif/nonaktif MiniApp, Izin eksplisit per kapabilitas (`PermissionGate`), Riwayat Versi & Changelog, serta Admin Center (`/admin`) lengkap (Overview + analitik real tanpa dummy, MiniApp Management, Announcements, Users, Audit Logs + ekspor CSV/JSON).

## Konfigurasi Environment

Salin `.env.example` ke `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Opsional (server-only, jangan gunakan prefix NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_DSN=
```

> Tanpa konfigurasi Supabase, katalog publik tetap berjalan dengan fallback statis yang aman.

## Migrasi Database (Manual)

Tinjau lalu jalankan secara manual di Supabase Dashboard → SQL Editor sesuai urutan di `docs/security/FINAL_SUPABASE_MIGRATION_GUIDE.md`:

1. `supabase/security-final.sql`
2. `supabase/favorites.sql`
3. `supabase/migrations/20261218_001_announcements.sql`
4. `supabase/migrations/20261218_002_user_miniapp_status.sql`
5. `supabase/migrations/20261218_003_user_permissions.sql`
6. `supabase/migrations/20261218_004_miniapp_versions.sql`
7. `supabase/migrations/20261218_005_audit_log_retention.sql`
8. `supabase/migrations/20261218_006_analytics_events.sql`

## Skrip Pengembangan & Validasi

```bash
npm run dev
npm run lint
npx tsc --noEmit
NODE_ENV=production npm run build
node --test tests/core.test.mjs
```

## Dokumentasi

- `YASHUB_PRODUCT_SPECIFICATION.md` — Spesifikasi produk & batas ruang lingkup
- `YASHUB_MINIAPP_DEVELOPMENT_GUIDE.md` — Panduan membuat MiniApp baru
- `YASHUB_OPEN_SOURCE_CATALOG.md` — Status lisensi & sumber kode terbuka
- `YASHUB_OPEN_SOURCE_POLICY.md` — Kebijakan lisensi open-source
- `docs/security/FINAL_SUPABASE_MIGRATION_GUIDE.md` — Urutan & verifikasi migrasi database
- `docs/security/ADMIN_BOOTSTRAP_GUIDE.md` — Panduan bootstrap Admin pertama
- `CONTRIBUTING.md` & `CHANGELOG.md`

## Lisensi

Lihat file `LICENSE`.
