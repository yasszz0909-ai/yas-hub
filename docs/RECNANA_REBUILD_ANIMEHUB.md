# Rencana Rebuild AnimeHub

Tanggal: 26 Desember 2026.
Dasar: `.bolt/memory.md`, `docs/RECNANA_FULL_ANIMEHUB.md`, `docs/RECNANA_LANJUT_ANIMEHUB.md`,
`docs/RECNANA_ANTI_DRAMA_STREAMING.md`, `ANIMEHUB_WATCH_IMPROVEMENT_DESIGN.md`, dan kode saat ini.

Catatan: frasa "tahap palind dasar" dibaca sebagai "tahap dasar (basic phase)".

## 1. Tujuan

Rebuild AnimeHub menjadi monorepo berlapis dengan satu arah dependensi jelas,
tanpa menghapus fitur yang ada, tanpa mengubah kebijakan (OAuth/Auth/RLS,
lisensi, aturan region/embedding/playback), dan dengan semua keputusan
"boleh putar" berjalan melalui satu pintu.

Fase pertama adalah **Tahap Dasar** (offline, tanpa perubahan perilaku). Fase
lalu dikerjakan tahap demi tahap; setiap fase punya "Selesai bila" dan
dapat dicek dengan `npm test`, `npx tsc --noEmit`, `npm run lint`, dan
build produksi.

## 2. Prinsip dan batasan

Dari memori proyek (`.bolt/memory.md`) dan instruksi pengguna:

- Produk: katalog anime dari sumber publik legal (utama YouTube channels
  seperti Muse Indonesia), dua katalog — Source Directory (semua playlist
  publik) dan Playable Catalog (judul yang lolos verifikasi dan bisa
  diputar). Tidak ada target jumlah tetap.
- Status harus jujur: label seperti `STREAMING_TERSIAVA` vs
  `MENUNGGGU_VERIFIKASI`, dan `NOT_TESTED` untuk yang belum diverifikasi.
  Tidak ada data tiruan.
- Batasan keras: tidak mengubah OAuth/Auth/RLS; tidak menjalankan migrasi
  SQL (proposal saja, terpisah); tidak commit/push/deploy dari sesi ini;
  tidak mengubah env var tanpa persetujuan; tidak menghapus fitur; tidak
  mengganti AniList tanpa persetujuan.
- Kerja bertahap dengan cek (checkpoint) di tiap fase.

## 3. Status dan baseline

Hasil baseline dikerjakan 26 Desember 2026 (setelah `npm ci`):

| Perintah | Hasil |
|---|---|
| `npm ci --no-audit --no-fund` | OK (440 paket) |
| `npm test` (node --test) | 139 lulus, 0 gagal |
| `npx tsc --noEmit` | bersih (tanpa error) |
| `npm run lint` | 0 error, 19 warning (`@next/next/no-img-element`) |
| `NODE_ENV=production npm run build` | sukses, semua route termuat |

Catatan: warning `<img>` berada di `src/mini-apps/anime-hub/pages/ExplorePage.tsx`,
`WatchPage.tsx`, dan `src/mini-apps/pdf-tools/index.tsx`.

Status kode yang sudah ada (diambil dari grep terhadap kode):

- `canPlay` (satu pintu) dipakai di `resolver.ts` (jalur terverifikasi dan
  pencarian judul) dan di `catalog-index.ts` (indeks katalog). Belum
  dikonfirmasi untuk semua jalur; fase 1 memastakan.
- `probeStream` dipakai di `resolver.ts` untuk membuang kandidat stream yang
  mati sebelum disajikan.
- `isSourceEpisodeCountCompatible` sudah ada di `resolver.ts`.
- `source-blocks.ts` (`getBlockedSources`, `recordSourceBlock`) dan tabel
  `anime_source_blocks` sudah ada.
- Skrip laporan selisih episode dan sumber (`scripts/report-episode-mismatch.mjs`,
  `scripts/report-source-coverage.mjs`) sudah ada.
- Duplikasi yang ditemukan: `seasonSignature` ada salinan di
  `src/lib/anime-stream/match-gate.ts` dan `src/lib/anime-stream/resolver.ts`.

## 4. Inventaris

### 4.1 Frontend mini-app AnimeHub (`src/mini-apps/anime-hub/`)

- `index.tsx` — router berbasis URL params (`view=explore|detail|watch|season`, `q`, `p`, `id`, `t`).
- `MiniAppWrapper.tsx`
- `types.ts`, `manifest.ts`, `manifest.json`
- `pages/`: `ExplorePage.tsx`, `AnimeDetailPage.tsx`, `WatchPage.tsx`, `SeasonPage.tsx`
- `components/`: `AnimeCard.tsx`, `AnimeFilters.tsx`, `AnimePlayer.tsx`, `AnimeSearch.tsx`, `AnimeSkeleton.tsx`, `EpisodeList.tsx`, `PersonalRecommendations.tsx`, `ReleaseSchedule.tsx`, `WatchlistUpdates.tsx`
- `services/`: `metadata-service.ts`, `library-service.ts`, `playlist-service.ts`, `quality-preference.ts`, `resume-storage.ts`, `server-preference.ts`
- `providers/metadata/`: `anilist.ts`, `kitsu.ts`, `sanka.ts`, `tenrai.ts`, `tmdb.ts`, `wajik.ts`
- `providers/streaming/`: `internet-archive.ts`, `youtube-data-api.ts`
- `providers/video/`: `youtube-player.ts`
- `utils/`: `cache.ts`, `search.ts`, `validation.ts`
- `hooks/`: `useDebouncedValue.ts`, `useLibrary.ts`
- `player/`: `usePlayerShortcuts.ts`
- `catalog/`: `source-directory.ts`, `source-directory.json`, `playable-catalog.ts`, `channel-registry.ts`, `streaming-sources.ts`, `catalog-sync.ts`

### 4.2 Server core (`src/lib/anime-stream/`)

`types.ts`, `sources-config.ts`, `title-normalizer.ts`, `match-gate.ts`,
`match-failures.ts`, `rule-match.ts`, `rule-adapter.ts`, `verified-sources.ts`,
`catalog-index.ts`, `archive-parse.ts`, `nimegami-parse.ts`, `subtitles.ts`,
`source-blocks.ts`, `source-checks.ts`, `source-health.ts`, `request-queue.ts`,
`resolver.ts`.

### 4.3 API routes

- `/api/anime-hub`: `catalog`, `diagnostics`, `library` (+`import`, `+export`),
  `metadata`, `player-errors`, `popular`, `recommendations`, `reports`,
  `source-health` (+`check`), `streaming`, `streaming-catalog`, `sync`,
  `watchlist-updates`
- `/api/anime`: `animedoc`, `media`, `stream`
- `/api/admin/anime`: `overview`, `sources`, `catalog-csv`
- `/api/og/anime`

### 4.4 Admin pages

`/admin` (overview), `/admin/anime`, `/admin/anime/jadwal`, `/admin/kesehatan`,
`/admin/mini-apps`, `/admin/users`, `/admin/announcements`,
`/admin/audit-logs`, `/admin/monitoring`, `/admin/developers`, `/admin/submissions`.

### 4.5 Database

Tabel yang dibuat lewat `ensureAnimeHubTables` (`src/lib/anime-hub-tables.ts`):

`anime_source_checks`, `anime_source_check_history`, `anime_source_reports`,
`anime_player_errors`, `anime_view_stats`, `anime_source_health`,
`anime_stream_probe`, `anime_source_blocks`.

Migasi: `20261225_016` (user data AnimeHub), `20261225_017` (library source),
`20261225_018` (favorites). Urutan: 017 dulu, lalu build baru.

### 4.6 Skrip dan tes

Skrip (`scripts/`): `anime-recheck.mjs`, `report-episode-mismatch.mjs`,
`report-source-coverage.mjs`, `audit-*.mjs`, `expand-*.mjs`, `fix-*.mjs`,
`retry-anilist-*.mjs`, `fetch-anilist-*.mjs`, `sample-recheck.mjs`,
`summarize-recheck.mjs`, `run-recheck*.sh`, `validate-verified-sources.mjs`,
`apply-*.mjs`, `check-bundle-size.mjs`, `generate-miniapp-registry.mjs`.

Tes (`tests/*.test.mjs`, 16 file): `anime-archive`, `anime-hub-phases`,
`anime-hub-search`, `anime-hub-stream-mapping`, `anime-hub-sync`, `anime-hub`,
`anime-match-gate`, `anime-nimegami`, `anime-sources-config`, `anime-subtitles`,
`anime-title-normalizer`, `core`, `mascot`, `registry`, `source-pages-audit`,
`verified-sources-integrity`.

## 5. Arsitektur target

### 5.1 Lapisan (aris dependensi)

- **L1 Domain** — `title-normalizer.ts`, `match-gate.ts`, `match-failures.ts`.
  Aturan kecocokan judul dan musim/format; satu pintu `canPlay`.
- **L2 Sumber** — `sources-config.ts` (satu entri per sumber, prioritas,
  host, strategi pencocokan), adapter kode per sumber (otakudesu, samehadaku,
  nimegami, miruro, anipm, megaplay, archive; `rule-adapter` untuk
  `adapter: "rules"`), `verified-sources.ts` (`VERIFIED_SOURCE_MAP`),
  `catalog-index.ts` (indeks judul dari sitemap), `source-blocks.ts`,
  `source-checks.ts`, `source-health.ts`, `request-queue.ts`.
- **L3 Data** — Neon via `src/lib/neon/server.ts`; tabel via
  `ensureAnimeHubTables`; migasi 016–018 (sudah terpasang untuk 017/018).
- **L4 API** — route handler Next.js (`src/app/api/...`) yang mepetkan
  layanan L1–L3; semua route AnimeHub pakai `dynamic = "force-dynamic"`.
- **L5 UI** — mini-app frontend (`src/mini-apps/anime-hub/`) + halaman admin.

Arah: L5 → L4 → L1–L3 → sumber (HTTP). UI tidak mengetahui detail
penyedia sumber; API dan lib adalah satu-satunya jalur ke sumber.

### 5.2 Konvensi

1. Semua keputusan "boleh putar" lewat `canPlay` (`match-gate.ts`). Tidak ada
   jalur yang menghitung skor kecocokan sendiri di luar `match-gate.ts`.
2. Semua kandidat stream (kecuali `embed`/`youtube`) harus lolos
   `probeStream` sebelum disajikan.
3. Urutan kandidat tetapir: mp4 → hls → archive → proxy → youtube → embed,
   yang lulus probe lebih dulu.
4. Duplikasi aturan (mis. `seasonSignature`) diseragamkan ke satu modul dengan
   tes; satu implementasi, banyak pemanggil.
5. Setiap modul punya tes; perilaku yang tidak bisa diuji offline
   (proses jaringan sumber) dicatat sebagai `NOT_TESTED` atau perlu
   verifikasi pengguna.
6. Tidak ada fitur yang dihapus dan tidak ada target jumlah yang dijanjikan;
   ukur dari data.

## 6. Rencana fase

Urutan mengikuti ketergantungan: fondasi dulu, lalu pipeline pemutaran,
lalu UI, lalu verifikasi. Setiap fase: tujuan, langkah, dan "Selesai bila".

### 6.1 Tahap Dasar — Inventaris, kontrak, dan fondasi (offline)

Tujuan: memetakan kondisi, mengunci arsitektur, dan menyediakan fondasi
bersih tanpa perubahan perilaku.

Langkah:
1. Rekonsiliasi baseline (§3).
2. Tulis inventaris (§4) sebagai dokumen pendukung rebuild.
3. Tulis arsitektur target (§5) sebagai kontrak; sinkronkan dengan kode.
4. Audit satu-pintu keputusan: jalur terverifikasi, pencarian judul
   (`resolveViaSearch`), indeks katalog (`matchExactSourceTitles`), dan
   cek episode harus semua memakai `canPlay`; tandai jalur yang belum.
5. Seragamkan duplikasi `seasonSignature` (salinan di `match-gate.ts` dan
   `resolver.ts`) ke satu implementasi dengan tes.
6. Verifikasi offline: `node --test tests/*.test.mjs`, `npx tsc --noEmit`,
   `npm run lint`, `NODE_ENV=production npm run build`.

Selesai bila: baseline hijau; inventaris dan arsitektur tertulis; audit satu-pintu
dan duplikasi sudah tanda tangum.

### 6.2 Tahap 1 — Gating kecocokan di semua jalur

Tujuan: memastikan semua jalur yang mencocokkan judul lewat `canPlay`, dan
transparansi kecocokan (`matchedTitle`, `matchScore`) dipakai UI.

Langkah:
1. Pastikan `resolveViaSearch`, indeks katalog, jalur terverifikasi, dan
   cek episode memakai `canPlay` (threshold `VERIFIED_MATCH_SCORE = 0.9` untuk
   jalur terverifikasi).
2. Kembalikan `matchedTitle` dan `matchScore` di hasil resolusi; UI menampilkan
   sumber yang cocok.
3. Tes: judul yang cocok lewat skor tetapi gagal musim tetap ditolak.

Selesai bila: tidak ada jalur yang menghitung skor sendiri di luar
`match-gate.ts`.

### 6.3 Tahap 2 — Uji stream sebelum tayang

Tujuan: kandidat stream yang mati tidak lagi disajikan.

Langkah:
1. Pastikan `probeStream` (GET 1 byte, batas 5 dtk, terima 200/206, tolak
   bila `content-type` bukan video) dipakai; simpan hasil di tabel
   `anime_stream_probe` dengan TTL 10 menit.
2. Resolver hanya menyajikan kandidat yang lulus probe (kecuali `embed` dan
   `youtube` yang ditandai).
3. Target: judul dengan stream mati menghasilkan "coba sumber lain",
   bukan pemutar kosong.

Selesai bila: tidak ada kandidat mati yang mengubah hasil putar.

### 6.4 Tahap 3 — Rantai cadangan + fallback + pesan jujur

Tujuan: pemutaran berakhir "tidak tersedia" < 2% dan pesan jujur.

Langkah:
1. Urutkan kandidat: mp4 → hls → archive → proxy → youtube → embed, yang
   lulus probe lebih dulu.
2. Pemutar mencoba kandidat berikutnya otomatis bila gagal dalam 8 dtk.
3. Tampilkan pesan berbeda + tombol (lihat `docs/RECNANA_ANTI_DRAMA_STREAMING.md` Fase 6).

### 6.5 Tahap 4 — Blokir per judul setelah laporan + batas episode

Tujuan: laporan salah putar berulang pada judul sama = 0 setelah 24 jam.

Langkah:
1. Tabel `anime_source_blocks`: `anime_id`, `source`, `reason`, `until`,
   `hits`. Tombol "Laporkan salah putar" menulis blokir 24 jam; dua
   laporan berbeda = 7 hari. Resolver melewati sumber yang diblokir.
2. Bila semua sumber diblokir, tampilkan "Sumber judul ini sedang
   diperbaiki".
3. `isSourceEpisodeCountCompatible`: episode pertama dan terakhir sumber
   harus mencakup nomor yang diminta; selisih total <= 40% kecuali format
   film. Tulis nomor episode pertama/terakhir ke laporan.

### 6.6 Tahap 5 — Internet Archive

Tujuan: adapter archive benar-benar bisa dipakai.

Langkah:
1. Ubah `ArchiveAdapter.getEpisodes` agar menggabungkan semua grup dengan
   judul sama, dedupe nomor episode, cap 5000.
2. Tes baru wajib (penggabungan grup bisa mencampur dua seri berjudul sama).
3. Isi 10 baris cek manual (5 terpendek, 5 terpanjang).

### 6.7 Tahap 6 — Otakudesu dan Nimegami

Tujuan: daftar dan episode spesial benar.

Langkah: bedakan tiga sebab — daftar mulai dari 0, episode spesial tidak
dihitung, adapter berhenti di batch.

### 6.8 Tahap 7 — Ukur cadangan berantai

Tujuan: angka dasar untuk target ganda sumber.

Langkah:
1. Kolom `sourceCount` di `scripts/anime-recheck.mjs` (koordinasi dulu).
2. Jalankan 300 judul campur TV dan MOVIE.
3. Hitung porsi judul dengan `sourceCount >= 2`; target awal 30%.

### 6.9 Tahap 8 — Cek embed per sumber

Tujuan: `embedStatus` terpisah dari `ok`; uji satu contoh URL embed per sumber
yang punya `embedPath`. Jangan kirim peringatan minggu pertama; nyalakan
hanya bila sumber yang sama gagal 3 kali berturut-turut.

### 6.10 Tahap 9 — Sumber baru

Tujuan: tambah sumber publik berlisensi domain publik/CC tanpa scraper.

Langkah: entri `commons` dengan `adapter: "archive"` (pola API mirip:
cari file, ambil URL, putar langsung), batasi pada file berlisensi domain
publik/CC dengan menyimpan nama lisensi, uji 10 film klasik sebelum
mengaktifkan.

### 6.11 Tahap 10 — UI pemutaran

Tujuan: pemutaran yang tepat dengan informasi yang jujur.

Langkah (dari `ANIMEHUB_WATCH_IMPROVEMENT_DESIGN.md`):
1. Penandaan `hasAds`/`kind` pada kandidat; prioritas direct
   (mp4/hls) lebih tinggi dari embed.
2. Validasi similarity antara `matchedTitle` dan judul yang diminta;
   tampilkan "Sumber: matchedTitle" dan peringatan bila berbeda.
3. Server/resolution selector; auto-failover ke server lain bila gagal;
   preferensi tersimpan per judul.

### 6.12 Tahap 11 — Verifikasi oleh pengguna

Tujuan: bukti dari jaringan pengguna.

Langkah:
1. Isi `docs/UJI_PEMUTARAN_20_JUDUL.md` dari jaringan rumah.
2. Cek `/admin/kesehatan`: tren 7 hari, label diblokir, peringatan pindah
   host.
3. Cek watchlist: status tonton dan jumlah episode tersimpan.
4. Cek laporan salah putar muncul di `/admin/anime` setelah menekan tombol
   di pemutar.

### 6.13 Tahap 12 — Kebersihan

1. Perbarui README: label "diblokir", tren 7 hari, skrip laporan baru.
2. Tambah peringatan `blocked` di workflow GitHub Actions.
3. Pindahkan JSON tahap recheck ke artifact GitHub, pertahankan `summary.md`.
4. Ukur durasi cek sumber di produksi; naikkan batas bila perlu.

## 7. Siklus verifikasi tiap fase

Setiap fase diakhiri dengan:

```bash
npm test
npx tsc --noEmit
npm run lint
NODE_ENV=production npm run build
```

Tes offline untuk modul murni memakai `node --test tests/*.test.mjs`.
Perubahan yang butuh jaringan (probe stream, cek sumber, uji manual)
dicatat sebagai laporan dan `NOT_TESTED` hingga diverifikasi pengguna.

## 8. Risiko dan mitigasi

- VM diblokir Cloudflare oleh AniPm/Otakudesu: uji dari jaringan pengguna.
- Halaman admin butuh sesi admin; verifikasi tampilan perlu login admin.
- Skrip `anime-recheck.mjs` mungkin dipakai AI lain; koordinasi dulu.
- Jadwal GitHub Actions mati setelah 60 hari tanpa aktivitas repo.
- Menggabungkan grup archive bisa mencampur dua seri berjudul sama —
  tes wajib ada (Tahap 5).
- Threshold lebih ketat dapat mengurangi jumlah judul yang bisa diputar;
  sesuaikan dengan data, jangan pakai angka dummy.
