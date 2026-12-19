# AnimeHub Implementation Report

Tanggal: 2026-12-19
Status: **PARTIAL** — semua fungsi inti sudah diimplementasikan dan lolos build/test, tetapi katalog streaming resmi masih **kosong** karena belum ada playlist/video YouTube resmi yang diverifikasi. Skema database pengguna juga baru berupa usulan SQL dan belum dijalankan.

---

## 1. Ringkasan Implementasi

AnimeHub adalah MiniApp Yas-Hub di `src/mini-apps/anime-hub/` yang terdaftar di MiniApp Registry (`id: "anime-hub"`, kategori `Media`, route `/apps/anime-hub`). Fitur yang berjalan:

- Katalog metadata anime dari AniList GraphQL (utama) dan Jikan REST v4 (cadangan).
- Cache `localStorage` dengan TTL 6–12 jam (default 8 jam), aman terhadap SSR, JSON rusak, dan storage yang diblokir.
- Pencarian dengan debounce 450 ms, filter genre, status (ongoing/completed), tahun, dan pagination.
- Halaman Jelajah (hero trending, trending, populer, rilis terbaru), Detail, dan Tonton dengan navigasi internal MiniApp.
- Katalog streaming resmi `PLAYABLE_CATALOG` dengan validasi ID YouTube dan status `verified`/`pending`/`unavailable`. Katalog saat ini kosong; semua judul menampilkan "Belum Tersedia untuk Streaming".
- Pemutar YouTube IFrame API (playlist dan video tunggal) dengan dynamic load, cleanup, batas auto-next, dan pesan error.
- API `/api/anime-hub/library` untuk Watchlist, Favorit, dan riwayat tontonan berbasis sesi Supabase + RLS. Mengembalikan `schemaReady: false` bila tabel belum ada.

## 2. Arsitektur Aktual

Mengikuti pola MiniApp Yas-Hub yang sudah ada:

- `src/mini-apps/registry.ts` — entri `anime-hub` (sumber kebenaran metadata).
- `src/mini-apps/entry-points.tsx` — memetakan `"anime-hub"` ke `AnimeHubWrapper`.
- `src/mini-apps/anime-hub/MiniAppWrapper.tsx` — `next/dynamic(..., { ssr: false, loading: MiniAppLoading })`.
- `src/mini-apps/anime-hub/index.tsx` — state view internal: `explore` → `detail` → `watch`.
- `src/mini-apps/anime-hub/pages/` — `ExplorePage`, `AnimeDetailPage`, `WatchPage`.
- `src/mini-apps/anime-hub/components/` — `AnimeCard`, `AnimeSearch`, `AnimeFilters`, `AnimeSkeleton`, `EpisodeList`, `AnimePlayer`.
- `src/mini-apps/anime-hub/providers/` — adapter metadata dan loader YouTube.
- `src/mini-apps/anime-hub/services/` — `metadata-service.ts` (cache + dedup + fallback), `library-service.ts`.
- `src/mini-apps/anime-hub/hooks/` — `useDebouncedValue.ts`, `useLibrary.ts`.
- `src/mini-apps/anime-hub/catalog/playable-catalog.ts` — katalog sumber resmi.
- `src/mini-apps/anime-hub/utils/` — `cache.ts`, `validation.ts`.
- `src/app/api/anime-hub/library/route.ts` — endpoint data pengguna.
- `supabase/anime-hub-user-data.proposed.sql` — usulan skema (tidak dijalankan).

Halaman `/apps/[slug]` yang sudah ada tetap dipakai. Tidak ada layout, theme system, atau routing global yang diubah. MiniApp memakai token `--yh-*` sehingga mengikuti tema Yas-Hub.

## 3. File yang Dibuat

| File | Isi |
| --- | --- |
| `src/mini-apps/anime-hub/MiniAppWrapper.tsx` | Lazy wrapper dengan `MiniAppLoading`. |
| `src/mini-apps/anime-hub/index.tsx` | Komponen utama dan navigasi internal. |
| `src/mini-apps/anime-hub/manifest.ts` | Cermin manifest metadata MiniApp. |
| `src/mini-apps/anime-hub/types.ts` | Tipe Anime, AnimeDetail, PlayableAnime, LibraryItem, dll. |
| `src/mini-apps/anime-hub/catalog/playable-catalog.ts` | `PLAYABLE_CATALOG` (kosong), referensi kanal resmi, helper status streaming. |
| `src/mini-apps/anime-hub/components/AnimeCard.tsx` | Kartu poster dengan badge streaming. |
| `src/mini-apps/anime-hub/components/AnimePlayer.tsx` | Pemutar YouTube IFrame (playlist/video tunggal, kontrol, error, cleanup). |
| `src/mini-apps/anime-hub/components/EpisodeList.tsx` | Daftar episode dari playlist player (`getPlaylist()`). |
| `src/mini-apps/anime-hub/components/AnimeFilters.tsx` | Filter genre, status, tahun, reset. |
| `src/mini-apps/anime-hub/components/AnimeSearch.tsx` | Input pencarian dengan tombol hapus. |
| `src/mini-apps/anime-hub/components/AnimeSkeleton.tsx` | Skeleton grid dan detail. |
| `src/mini-apps/anime-hub/pages/ExplorePage.tsx` | Hero, trending, populer, rilis terbaru, pencarian + filter + pagination. |
| `src/mini-apps/anime-hub/pages/AnimeDetailPage.tsx` | Detail, sinopsis, sumber streaming, watchlist/favorit, rekomendasi. |
| `src/mini-apps/anime-hub/pages/WatchPage.tsx` | Player, info, daftar episode, tombol episode berikutnya, rekomendasi. |
| `src/mini-apps/anime-hub/providers/metadata/anilist.ts` | Adapter GraphQL AniList. |
| `src/mini-apps/anime-hub/providers/metadata/jikan.ts` | Adapter REST Jikan v4. |
| `src/mini-apps/anime-hub/providers/video/youtube-player.ts` | Loader IFrame API, tipe, konstanta state/error, `buildPlayerVars`. |
| `src/mini-apps/anime-hub/services/metadata-service.ts` | Cache + dedup in-flight + fallback AniList→Jikan. |
| `src/mini-apps/anime-hub/services/library-service.ts` | Klien `/api/anime-hub/library`. |
| `src/mini-apps/anime-hub/hooks/useDebouncedValue.ts` | Debounce nilai. |
| `src/mini-apps/anime-hub/hooks/useLibrary.ts` | State Watchlist/Favorit/Riwayat untuk pengguna login. |
| `src/mini-apps/anime-hub/utils/cache.ts` | Cache localStorage ber-TTL. |
| `src/mini-apps/anime-hub/utils/validation.ts` | Validasi ID video/playlist/kanal dan entri katalog. |
| `src/app/api/anime-hub/library/route.ts` | GET/POST data pengguna (auth + rate limit + validasi). |
| `supabase/anime-hub-user-data.proposed.sql` | Usulan tabel + RLS (belum dijalankan). |
| `tests/anime-hub.test.mjs` | 12 unit/static test untuk cache, validasi, katalog, adapter, player helper, registry, API/SQL. |

## 4. File yang Diubah

| File | Perubahan |
| --- | --- |
| `src/mini-apps/registry.ts` | Menambah entri `anime-hub` (`implemented`, `active`, kategori `Media`). |
| `src/mini-apps/entry-points.tsx` | Import `AnimeHubWrapper` dan daftarkan `"anime-hub"`. |
| `ANIMEHUB_IMPLEMENTATION_REPORT.md` | Laporan ini. |

Tidak ada perubahan pada `.env`, Google OAuth, database, atau dependency.

## 5. Sumber Metadata

- **AniList GraphQL** (`https://graphql.anilist.co`): pencarian, filter genre/status/tahun, trending, populer, rilis terbaru, detail, studio, dan rekomendasi. Tidak perlu API key. Request memakai timeout 12 detik.
- **Jikan REST v4** (`https://api.jikan.moe/v4`): cadangan saat AniList gagal untuk daftar/pencarian, dan sumber utama bila provider anime adalah `jikan`. Jikan tidak dapat dipakai sebagai fallback detail berdasarkan ID AniList karena ID-nya berbeda (MyAnimeList id).
- Keterbatasan Jikan: genre tidak difilter (butuh ID genre MAL), filter tahun hanya untuk top anime dengan `start_date`, dan rate limit publik ketat.
- Metadata tidak pernah dianggap sumber video. Semua field kosong ditangani (`undefined` / teks fallback).

## 6. Cara Kerja Cache

- Modul: `src/mini-apps/anime-hub/utils/cache.ts`.
- Prefix kunci: `animehub:meta:v1:`.
- Envelope: `{ expiresAt, savedAt, data }`.
- TTL default 8 jam; dapat diatur 6–12 jam lewat `setCacheTtlHours` (disimpan di kunci `animehub:cache-ttl-hours`). Nilai di luar rentang di-clamp.
- Sebelum memakai data, `readCache` memeriksa `expiresAt`. Entri kedaluwarsa dihapus dan dianggap miss.
- JSON rusak atau bentuk tidak dikenal dihapus lalu dianggap miss.
- Bila `localStorage` tidak tersedia (SSR, mode privat, diblokir), cache menjadi no-op dan aplikasi tetap berjalan dengan request langsung.
- Request identik yang sedang berjalan di-dedupe lewat `Map` in-flight di `metadata-service.ts`.
- Tidak ada data sensitif yang disimpan di cache.

## 7. Cara Kerja Streaming YouTube

- `youtube-player.ts` memuat `https://www.youtube.com/iframe_api` hanya saat `AnimePlayer` mount di halaman Tonton. Halaman Jelajah dan Detail tidak memuat skrip YouTube.
- Satu instance `YT.Player` dibuat per sumber (`playlist:<id>` atau `video:<id>`). Callback disimpan di ref agar re-render tidak menginisialisasi ulang. Efek cleanup memanggil `destroy()` dan mengosongkan kontainer.
- Playlist memakai `playerVars: { listType: "playlist", list: playlistId, rel: 0, origin: window.location.origin }`. Video tunggal memakai `videoId`.
- Kontrol: play, pause, sebelumnya/berikutnya (bila playlist), mute, volume, fullscreen, muat ulang. Rasio 16:9.
- Daftar episode diambil dari `player.getPlaylist()`; tidak ada judul episode karangan. Judul episode butuh YouTube Data API, jadi hanya nomor urut yang ditampilkan.
- Error `onError`: kode 2, 5, 100, 101, 150 dipetakan ke pesan. Bila playlist dan masih ada episode berikutnya, pemutar mencoba `nextVideo()` maksimal 2 kali (`MAX_AUTO_NEXT_ATTEMPTS`). Bila tetap gagal, status menjadi tidak tersedia. Tidak ada upaya melewati pembatasan wilayah, usia, atau embed, dan tidak ada pengunduhan atau penghapusan iklan. Iklan YouTube dapat tetap muncul.
- Progres tontonan dikirim ke riwayat paling sering sekali per 60 detik dan hanya untuk pengguna login dengan skema siap.
- `rel=0` mencegah rekomendasi dari kanal lain tetapi tidak menjamin bebas iklan.

## 8. Cara Menambah Playlist Resmi

1. Buka kanal resmi pemegang lisensi (misalnya Muse Indonesia atau Ani-One Asia) dan verifikasi judul, playlist/video, bahasa, serta wilayah yang diizinkan.
2. Salin ID playlist (awalan `PL`/`UU`/`LL`/`OL`/`FL`) atau ID video (11 karakter).
3. Tambahkan objek ke array di `PLAYABLE_CATALOG` (`src/mini-apps/anime-hub/catalog/playable-catalog.ts`):

```ts
{
  animeId: 21,
  provider: "anilist",
  providerAnimeId: 21,
  playlistId: "PL...", // atau videoId: "XXXXXXXXXXX"
  channelName: "Muse Indonesia",
  channelUrl: "https://www.youtube.com/@MuseIndonesia",
  language: "id",
  region: ["ID"],
  verifiedAt: "2026-12-19T00:00:00Z",
  verificationStatus: "verified",
}
```

4. Pastikan `animeId` sama dengan `providerAnimeId` (validasi katalog menandai ketidaksesuaian).
5. Jalankan `node --test tests/anime-hub.test.mjs` dan `npx tsc --noEmit`.
6. Jangan mengisi `verificationStatus: "verified"` tanpa `verifiedAt`, `language`, dan ID yang valid.

## 9. Keterbatasan Embedding dan Wilayah

- Video dapat diblokir oleh pemilik (embed disabled) atau oleh wilayah pengguna. AnimeHub tidak melewati blokir tersebut.
- `onError` kode 101/150 sering muncul untuk video yang dibatasi wilayah atau embed. Auto-next hanya berlaku di playlist dan dibatasi 2 percobaan.
- Ketersediaan kanal dan playlist dapat berubah sewaktu-waktu. `verifiedAt` harus diperbarui saat verifikasi ulang.
- Tidak ada YouTube Data API key, sehingga judul episode dan status ketersediaan wilayah per episode tidak dapat diambil otomatis.
- Perilaku pemutar belum diuji di browser nyata (lihat bagian 11).

## 10. Status Supabase

- Endpoint `/api/anime-hub/library` sudah ada dan memakai sesi pengguna (`createClient` server), rate limit `USER_MUTATION_RATE_LIMIT`, validasi input ketat, dan menolak field sensitif.
- Tabel yang dibutuhkan: `anime_hub_watchlist`, `anime_hub_favorites`, `anime_hub_history`.
- Usulan SQL ada di `supabase/anime-hub-user-data.proposed.sql`: primary key gabungan `(user_id, provider, anime_id)`, FK ke `auth.users(id)`, `ENABLE` + `FORCE ROW LEVEL SECURITY`, `REVOKE ALL` untuk anon/public, policy hanya `auth.uid() = user_id`, tanpa bypass admin.
- File usulan **tidak** diletakkan di `supabase/migrations/` dan **tidak dijalankan**.
- Sampai SQL dijalankan, UI menampilkan pesan bahwa tabel belum tersedia dan tidak menyimpan data pengguna ke `localStorage`.

## 11. Hasil Testing

Semua perintah dijalankan di environment ini pada 2026-12-19.

| Pemeriksaan | Hasil | Jenis |
| --- | --- | --- |
| `npx tsc --noEmit` | Lulus (exit 0) | Typecheck |
| `npm run lint` | Lulus (exit 0, hanya 8 warning `<img>` lama di file stories; AnimeHub 0 error/0 warning) | Lint |
| `npm run build` | Lulus (exit 0, termasuk TypeScript build) | Build |
| `node --test tests/core.test.mjs tests/anime-hub.test.mjs` | 27 lulus, 0 gagal | Unit + static source test |
| `tests/anime-hub.test.mjs` | 12 lulus | Unit (cache, validasi, mapping adapter, helper player) + static source |

Cakupan test AnimeHub:
- Unit: TTL cache default 8 jam, clamp 6–12, expiry, JSON rusak, storage error, SSR tanpa storage.
- Unit: validasi ID video/playlist/kanal, status verified/pending/invalid, duplikat katalog.
- Unit: mapping metadata AniList dan Jikan, termasuk field kosong.
- Unit: `buildPlayerVars`, pesan error YouTube, loader menolak saat SSR.
- Static source: registrasi registry/entry-points/manifest, katalog kosong, cleanup player dan batas auto-next, route API memakai sesi pengguna, SQL usulan memiliki FORCE RLS dan policy `auth.uid() = user_id`.

Yang **belum** diuji:
- Integration test dengan jaringan nyata ke AniList, Jikan, dan YouTube.
- Manual browser test pemutaran YouTube (playlist/video tunggal, auto-next, fullscreen, error wilayah).
- Pengujian API Supabase dan RLS di database nyata (tabel belum ada).
- Mock test tidak membuktikan video YouTube benar-benar dapat diputar.

## 12. Masalah yang Belum Diselesaikan

1. `PLAYABLE_CATALOG` kosong: belum ada playlist/video resmi yang diverifikasi, sehingga halaman Tonton belum dapat dibuka dari UI dan pemutar belum diuji dengan video nyata.
2. Tabel Supabase belum dibuat; Watchlist, Favorit, dan riwayat belum dapat disimpan.
3. Judul episode playlist tidak tersedia tanpa YouTube Data API.
4. Filter genre/tahun pada fallback Jikan terbatas.
5. `next build` menampilkan peringatan retry font/telemetry (sudah ada sebelumnya), tidak memengaruhi hasil build.

## 13. Risiko Teknis

- Perubahan ID/embed video di kanal resmi dapat membuat sumber tidak dapat diputar; perlu verifikasi berkala.
- AniList dan Jikan adalah API publik gratis tanpa SLA; dapat throttle atau berubah.
- Poster dimuat langsung dari CDN AniList/MyAnimeList tanpa optimasi `next/image` (agar tidak mengubah `remotePatterns`), sehingga lebih berat di koneksi lambat.
- `region` pada katalog hanyalah catatan; tidak ada pemblokiran berbasis lokasi pengguna.
- Route API baru menambah satu endpoint; rate limit memakai mekanisme yang sudah ada.

## 14. Rekomendasi Langkah Berikutnya

1. Verifikasi manual beberapa playlist resmi (misalnya Muse Indonesia untuk wilayah ID) dan isi `PLAYABLE_CATALOG` dengan bukti verifikasi.
2. Tinjau lalu jalankan `supabase/anime-hub-user-data.proposed.sql` atas izin pemilik project; setelah itu uji Watchlist/Favorit/riwayat dengan akun nyata.
3. Uji pemutar di browser desktop dan mobile, termasuk error embed/wilayah dan perilaku auto-next.
4. Pertimbangkan pengaturan TTL cache di UI pengaturan (fungsi `setCacheTtlHours` sudah tersedia).
5. Jika diperlukan judul episode, pertimbangkan YouTube Data API dengan kuota gratis dan API key di environment server.

```

```

```

```
