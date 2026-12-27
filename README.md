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
16. `supabase/migrations/20261225_018_favorites_table.sql`
17. `supabase/migrations/20261226_019_drop_anime_hub.sql` (historische — JANGAN dijalankan ulang; menghapus tabel AnimeHub)
18. `supabase/migrations/20261227_020_anime_hub.sql` (tabel AnimeHub + RLS)
19. `supabase/migrations/20261228_021_anime_streaming_mapping_hardening.sql` (unique key mapping, status/match_score, indeks trigram)
20. `supabase/migrations/20261229_022_anime_hub_public_read.sql` (SELECT anon untuk katalog, mapping YouTube, mapping cadangan)
21. `supabase/migrations/20261230_023_anime_youtube_sync.sql` (kolom sinkron YouTube + tabel kandidat tinjauan admin)

> Jalankan migrasi **sebelum** deploy fitur yang bergantung padanya. Jangan edit migrasi yang sudah dijalankan di produksi; buat migrasi bernomor lanjut.

## AnimeHub (operasional)

- Katalog: seed hingga 5.000 judul lewat `/admin/anime` (tombol *Seed hingga 5.000 judul*) atau `POST /api/admin/anime/seed` (`action: "seed"`, provider `anilist`/`jikan`). Job idempoten (`upsert` per `mal_id`) dan melanjutkan dari nomor halaman.
- Resolver: `POST /api/admin/anime/seed` (`action: "resolve"`, kursor `mal_id`, batch 6 judul) mengisi `anime_streaming_source_mapping` (status `resolved`/`unavailable`/`ambiguous`).
- YouTube resmi: `POST /api/admin/anime/youtube-sync` (`channel: "muse_id" | "ani_one_id"`) memakai `playlistItems.list` unggahan kanal (hemat kuota, tanpa `search.list`). Butuh `YOUTUBE_API_KEY`.
- Kesehatan sumber: `/admin/anime` menampilkan uptime/latensi 24 jam & 7 hari dari `anime_source_check`; sumber merah otomatis dilewati failover.
- Cron harian: `vercel.json` memanggil `/api/cron/anime` (butuh `CRON_SECRET`) — refresh judul tayang, resolver batch kecil, bersihkan negative cache kedaluwarsa, dan kirim notifikasi episode baru.
- Pustaka awan: `/apps/anime-hub/pustaka` menyimpan status, progres, skor, dan favorit; riwayat/bookmark lokal dapat diimpor tanpa menimpa data awan.
- Rekomendasi: `/api/anime/recommendations` memakai genre dari judul yang selesai, difavoritkan, atau diberi skor; pengguna anonim mendapat judul populer.
- Ulasan: `/api/anime/reviews` mendukung satu ulasan per pengguna per judul, rating 1-10, spoiler, dan penyaring konten eksplisit.
- Notifikasi episode: cron memeriksa judul berstatus Sedang Ditonton, mencatat deduplikasi di `anime_episode_notification`, dan menghormati `notification_preferences.mini_app_enabled`.
- Telemetri: `/api/anime/events` mencatat interaksi produk tanpa teks pencarian mentah.
- Badge "Bisa Ditonton" hanya untuk judul dengan mapping terverifikasi (`status = resolved`). Rasio bisa-ditonton dilaporkan per sumber, bukan dijanjikan 100%.
- Migrasi 2.0: `supabase/migrations/20261231_024_anime_library_community.sql`.

Catatan:

- Berkas SQL lepas sudah dipindah ke `supabase/archive/` (`security-final.sql`, `yashub-all-in-one.sql`, `security-hardening-phase-3-1.sql`, dan seterusnya) dan berstatus **arsip**. Jangan dijalankan bersama migrasi berurutan karena isinya tumpang tindih.
- `schema_migrations` mencatat migrasi yang terpasang. Periksa dengan `select * from schema_migrations order by version;`.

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
