# ANIMEHUB IMPLEMENTATION REPORT

Tanggal verifikasi: 2026-12-19
Lingkungan: sandbox Linux (Node v24.22.1, npm 11.19.1), bukan jaringan Indonesia.

**STATUS: PARTIAL**

Alasan: metadata AniList dan keberadaan 11 playlist resmi Muse Indonesia sudah diverifikasi dengan request asli, tetapi pemutaran video belum dapat dibuktikan dari sandbox karena YouTube membatasi video ini hanya untuk wilayah Indonesia. Jikan tidak dapat dihubungi dari sandbox. Wajik tidak tersedia sebagai API publik dan memakai scraper situs tidak resmi. Tabel data pengguna belum dijalankan (menunggu izin).

---

## 1. AUDIT PROJECT

- Framework: Next.js 16.4.6 (App Router), React 19.3.1, TypeScript 6.0.3, Tailwind CSS v4.
- MiniApp: `src/mini-apps/registry.ts`, `entry-points.tsx`, `dynamic-registry.ts`, `manifest.ts`. AnimeHub sudah terdaftar dengan slug `anime-hub`, entryPoint `AnimeHubWrapper`; status Admin tidak diubah.
- Sebelum perubahan, `PLAYABLE_CATALOG` kosong sehingga tidak ada judul yang bisa ditonton, dan Explore menampilkan seluruh anime AniList/Jikan walau tanpa streaming.
- Pola yang dipakai ulang: cache localStorage `animehub:meta:v1:*` (TTL 6–12 jam, default 8 jam), API route `src/app/api/anime-hub/library/route.ts` dengan `supabase.auth.getUser()` + RLS, SQL usulan `supabase/anime-hub-user-data.proposed.sql` (tidak dijalankan).
- Tidak ada dependensi npm baru. Tidak ada `.env`, OAuth, tema global, atau migration yang diubah.

## 2. WAJIK API VERIFICATION — BLOCKED

- Repository: `https://github.com/wajik45/wajik-anime-api`.
- Wajik adalah server Express self-hosted (port 3001). `src/configs/app.config.ts` hanya berisi `PORT` dan `sourceUrl`; tidak ada base URL publik.
- Route yang benar-benar ada di repo:
  - `/otakudesu/{home,schedule,anime,ongoing,completed,genre,search,anime/:animeId,episode/:episodeId,server/:serverId}`
  - `/kuramanime/{home,anime,schedule,properties/:propertyType,anime/:animeId/:animeSlug,episode/:animeId/:animeSlug/:episodeId}`
  - `/oploverz/{home,schedule,anime,anime/:animeId,episode/:episodeId,search}`
- Sumber: scraper situs tidak resmi (otakudesu, kuramanime, oploverz) yang domainnya sering berubah. Sumber video berupa iframe eksternal tanpa bukti lisensi/embed.
- Keputusan: tidak dipakai untuk metadata maupun streaming. Adapter batas provider ditambahkan di `providers/metadata/wajik.ts` dan selalu mengembalikan `WajikUnavailableError`. Tidak ada API pengganti palsu.

## 3. METADATA PROVIDER

| Provider | Status | Bukti |
|---|---|---|
| AniList GraphQL (`https://graphql.anilist.co`) | IMPLEMENTED AND VERIFIED | Request `POST` asli berhasil, query `SEARCH_QUERY`, `DETAIL_QUERY`, dan `CATALOG_QUERY` dipakai apa adanya. |
| Jikan v4 (`https://api.jikan.moe/v4`) | IMPLEMENTED BUT NOT VERIFIED | Adapter ada dan mapping diuji unit; request asli dari sandbox timeout (HTTP 000) setelah 25 detik. |
| Wajik | BLOCKED | Lihat bagian 2. |

Perbaikan provider:
- Skor Jikan (0–10) dinormalisasi ke skala 0–100 (`Math.round(score * 10)`) sehingga detail tidak lagi menampilkan `9/100`.
- Entitas HTML pada sinopsis AniList (`&quot;`, `&amp;`, numerik) didekode.
- `popularity` AniList dipetakan untuk urutan Populer.
- Cache daftar memakai kunci per provider (`...:anilist` / `...:jikan`) agar hasil fallback Jikan tidak dianggap data AniList.

## 4. REAL DATA VERIFICATION

Contoh response asli AniList (2026-12-19, query katalog dengan 11 ID):

```
180136 | Tsuihou Sareta Tensei Juukishi wa Game Chishiki de Musou Suru | The Exiled Heavy Knight Knows How to Game the System | 2026 | RELEASING | score 68 | pop 83262
186742 | Toaru Anbu no ITEM | A Certain Dark Item | 2026 | RELEASING | score 66 | pop 20055
187402 | Tensei shita Dai Seijo wa, Seijo de Aru Koto wo Hita Kakusu | A Tale of the Secret Saint | 2026 | RELEASING | score 69 | pop 23237
182205 | Tensei Shitara Slime Datta Ken 4th Season Part 1 & 2 | That Time I Got Reincarnated as a Slime Season 4 | 2026 | FINISHED | score 83 | pop 152997
129898 | Sekai Saikou no Ansatsusha, Isekai Kizoku ni Tensei suru | The World's Finest Assassin... | 2021 | FINISHED | score 72 | pop 213571
8937   | Toaru Majutsu no Index II | A Certain Magical Index II | 2010 | FINISHED | score 72 | pop 105073
183231 | Rilakkuma | RILAKKUMA | 2026 | RELEASING | score 65 | pop 1893
4654   | Toaru Majutsu no Index | A Certain Magical Index | 2008 | FINISHED | score 70 | pop 196324
100185 | Toaru Majutsu no Index III | A Certain Magical Index III | 2018 | FINISHED | score 66 | pop 76114
6213   | Toaru Kagaku no Railgun | A Certain Scientific Railgun | 2009 | FINISHED | score 75 | pop 158437
16049  | Toaru Kagaku no Railgun S | A Certain Scientific Railgun S | 2013 | FINISHED | score 79 | pop 98111
```

- Jumlah item: 11, semua punya judul, poster, genre, status, skor, dan popularitas asli. Tidak ada data anime buatan.
- Jikan: `HTTP 000` (timeout) untuk `/anime?q=Frieren&limit=1&sfw=true`; tidak ada fallback palsu.
- Explore sekarang hanya menampilkan katalog ini. Pencarian/filter (judul, genre, tahun, status) dijalankan lokal di atas katalog; tab Trending (urutan `TRENDING_DESC` AniList), Populer (popularitas AniList), Sedang Tayang, Selesai, dan Baru Ditambahkan (tanggal verifikasi).

## 5. PLAYABLE CATALOG — IMPLEMENTED AND VERIFIED (keberadaan sumber)

File: `src/mini-apps/anime-hub/catalog/playable-catalog.ts`.

Aturan baru:
- Hanya entri `verificationStatus: "verified"` dengan `playlistId` valid, `licenseVerification: "verified"`, `embeddingStatus: "allowed"`, `language`, dan `verifiedAt` yang boleh masuk katalog.
- Validator (`utils/validation.ts`) menolak entri verified tanpa field tersebut.
- Katalog berisi 11 anime, semuanya memakai playlist resmi kanal **Muse Indonesia** (`https://www.youtube.com/@MuseIndonesia`) dengan `region: ["ID"]`, `language: "id"` (Takarir Indonesia).

## 6. OFFICIAL VIDEO SOURCE VERIFICATION

Metode: `GET https://www.youtube.com/oembed?url=https://www.youtube.com/playlist?list=<ID>&format=json`. Playlist valid → HTTP 200 dengan `author_name: "Muse Indonesia"` dan `author_url: "/@MuseIndonesia"`. Playlist palsu (`PLaaaa...`) → HTTP 400. Playlist juga ditautkan dari deskripsi video resmi Muse Indonesia (RSS channel `UCxxnxya_32jcKj4yN1_kD7A` / Innertube player).

| AniList ID | Judul AniList | Playlist ID | Judul playlist (oEmbed) |
|---|---|---|---|
| 180136 | Tsuihou Sareta Tensei Juukishi... | `PLPanbgyToztbWhdmVP8yU_0qG27x6iX43` | Kesatria Kelas Berat Tereinkarnasi yang Diasingkan [Takarir Indonesia] |
| 182205 | Tensei Shitara Slime Datta Ken 4th Season | `PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG` | (Tensura) Bereinkarnasi Malah Menjadi Slime [Takarir Indonesia] |
| 183231 | Rilakkuma | `PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2` | Rilakkuma [Takarir Indonesia] |
| 4654 | Toaru Majutsu no Index | `PLPanbgyToztZEmovyH76p5rW4_-D2cGK0` | A Certain Magical Index [Takarir Indonesia] |
| 8937 | Toaru Majutsu no Index II | `PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe` | A Certain Magical Index II [Takarir Indonesia] |
| 100185 | Toaru Majutsu no Index III | `PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog` | A Certain Magical Index III [Takarir Indonesia] |
| 6213 | Toaru Kagaku no Railgun | `PLPanbgyToztZC46EV_N7yorBU3yNkP_yx` | A Certain Scientific Railgun [Takarir Indonesia] |
| 16049 | Toaru Kagaku no Railgun S | `PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi` | A Certain Scientific Railgun S [Takarir Indonesia] |
| 186742 | Toaru Anbu no ITEM | `PLe0J1xBsqrvQ` | A Certain Item of Dark Side [Takarir Indonesia] |
| 129898 | Sekai Saikou no Ansatsusha... | `PLPanbgyToztb9yKUoPxMyV207MpGzwYfh` | Pembunuh Terhebat di Dunia Reinkarnasi Menjadi Bangsawan Dunia lain [Takarir Indonesia] |
| 187402 | Tensei shita Dai Seijo... | `PLOp4VKjM-d10` | Reinkarnasi Santa Agung yang Menyembunyikan Jati Dirinya Sebagai Santa [Takarir Indonesia] |

Bukti pembatasan wilayah: Innertube player (`youtubei/v1/player`, WEB, `gl: ID`) untuk video resmi Muse Indonesia mengembalikan `playabilityStatus.status: "UNPLAYABLE"` dengan pesan `"Uploader belum membuat video ini tersedia di negara Anda."` Halaman playlist dari sandbox juga menyembunyikan video tidak tersedia. Artinya video kemungkinan hanya tersedia untuk wilayah Indonesia; **pemutaran nyata belum terverifikasi**.

Playlist resmi lain yang terverifikasi tetapi sengaja TIDAK dimasukkan karena pemetaan musim ambigu atau tidak ada playlist: Doraemon [Bahasa Indonesia] (`PLNa7zQqHz9Uc`), The Detective Is Already Dead (`PLPanbgyToztY4q1nOfOTjngbaQhwLZOgk`), video Pernikahan Kunang-kunang (tidak ada tautan playlist di deskripsi), dan semua playlist non-anime Muse (Interview, Mabar, Freetalk, Nonton bareng).

## 7. YOUTUBE PLAYER — IMPLEMENTED BUT NOT VERIFIED (runtime)

- `providers/video/youtube-player.ts`: loader lazy `https://www.youtube.com/iframe_api`, sekali muat, reset untuk test, error code 2/5/100/101/150.
- `components/AnimePlayer.tsx`: YouTube IFrame Player API, dukungan playlist dan video tunggal, play/pause, volume/mute, fullscreen, next/previous, `playVideoAt`, status, loading, error, rasio 16:9, cleanup `destroy()`, `origin: window.location.origin`, batas auto-next 2 kali.
- Tidak ada modifikasi/unduhan/penyimpanan ulang video. Iklan YouTube tetap muncul.
- Label Watch diubah menjadi "Video ke-N (playlist)" agar tidak menebak nomor/judul episode. Daftar video berasal dari `getPlaylist()` milik player.

## 8. UI IMPLEMENTATION — IMPLEMENTED BUT NOT VERIFIED (belum dilihat di browser)

- Explore: hero trending dari katalog terverifikasi, tab kategori, pencarian debounce 450 ms, filter genre/tahun/status lokal, skeleton, error state + tombol Coba Lagi yang menyebut sumber AniList, empty state jujur.
- Detail: metadata asli, perbaikan skor `/100`, info sumber streaming (kanal, bahasa, wilayah, status embed, judul playlist, tanggal verifikasi), tombol Tonton hanya untuk entri verified. Rekomendasi terkait difilter ke judul yang juga punya streaming terverifikasi.
- Watch: player, info kanal, bahasa, wilayah, daftar video playlist, kembali ke detail.
- Sumber daya UI tidak diubah, tema global dipakai apa adanya.

Catatan: build sukses dan lint sukses, tetapi tampilan belum dibuka/diperiksa di browser.

## 9. SUPABASE INTEGRATION — IMPLEMENTED BUT NOT VERIFIED

- Route `src/app/api/anime-hub/library/route.ts` memakai `supabase.auth.getUser()`, tanpa service role, menangani schema missing.
- Watchlist, Favorit, Riwayat, dan progress detik dari player sudah terhubung ke route tersebut.
- `supabase/anime-hub-user-data.proposed.sql` berisi tabel `anime_hub_watchlist`, `anime_hub_favorites`, `anime_hub_history` dengan RLS `auth.uid() = user_id`, FORCE RLS, dan REVOKE ALL. Migration TIDAK dijalankan. Karena tabel belum ada, fitur akun belum terverifikasi end-to-end.

## 10. MINIAPP REGISTRY — IMPLEMENTED AND VERIFIED (test statis + build)

- Entri `anime-hub` tetap di registry statis, entry point, dan manifest; status Admin tidak diubah.
- `npm run build` sukses sehingga integrasi registry tetap valid.

## 11. TEST RESULTS

| Pemeriksaan | Status | Hasil |
|---|---|---|
| `npx tsc --noEmit` | PASS | exit 0 |
| `npm run lint` | PASS | 0 error, 8 warning lama (`@next/next/no-img-element` di file lain/AnimeHub) |
| `npm run build` | PASS | exit 0 |
| `node --test tests/anime-hub.test.mjs tests/core.test.mjs` | PASS | 27/27 lulus (12 test AnimeHub + 15 test core) |
| Request asli AniList | PASS | 11 item katalog + search/detail berhasil |
| Request asli YouTube oEmbed | PASS | 11 playlist HTTP 200, author Muse Indonesia; playlist palsu HTTP 400 |
| Request asli Jikan | FAIL | timeout HTTP 000 dari sandbox |
| Pemutaran video nyata | NOT TESTED | YouTube membatasi video untuk region Indonesia; sandbox di luar Indonesia |
| Wajik API | NOT TESTED / BLOCKED | Tidak ada endpoint publik; self-hosted scraper situs tidak resmi |

Test mocking/statis di atas bukan bukti API streaming dapat diputar di browser pengguna.

## 12. FILES CREATED

- `src/mini-apps/anime-hub/providers/metadata/wajik.ts`
- `ANIMEHUB_IMPLEMENTATION_REPORT.md`

## 13. FILES MODIFIED

- `src/mini-apps/anime-hub/types.ts`
- `src/mini-apps/anime-hub/catalog/playable-catalog.ts`
- `src/mini-apps/anime-hub/utils/validation.ts`
- `src/mini-apps/anime-hub/providers/metadata/anilist.ts`
- `src/mini-apps/anime-hub/providers/metadata/jikan.ts`
- `src/mini-apps/anime-hub/services/metadata-service.ts`
- `src/mini-apps/anime-hub/pages/ExplorePage.tsx`
- `src/mini-apps/anime-hub/pages/AnimeDetailPage.tsx`
- `src/mini-apps/anime-hub/pages/WatchPage.tsx`
- `src/mini-apps/anime-hub/components/EpisodeList.tsx`
- `tests/anime-hub.test.mjs`

## 14. KNOWN ISSUES

1. Pemutaran di Indonesia belum diuji karena sandbox berada di luar wilayah yang diizinkan YouTube; pemutar baru terbukti lewat build, unit test, dan kode.
2. Jumlah episode pada playlist tidak dapat ditampilkan sebagai daftar bernomor episode tanpa YouTube Data API; Watch memakai urutan playlist dari player.
3. Halaman playlist tidak dapat di-scrape dari sandbox untuk menghitung jumlah video (YouTube menyembunyikan video yang dibatasi wilayah).
4. Jikan tidak dapat dihubungi dari sandbox; fallback Jikan belum terbukti bekerja end-to-end. Jika AniList gagal, katalog menampilkan error state dengan tombol Coba Lagi.
5. Tabel Supabase pengguna belum dibuat; fitur akun belum aktif sampai migration disetujui dan dijalankan.
6. Katalog hanya berisi 11 judul Muse Indonesia berlisensi yang playlist-nya terverifikasi. Judul metadata lain sengaja tidak ditampilkan.
7. Status AnimeHub di laporan ini PARTIAL, bukan COMPLETE, karena bukti pemutaran nyata belum ada.

## 15. NEXT STEPS

1. Uji pemutaran dari jaringan Indonesia (browser) untuk minimal satu playlist, misalnya `PLPanbgyToztbWhdmVP8yU_0qG27x6iX43`, dan catat hasilnya.
2. Tambah playlist resmi Muse Indonesia/Ani-One Asia lain setelah verifikasi oEmbed + pencocokan metadata yang tidak ambigu.
3. Setujui dan jalankan `supabase/anime-hub-user-data.proposed.sql` untuk mengaktifkan watchlist/favorit/riwayat.
4. Uji ulang Jikan dari jaringan yang dapat menjangkaunya, atau tetap andalkan AniList sebagai sumber katalog.
5. Bila ingin dukungan Wajik di masa depan, gunakan hanya setelah ada sumber berlisensi dan persetujuan legal.
