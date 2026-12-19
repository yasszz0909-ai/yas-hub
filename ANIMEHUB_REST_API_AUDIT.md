# ANIMEHUB REST API AUDIT

Tanggal audit: 2026-12-19
Lingkungan: sandbox Linux, di luar Indonesia.

## Ringkasan Status

| Provider | Jenis | Status | Bukti |
|---|---|---|---|
| AniList GraphQL `https://graphql.anilist.co` | Metadata utama | **VERIFIED** | Request asli POST search/detail/catalog berhasil; 11 ID katalog mengembalikan data asli |
| Jikan v4 `https://api.jikan.moe/v4` | Metadata cadangan | **BLOCKED dari sandbox** | Dua kali request asli timeout (HTTP 000) setelah 15-20 detik. Tidak berarti Jikan rusak global. Mapping unit test lulus, skor 0-10 dinormalisasi ke 0-100 |
| Kitsu JSON:API `https://kitsu.io/api/edge` | Metadata cadangan (kandidat) | **VERIFIED (list/search/filter)** | `GET /anime?filter[text]=Frieren&page[limit]=1` HTTP 200 JSON:API (id 46474, slug sousou-no-frieren); `GET /anime?filter[categories]=action&page[limit]=1` HTTP 200 |
| Wajik | Kandidat historis | **BLOCKED** | Server self-hosted Express, tanpa base URL publik; scraper otakudesu/kuramanime/oploverz |
| Sanka API `https://www.sankavollerei.web.id` | Kandidat pengganti Wajik | **BLOCKED** | 403 Cloudflare/Plana AI Detector, 503 sumber `kura` nonaktif, satu endpoint scrape Samehadaku 200. Lisensi MIT hanya kode |
| YouTube Data API v3 | Discovery playlist | **NOT TESTED** | Tidak ada `YOUTUBE_API_KEY` di environment; endpoint channels.list/playlists.list/playlistItems.list/videos.list tidak dipanggil |
| YouTube oEmbed + halaman publik | Verifikasi playlist | **VERIFIED (keberadaan)** | 11 playlist Muse HTTP 200, author Muse Indonesia; playlist palsu HTTP 400 |
| YouTube IFrame Player API | Playback | **NOT TESTED (playback)** | Player ada di kode; pembatasan region Indonesia membuat playback tidak dapat diuji dari sandbox |

## Detail per Provider

### AniList
- Endpoint: `https://graphql.anilist.co`. Tanpa API key.
- Query dipakai: `SEARCH_QUERY`, `DETAIL_QUERY`, `CATALOG_QUERY` (`id_in`, `sort`).
- Field: judul (romaji/english/native), sinonim, cover/banner, deskripsi (HTML didekode), genre, status, episode, tahun, skor 0-100, popularitas, format, siteUrl, studio, rekomendasi.
- Catatan: variabel `genre` harus `String`, bukan `[String]`.
- Cache localStorage TTL 8 jam (6-12 jam), kunci per provider.

### Jikan
- Endpoint: `https://api.jikan.moe/v4`. Tanpa API key.
- Mapping sudah diperbaiki: skor 0-10 → 0-100 (`Math.round(x*10)`), status, tahun, gambar, genre.
- Request asli gagal karena timeout jaringan sandbox (HTTP 000). Kesimpulan: tidak dapat diverifikasi dari lingkungan ini; bukan bukti API rusak.
- Tidak dipakai sebagai fallback untuk katalog utama (ID berbeda: MAL id vs AniList id).

### Kitsu
- Endpoint: `https://kitsu.io/api/edge`, format JSON:API, tanpa API key. Rate limit tidak terdokumentasi jelas; respons 429 ditangani.
- Audited: search (`filter[text]`), filter genre (`filter[categories]`), pagination `page[limit]`/`page[offset]`, `links.next`, atribut `canonicalTitle`, `titles`, `synopsis`, `posterImage`, `coverImage`, `status`, `episodeCount`, `startDate`, `averageRating` (skor ×10).
- Adapter terisolasi dibuat di `providers/metadata/kitsu.ts` dengan mapping unit test. Belum dijadikan provider utama/cadangan aktif karena `MetadataProvider` saat ini `anilist | jikan` dan ID tidak kompatibel dengan AniList.
- Kitsu bukan video provider.

### Wajik
- Repository `wajik45/wajik-anime-api`: Express self-hosted, config hanya `PORT` dan `sourceUrl`.
- Route: `/otakudesu/*`, `/kuramanime/*`, `/oploverz/*`.
- Sumber: scraper situs tidak resmi; domain berubah; iframe eksternal tanpa lisensi.
- Status: BLOCKED, adapter `providers/metadata/wajik.ts` dipertahankan dan selalu menolak.

### Alternatif API Lain
- Tidak ditemukan REST API anime publik yang (a) punya dokumentasi nyata, (b) status proyek jelas, (c) bukan scraper situs streaming tidak resmi, dan (d) punya dasar hak distribusi video. Kandidat metadata legal yang tersedia: AniList (dipakai), Jikan (cadangan), Kitsu (kandidat cadangan). Untuk video, satu-satunya sumber resmi yang dipakai adalah playlist YouTube kanal resmi pemegang lisensi.

## Uji yang Dilakukan

- Real API test: AniList (PASS), Kitsu (PASS list/search), Jikan (timeout), Sanka (403/503/scrape 200), YouTube oEmbed (11 PASS, palsu 400), halaman playlist/channel YouTube (PASS 75 playlist).
- Mock/unit test: mapping AniList, Jikan, Kitsu, validasi katalog, status verifikasi, player helpers. Unit test tidak membuktikan API eksternal berhasil.
