# AnimeHub — Handoff Status (diperbarui 27 Des 2026)

Dokumen ini adalah status nyata kode di repo. Angka katalog/resolved belum diisi di
dokumen karena seed/resolver live belum dijalankan di lingkungan lokal (tidak ada
`SUPABASE_SERVICE_ROLE_KEY`/env Supabase). Jalankan dari `/admin/anime` setelah deploy.

## Status per fase

| Fase | Isi | Status |
|---|---|---|
| 0 | Audit & build lokal | `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build` hijau |
| 1 | Migrasi 020/021/022/023 | 020–023 sudah dijalankan pemilik di Supabase (27 Des 2026). Diverifikasi pemilik: hak `anon` hanya SELECT pada 3 tabel publik (katalog, mapping YouTube, mapping cadangan), `anime_youtube_mapping.catalog_id` nullable, `episode_number` NOT NULL di kedua tabel mapping |
| 2 | Jalur streaming, failover, player | `failover.ts` DB-first, negative cache 7 hari, gelombang 2 sumber, timeout 2,5 dtk/sumber, budget 6 dtk, circuit-skip; `title-match.ts` ambang 0,7; playback YouTube -> cadangan -> tidak tersedia |
| 3 | Katalog 5.000 + resolver + admin | `seed.ts`, `catalog-mappers.ts`, `/api/admin/anime/seed`, `/admin/anime`; seed belum dijalankan live |
| 4 | Sumber tanpa env | `streaming-sources.config.ts` literal; `sources.config.ts` tanpa `process.env`; `.env.example` tanpa `ANIME_*` |
| 5 | YouTube resmi otomatis | `youtube-sync.ts` (channels.list + playlistItems.list, tanpa search.list), `youtube-channels.config.ts`, `/api/admin/anime/youtube-sync`; belum dijalankan live (butuh `YOUTUBE_API_KEY`) |
| 6 | Dashboard kesehatan + circuit breaker | `health.ts` (24 jam & 7 hari, p95, hijau/kuning/merah), tampil di `/admin/anime`, sumber merah dilewati failover |
| 7 | Facade, badge, performa | `EpisodePlayer` klik-untuk-putar + thumbnail; yield YouTube tanpa iframe awal; badge "Bisa Ditonton" hanya `watchable` (mapping `resolved`); fetch detail + `watchable` paralel |
| 8 | Cron, migrasi 023, QA, dokumen | `/api/cron/anime` + `vercel.json`, migrasi 023, test kontrak baru, dokumen ini |

## File kunci

- `src/lib/anime/streaming-sources.config.ts`, `sources.config.ts`
- `src/lib/anime/failover.ts`, `title-match.ts`, `db-writer.ts`
- `src/lib/anime/catalog.ts`, `catalog-mappers.ts`, `seed.ts`
- `src/lib/anime/health.ts`, `youtube-sync.ts`, `youtube-channels.config.ts`, `youtube.ts`, `playback.ts`
- `src/app/api/admin/anime/seed/route.ts`, `youtube-sync/route.ts`, `src/app/admin/anime/page.tsx`
- `src/app/api/cron/anime/route.ts`, `vercel.json`
- `supabase/migrations/20261227_020_anime_hub.sql` .. `20261230_023_anime_youtube_sync.sql`
- Test: `tests/anime-seed.test.mjs`, `tests/anime-animesail-adapter.test.mjs`, `tests/anime-youtube-sync.test.mjs`, `tests/anime-health.test.mjs`, `tests/registry.test.mjs`

## Langkah operasional setelah deploy

1. ~~Jalankan migrasi 020–023 di Supabase SQL Editor.~~ Selesai: 020–023 sudah dijalankan pemilik (27 Des 2026) dan bentuk kolom/hak `anon` sudah diverifikasi di SQL Editor.
2. Pastikan env Vercel: `SUPABASE_SERVICE_ROLE_KEY`, `YOUTUBE_API_KEY`, `CRON_SECRET`.
3. Login admin, buka `/admin/anime`, jalankan *Seed hingga 5.000 judul*, lalu *Jalankan Resolver*
   berulang sampai selesai. Catat `catalogTotal`, `resolved`, `unavailable`, `ambiguous` per sumber.
4. Jalankan *Sinkron Muse Indonesia* dan *Sinkron Ani-One Indonesia* per batch (lanjutkan dengan
   `pageToken` sampai habis). Catat jumlah mapping per kanal dan estimasi unit kuota.
5. Evaluasi sampel 20 `resolved` + 20 `ambiguous`; sesuaikan ambang di `title-match.ts` bila perlu.

## Batasan yang diketahui

- Oploverz melalui Wajik Anime API (`https://wajik-anime-api-teal.vercel.app`) sudah diverifikasi untuk
  alur `search -> detail -> episode -> streamingUrl`. Adapter khususnya ada di
  `src/lib/anime/oploverz-adapter.ts`.
- Otakudesu API (`https://otakudesu-api.vercel.app`) terpasang sebagai cadangan kedua melalui
  adapter `src/lib/anime/otakudesu-adapter.ts`. Rantai `search -> details -> stream` berhasil untuk
  episode baru, tetapi API ini mengembalikan daftar stream kosong untuk sebagian episode lama.
- AnimeSail (`https://anisail.com`) terpasang sebagai cadangan ketiga melalui adapter
  `src/lib/anime/animesail-adapter.ts`. Alurnya diadaptasi dari provider AnimeX, tetapi domain
  lamanya (`https://154.26.137.28`) sudah tidak dipakai. Rantai `search -> detail -> episode -> mirror`
  berhasil diverifikasi live. Wrapper `framezilla` menolak dipasang lintas domain, jadi adapter
  mengambil host player dari parameter `bsrc` (misalnya `acefile.co`).
- Sansekai dinonaktifkan karena endpoint-nya membutuhkan API key yang tidak tersedia. Jangan
  mengisi base URL-nya kembali tanpa key dan verifikasi respons yang sah.
- Embed playlist memakai `index=` hanya bila mapping tidak punya `video_id`; urutan playlist belum
  diverifikasi.
- `PROXY_WORKER_URL` / `ALLOWED_HOSTS` / `ALLOWED_SUFFIXES` belum dipakai untuk embed cadangan.
