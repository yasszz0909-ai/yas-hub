# AnimeHub Source Directory

**Tanggal:** 20 Desember 2026  
**Sumber:** `src/mini-apps/anime-hub/catalog/source-directory.json`  
**Channel resmi yang diaudit:** 3 channel

---

## Channel Resmi

| Channel | Channel ID | Channel URL | Status Verifikasi |
|---------|-----------|-------------|-------------------|
| Muse Indonesia | `UCxxnxya_32jcKj4yN1_kD7A` | https://www.youtube.com/@MuseIndonesia | ✅ Diverifikasi via oEmbed + judul playlist |
| Ani-One Indonesia | `UCUn0hEbVJc273anl_0ozDMQ` | https://www.youtube.com/@AniOneID | ⏳ PENDING_REVIEW |
| It's Anime by REMOW | `UCsj_CYajUSQ2ca8bYCMan9g` | https://www.youtube.com/@ItsAnimeJP | ⏳ PENDING_REVIEW |

---

## Statistik Source Directory

Kategori status entri:
- `VERIFIED` — Playlist resmi yang diverifikasi
- `PENDING_REVIEW` — Playlist anime yang perlu review manusia
- `UNAVAILABLE` — Playlist tidak tersedia
- `REGION_RESTRICTED` — Dibatasi wilayah (mis. North America)
- `NON_ANIME` — Bukan playlist anime (opening, ending, talkshow, dll.)

File `source-directory.json` berisi entri yang dikumpulkan dari halaman playlist publik channel resmi (dengan pagination) dan pemeriksaan oEmbed. Data dikumpulkan 20 Desember 2026.

Playback status untuk semua entri: `NOT_TESTED` (belum diuji pemutaran nyata di browser).

---

## Playable Catalog (Hanya verified)

File: `src/mini-apps/anime-hub/catalog/playable-catalog.ts`

Berisi **11 anime** yang memiliki playlist YouTube resmi terverifikasi dari Muse Indonesia:

| No | Anime ID | Judul Playlist | Jumlah Video |
|----|----------|----------------|--------------|
| 1 | 180136 | Kesatria Kelas Berat Tereinkarnasi yang Diasingkan | 25 |
| 2 | 182205 | (Tensura) Bereinkarnasi Malah Menjadi Slime | 113 |
| 3 | 183231 | Rilakkuma | 34 |
| 4 | 4654 | A Certain Magical Index | 24 |
| 5 | 8937 | A Certain Magical Index II | 24 |
| 6 | 100185 | A Certain Magical Index III | 26 |
| 7 | 6213 | A Certain Scientific Railgun | 24 |
| 8 | 16049 | A Certain Scientific Railgun S | 24 |
| 9 | 186742 | A Certain Item of Dark Side | 11 |
| 10 | 129898 | Pembunuh Terhebat di Dunia Reinkarnasi | 13 |
| 11 | 187402 | Reinkarnasi Santa Agung | 13 |

Semua entri:
- `language: "id"`
- `region: ["ID"]`
- `licenseVerification: "verified"`
- `embeddingStatus: "allowed"`
- `verificationStatus: "verified"`
- `verifiedAt: "2026-12-19T00:00:00.000Z"`

---

## Pisahan Katalog

**A. Source Directory** — Semua playlist publik yang ditemukan, termasuk yang belum diverifikasi, tidak tersedia, atau dibatasi wilayah. Tidak menampilkan tombol "Tonton".

**B. Playable Catalog** — Hanya anime yang sumber videonya sudah diverifikasi dan dapat diputar. Hanya entri ini yang menampilkan tombol "Tonton".

---

## Mekanisme Sinkronisasi

File: `src/mini-apps/anime-hub/catalog/catalog-sync.ts`

- Menggunakan YouTube Data API v3 (`channels.list`, `playlists.list`, `playlistItems.list`)
- Pagination sampai `nextPageToken` habis (max 40 halaman per panggilan)
- Deduplikasi berdasarkan playlist ID dan video ID
- Idempotent: tidak menghapus data lama saat sinkronisasi gagal
- Retry 2x dengan backoff eksponensial untuk HTTP 429 / 500
- Perlu `YOUTUBE_API_KEY` di environment server (tanpa prefix `NEXT_PUBLIC_`)

Admin endpoint: `POST /api/anime-hub/sync` (hanya admin, rate-limited)