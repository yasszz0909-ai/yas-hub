# AnimeHub — Rencana Peningkatan Streaming (Tahap 1–3)

Dokumen ini merangkum rencana dan status pelaksanaannya.

## Tahap 1 — Jalur streaming (selesai di kode)

- Resolusi DB-first: mapping `resolved` -> negative cache 7 hari (`unavailable`/`ambiguous`) ->
  failover live.
- Failover live: gelombang paralel 2 sumber, timeout 2,5 detik/sumber, budget total 6 detik,
  skor judul Jaccard + penalti musim/bagian (ambang 0,7), deteksi ambigu.
- Circuit-skip: sumber berstatus merah dari `anime_source_check` dilewati.
- Penulisan mapping/monitoring hanya lewat `getAnimeDbWriter()` (service role).
- Player: YouTube resmi (`youtube-nocookie.com`) -> Sumber Cadangan (embed) -> pesan tidak tersedia.
- SLO: resoluasi dari mapping p95 < 2 dtk; cold failover p95 < 6 dtk. **Belum diukur live.**

## Tahap 2 — Katalog 5.000 judul (selesai di kode)

- `seedCatalogStep`: AniList 50/halaman atau Jikan 25/halaman, retry/backoff untuk 429/5xx,
  upsert per 500 baris `onConflict: "mal_id"`, maks 10 halaman/panggilan, melanjutkan dari
  nomor halaman (idempoten).
- `resolveMappingStep`: kursor `mal_id`, batch 6 judul, paralel 3.
- `getAnimeSeedStats`: hitungan katalog, mapping YouTube, dan mapping cadangan per status/sumber.
- Admin `/admin/anime` + `/api/admin/anime/seed` (cek admin, rate limit, audit log).

## Tahap 3 — YouTube resmi otomatis (selesai di kode)

- Kanal: Muse Indonesia `UCxxnxya_32jcKj4yN1_kD7A`, Ani-One Indonesia `UCUn0hEbVJc273anl_0ozDMQ`.
- Hemat kuota: `channels.list` (1 unit) -> `playlistItems.list` unggahan (1 unit/halaman).
  `search.list` (100 unit) tidak dipakai.
- Pencocokan judul + ekstraksi episode ke katalog; simpan hanya skor >= 0,7 dan tidak ambigu;
  sisanya dicatat di `anime_youtube_sync_candidate` untuk tinjauan admin.
- Upsert idempoten `onConflict: "mal_id,channel,episode_number"`, sentinel episode 0.

## Ketahanan & operasional

- Cron harian `/api/cron/anime` (`vercel.json`, header `Authorization: Bearer <CRON_SECRET>`):
  refresh judul tayang, resolver batch 6 judul, hapus negative cache > 7 hari.
- Dashboard `/admin/anime`: uptime/latensi 24 jam & 7 hari per sumber, status hijau/kuning/merah.

## Angka nyata

Belum ada angka seed/resolver/YouTube live yang tercatat di repo ini karena dijalankan oleh
pemilik di lingkungan Vercel/Supabase. Isi bagian ini setelah menjalankan langkah di
`YASHUB_ANIMEHUB_HANDOFF.md`.
