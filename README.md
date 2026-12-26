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
# Opsional: wajibkan Upstash di produksi (gagal cepat bila kosong)
RATE_LIMIT_REQUIRE_UPSTASH=1
# Opsional: rahasia untuk penjadwal cek kesehatan sumber AnimeHub
CRON_SECRET=
```

> Tanpa konfigurasi Supabase, katalog publik tetap berjalan dengan fallback statis yang aman.

## Migrasi Database (Manual)

Satu sumber kebenaran: berkas berurutan di `supabase/migrations/`. Jalankan secara manual di Supabase Dashboard → SQL Editor, dari nomor terkecil ke terbesar:

1. `supabase/migrations/20261218_001_announcements.sql`
2. `supabase/migrations/20261218_002_user_miniapp_status.sql`
3. `supabase/migrations/20261218_003_user_permissions.sql`
4. `supabase/migrations/20261218_004_miniapp_versions.sql`
5. `supabase/migrations/20261218_005_audit_log_retention.sql`
6. `supabase/migrations/20261218_006_analytics_events.sql`
7. `supabase/migrations/20261218_007_user_preferences_and_layouts.sql`
8. `supabase/migrations/20261218_008_developer_system.sql`
9. `supabase/migrations/20261218_009_notifications.sql`
10. `supabase/migrations/20261218_010_cloud_sync.sql`
11. `supabase/migrations/20261218_011_stories.sql`
12. `supabase/migrations/20261218_012_private_chat.sql`
13. `supabase/migrations/20261218_013_monitoring_errors.sql`
14. `supabase/migrations/20261219_014_feedback_bug_reports_story_reports.sql`
15. `supabase/migrations/20261221_015_stories_neon.sql`
16. `supabase/migrations/20261225_016_anime_hub_user_data.sql`
17. `supabase/migrations/20261225_017_anime_hub_library_source.sql`
18. `supabase/migrations/20261225_018_favorites_table.sql`

Catatan:

- Migrasi `016` dan `017` untuk AnimeHub. Urutan pemasangan: `017` dulu, baru deploy build baru, karena build baru menulis kolom `source_provider`, `status`, dan `episodes_watched`.
- Berkas SQL lepas sudah dipindah ke `supabase/archive/` (`security-final.sql`, `yashub-all-in-one.sql`, `security-hardening-phase-3-1.sql`, dan seterusnya) dan berstatus **arsip**. Jangan dijalankan bersama migrasi berurutan karena isinya tumpang tindih.
- Setelah semua migrasi, jalankan `supabase/archive/verify-anime-hub-user-data.sql` untuk memeriksa tabel dan aturan data pengguna.
- `schema_migrations` mencatat migrasi yang terpasang. Periksa dengan `select * from schema_migrations order by version;`.

## AnimeHub: Cek Sumber dan Uji Pemutaran

- Cek kesehatan sumber bisa dijalankan dari `/admin/kesehatan` (tombol "Cek sumber sekarang").
- Cek berjalan sendiri setiap 30 menit lewat GitHub Actions: `.github/workflows/anime-source-health.yml`. GitHub memanggil `GET /api/anime-hub/source-health/check` dengan header `Authorization: Bearer <CRON_SECRET>`. Isi dua secret repo (Settings → Secrets and variables → Actions): `SITE_URL` (mis. `https://situs-anda.com`) dan `CRON_SECRET` (sama dengan nilai di server).
- Vercel Cron tidak dipakai karena paket Hobby hanya mengizinkan jadwal sekali sehari.
- Penjadwal lain juga bisa memakai `GET /api/anime-hub/source-health/check` dengan header `Authorization: Bearer <CRON_SECRET>`.
- Hasil cek terakhir, termasuk host tujuan dan kegagalan, disimpan di tabel `anime_source_checks` dan ditampilkan di `/admin/kesehatan`.
- Cek ini hanya menguji host sumber, bukan pemutaran video. Pemutaran nyata diuji manual dengan daftar di `docs/UJI_PEMUTARAN_20_JUDUL.md`.
- Status `blocked` berarti host hidup tetapi embed menolak (401/403/451); pemutar tidak ditampilkan dari sumber itu sampai status berubah.
- Koreksi judul manual sudah dihapus. Pencocokan judul sepenuhnya otomatis dan memakai bentuk baku musim (`S2` = `Season 2` = `2nd Season`).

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
