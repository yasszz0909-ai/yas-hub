# SANKA API AUDIT

Tanggal audit: 2026-12-19
Repository: https://github.com/SankaVollereii/Rest-Api-Anime-and-Comic
Base URL di README: https://www.sankavollerei.web.id
Status keseluruhan: **BLOCKED** sebagai streaming provider; **NOT USED** untuk metadata.

## 1. Lisensi dan Hak Distribusi

- LICENSE: MIT (`Copyright (c) 2025 Sanka Vollerei`). MIT hanya mencakup kode API, bukan hak distribusi video anime.
- README bagian Terms of Service: gratis untuk penggunaan personal/komersial, rate limit 1000 request/jam per IP, diminta caching.
- README bagian "API Sources" mencantumkan sumber: Otakudesu, Samehadaku, Kuramanime, Anime Indo, Animekuindo, dan sumber lain. Ini situs streaming tidak resmi.

## 2. Struktur Repository

- Isi repo: `.github/` (workflow auto update), `LICENSE`, `README.md`. Source code API tidak dipublikasikan di repo (hanya README + auto-update workflow).
- Commit terbaru: "Plana AI Auto Update" (2026-12-19), otomatisasi berkala.
- Tidak ada kode server yang bisa diaudit untuk error handling, rate limit, CORS, atau sumber data internal. Dokumentasi hanya di README dan UI `/anime` (di balik Cloudflare).

## 3. Endpoint yang Didokumentasikan README

Pola: `/anime/:source/...` dan `/comic/:source/...`
- `GET /anime/home` (default Otakudesu)
- `GET /anime/:source/home`
- `GET /anime/:source/search/:query`
- `GET /anime/:source/detail/:slug`
- `GET /anime/:source/episode/:slug` (mengembalikan link streaming dan download)
- `GET /anime/:source/genres`, `/anime/:source/genre/:slug`
- `GET /comic/:source/...`

## 4. Hasil Request Asli

| Request | Hasil |
|---|---|
| `GET https://www.sankavollerei.web.id/` | HTTP 403 halaman Cloudflare "Just a moment..." (bot challenge) |
| `GET /anime` | HTTP 403 halaman Cloudflare |
| `GET /anime/search?q=frieren` | HTTP 403 JSON `{"status":"Plana AI Detector", "...Mungkin Kamu Salah Endpoint..."}` |
| `GET /anime/otakudesu/home` | HTTP 403 JSON "Salah Endpoint" |
| `GET /anime/otakudesu/search/frieren` | HTTP 403 JSON "Salah Endpoint" |
| `GET /anime/kura/home` | HTTP 503 JSON `Layanan API untuk 'kura' sedang dinonaktifkan sementara atau dalam perbaikan` |
| `GET /anime/kura/search/frieren` | HTTP 503 (sumber dinonaktifkan) |
| `GET /anime/samehadaku/home` | HTTP 200 JSON `status: success`, data dari `https://v1.samehadaku.si/anime-terbaru/` (scraped) |
| `GET /comic` | HTTP 403 Cloudflare |

Kesimpulan: endpoint publik tidak stabil (403/503), sebagian hanya berisi hasil scrape situs tidak resmi, dan tidak ada endpoint yang layak untuk streaming resmi.

## 5. Keamanan, Privasi, Rate Limit, CORS

- Rate limit diklaim 1000 request/jam per IP; tidak dapat diverifikasi karena challenge Cloudflare.
- CORS tidak dapat diverifikasi tanpa akses kode. Situs dilindungi Cloudflare bot protection ("Plana AI Detector").
- Tidak ada kebijakan privasi yang jelas; parameter pencarian dikirim ke server pihak ketiga.
- Sumber data eksternal adalah situs tidak resmi; link streaming/download pihak ketiga tidak punya dasar lisensi yang dapat dipertanggungjawabkan.

## 6. Keputusan Integrasi

- Streaming: **tidak diaktifkan**. Link episode/streaming Sanka tidak dipakai.
- Metadata: **tidak dipakai** untuk saat ini karena data berasal dari scraper situs tidak resmi dan endpoint tidak stabil.
- Adapter batas dibuat di `src/mini-apps/anime-hub/providers/metadata/sanka.ts`; selalu menolak (`SankaUnavailableError`), `isSankaEnabled() === false`, dan tidak mengarang base URL yang berfungsi.
- Wajik tetap dipertahankan sebagai kandidat historis; Sanka bukan pengganti yang layak sampai ada sumber berlisensi.

## 7. Uji

- Real API test: dilakukan (lihat tabel di atas). Hasil: 403/503/1 endpoint scrape 200.
- Mock test: tidak ada (tidak ada integrasi aktif).
- Static analysis: README, LICENSE, struktur repo, commit history, workflow.

**STATUS: BLOCKED — tidak layak digunakan untuk streaming; tidak diintegrasikan.**
