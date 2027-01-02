# Pindah hosting: Vercel → Netlify (gratis)

Alasan: project Vercel `yas-hub` di-pause 2 Jan 2027 karena Hobby fair-use
**Fast Origin Transfer**; pause berakhir 1 Feb 2027.

Konfigurasi sudah disiapkan di repo: `netlify.toml` (plugin
`@netlify/plugin-nextjs`, Node 22, `NEXT_PUBLIC_SITE_URL` produksi).

## Langkah sekali jalan

1. **Buat situs Netlify** dari repo `yasszz0909-ai/yas-hub`, branch `master`.
   Build command & publish directory sudah dibaca dari `netlify.toml`.
2. **Isi Environment variables** (Site configuration → Environment variables →
   *Add a variable* → *Import from a .env file*; tempel daftar di bawah dengan
   nilainya dari dashboard Vercel lama: Project → Settings → Environment
   Variables).

### Wajib (situs rusak tanpa ini)

| Variabel | Catatan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | build + runtime |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | build + runtime |
| `SUPABASE_SERVICE_ROLE_KEY` | **server-only**, jangan pernah `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_CONVEX_URL` | query kolektor AnimeHub |
| `YASHUB_PLAYBACK_TOKEN` | server-only, pemutar stream |
| `NEXT_PUBLIC_SITE_URL` | `https://yas-hub.web.id` |
| `ANIMEHUB_TURSO_URL` | katalog AnimeHub (server) |
| `ANIMEHUB_TURSO_AUTH_TOKEN` | server-only |
| `VISIT_HASH_SALT` | hash pengunjung analytics |

### Opsional (fitur hilang jika kosong)

`ANIMEHUB_SNAPSHOT_BASE_URL`, `UPSTASH_REDIS_REST_URL`,
`UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`,
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`,
`CATBOX_USERHASH`, `DATABASE_URL`, `NEON_DATABASE_URL`, `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`, `ADMIN_WEBHOOK_URL`, `ADMIN_WEBHOOK_SECRET`,
`AUTOMATION_WEBHOOK_SECRET`, `GOOGLE_SITE_VERIFICATION`,
`NEXT_PUBLIC_MAINTENANCE_MODE`, `RATE_LIMIT_REQUIRE_UPSTASH`.

> `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA`, `VERCEL_URL` diisi otomatis oleh
> Vercel; di Netlify nilainya kosong dan kode harus tetap jalan tanpanya.

## Domain

3. Netlify → Domain management → **Add a domain** → `yas-hub.web.id`.
4. Di registrar DNS: hapus record `A/AAAA` Vercel, lalu
   - apex `yas-hub.web.id` → record `A` ke IP Netlify (ditampilkan panel)
     atau `CNAME www → <nama-situs>.netlify.app`;
   - `www` → `CNAME` ke `<nama-situs>.netlify.app`.
5. Tunggu SSL Netlify terbit (Let's Encrypt otomatis), lalu cek:
   `curl -I https://yas-hub.web.id` → `200` dan header keamanan
   (`X-Content-Type-Options`, `Content-Security-Policy-Report-Only`, `HSTS`).

## Setelah pindah

- Cron/robot yang memanggil URL produksi tetap sama (`https://yas-hub.web.id`).
- Vercel lama boleh dibiarkan; jangan deploy ke sana lagi.
- Verifikasi: `/`, `/apps/anime-hub`, `/notifikasi`, `/manifest.webmanifest`,
  `/sitemap.xml`, dan satu `/apps/anime-hub/watch/<slug>`.
