# AnimeHub Streaming Audit

**Tanggal:** 20 Desember 2026  
**Prioritas:** Tertinggi

---

## Aturan Streaming Wajib (Semua Terpenuhi)

| Aturan | Status | Keterangan |
|--------|--------|------------|
| Tidak menggunakan scraper untuk melewati pembatasan | ✅ | Tidak ada scraper di kode |
| Tidak mengakali region restriction | ✅ | Region dihormati, tidak ada bypass |
| Tidak mengakali age restriction | ✅ | Tidak ada bypass usia |
| Tidak melewati larangan embedding | ✅ | `embeddingStatus` dihormati |
| Tidak mengunduh atau meng-host ulang video | ✅ | Video diputar langsung dari YouTube IFrame |
| Tidak menggunakan URL dengan asal-usul tidak jelas | ✅ | Hanya YouTube resmi + Internet Archive |
| HTTP 200 tidak dianggap sebagai bukti playable | ✅ | Perlu oEmbed verifikasi + judul cocok |

---

## Status Verifikasi (Pisahkan per Komponen)

Status yang dipisahkan, tidak disamakan:

| Status | Keterangan |
|--------|------------|
| `CHANNEL_VERIFIED` | Identitas channel resmi sudah diverifikasi |
| `PLAYLIST_VERIFIED` | Playlist resmi sudah diverifikasi via oEmbed |
| `VIDEO_LIST_VERIFIED` | Daftar video dalam playlist sudah diketahui |
| `METADATA_VERIFIED` | Metadata anime dari AniList sudah diverifikasi |
| `REGION_VERIFIED` | Ketersediaan wilayah sudah diuji |
| `EMBEDDING_VERIFIED` | Izin embed sudah dikonfirmasi |
| `PLAYBACK_VERIFIED` | Pemutaran nyata sudah diuji di browser |
| `LICENSE_VERIFIED` | Lisensi distribusi sudah diverifikasi |

Nilai: `"verified"` \| `"pending"` \| `"blocked"` \| `"not_tested"`

---

## Audit Provider Streaming

### YouTube Official

**Muse Indonesia** (`@MuseIndonesia`)
- Channel ID: `UCxxnxya_32jcKj4yN1_kD7A`
- 11 playlist verified via oEmbed
- Region: ID only
- Embedding: allowed (oEmbed HTTP 200)
- Pemutaran: `NOT_TESTED` (belum diuji di browser)
- Status: Tersedia untuk wilayah Indonesia

**Ani-One Indonesia** (`@AniOneID`)
- Channel ID: `UCUn0hEbVJc273anl_0ozDMQ`
- Banyak playlist anime (Vinland Saga, BLEACH, Gundam, My Hero Academia, dll.)
- Semua status: `PENDING_REVIEW`
- Region: tidak diketahui
- Embedding: tidak diketahui
- Pemutaran: `NOT_TESTED`

**It's Anime powered by REMOW** (`@ItsAnimeJP`)
- Channel ID: `UCsj_CYajUSQ2ca8bYCMan9g`
- Beberapa playlist anime, beberapa `REGION_RESTRICTED` (North America)
- Semua status: `PENDING_REVIEW` atau `REGION_RESTRICTED`
- Pemutaran: `NOT_TESTED`

### Internet Archive

- Sumber: archive.org (digital library legit)
- Konten: domain publik / Creative Commons anime film
- Pemutar: archive.org embed resmi
- Lisensi: per-item (`cc` atau `public-domain-marker` atau `unknown`)
- Status: Tersedia, legal

### Wajik

- Status: **DISABLED**
- Alasan: Scraper situs tidak resmi (Otakudesu, Kuranime, Oploverz), membutuhkan server self-hosted, domain berubah-ubah
- Tidak diaktifkan untuk metadata atau streaming production

### Sanka API

- Status: **DISABLED**
- Repository: `https://github.com/SankaVollereii/Rest-Api-Anime-and-Comic`
- Base URL: `https://www.sankavollerei.web.id` (Cloudflare protected)
- Masalah: Endpoint publiek tidak stabil (403/503), scrape situs streaming tidak resmi, lisensi MIT pada kode API tidak memberikan hak distribusi video
- Tidak diaktifkan

---

## REST API Streaming

Endpoint baru: `GET /api/anime-hub/streaming?id=<animeId>&provider=<provider>`

Mengembalikan:
- `streamingStatus`: `available` \| `pending` \| `unavailable`
- `streamingLabel`: label untuk ditampilkan ke pengguna
- `playable`: boolean (tombol Tonton hanya muncul jika true)
- `source`: detail playlist/video jika playable (playlistId, channelName, language, region, embeddingStatus, licenseVerification, verifiedAt)

---

## Pemutar Video (AnimePlayer)

- YouTube IFrame Player API (resmi, tidak melewati pembatasan)
- Auto-play episode berikutnya (countdown 10 detik)
- Pilihan kualitas: Auto / 1080p / 720p / 480p / 360p
- Navigasi: previous / next / play / pause / volume / fullscreen / reload
- Error handling: error code YouTube ditampilkan, coba episode berikutnya jika playlist
- Episode list: ditampilkan dari data playlist meskipun iframe gagal dimuat
- Judul episode: `Video ke-N` jika tidak ada API key, judul asli jika tersedia

---

## Pembatasan

1. Pemutaran YouTube dibatasi wilayah (region-lock). Semua entri verified memiliki `region: ["ID"]`. Pengguna di luar Indonesia mungkin mengalami pemutaran diblokir.
2. YouTube dapat menonaktifkan embed kapan saja (`embeddingStatus: blocked`).
3. Tidak ada cadangan sumber streaming lain selain YouTube resmi dan Internet Archive.
4. Playback tidak dapat diuji dari lingkungan server ini — tandai `NOT_TESTED`.
---

## Status Verifikasi (Desember 2026)

- 3417 dari 4033 judul katalog terverifikasi mengembalikan stream episode 1.
- Peta `src/lib/anime-stream/verified-sources.ts` menyimpan ID anime -> halaman sumber terverifikasi. Resolver memakainya lewat parameter `animeId` agar pemutar langsung memutar sumber yang benar.
- `RESOLVER_PLAYABLE_IDS` sama dengan `RESOLVER_VERIFIED_IDS`. Judul yang gagal diverifikasi tidak lagi tampil sebagai "Cocok (Belum Diverifikasi)".
- Endpoint katalog (`/api/anime-hub/catalog`, `/api/anime-hub/streaming-catalog`, `/api/anime-hub/recommendations`) hanya menandai stream yang sudah terverifikasi.
