# Rencana Perbaikan Besar dan Pengembangan AnimeHub

Tanggal: 25 Desember 2026
Status: FASE 0 SELESAI DI KODE (migrasi 017 sudah disiapkan, BELUM dijalankan)
Cakupan: AnimeHub, lapisan data Supabase, dan kualitas kode platform.

## 0. Status Pelaksanaan

- Fase 0 butir 1–4: **selesai di kode**. Migrasi `20261225_017_anime_hub_library_source.sql`
  disiapkan, dan belum dijalankan di database pengguna.
- Urutan pemasangan wajib: **jalankan migrasi 017 dulu, baru deploy build baru**.
  Build baru menulis kolom `source_provider`. Kalau kolomnya belum ada, PostgREST
  membalas galat kolom tidak ditemukan dan simpan gagal.
- Fase 1 butir razia lint merah: **selesai**. `npm run lint` kini 0 error,
  19 peringatan (semuanya saran `<img>` → `next/image`).
- Fase 1 butir salah putar judul (F11): **selesai di kode**.
- Fase 2 (kebenaran pemutaran, F11 + F16): **selesai di kode**.
  - Skor sumber terverifikasi memakai judul apa adanya, tanpa varian yang
    membuang penanda musim. Ini menutup penyebab "Season 2 memutar Season 1".
  - Kandidat membawa `kind: direct | embed`; pemutar menampilkan penanda
    "Langsung" atau "Embed".
  - Pemutar menampilkan judul yang ditemukan di sumber beserta skor, dan tombol
    "Laporkan salah putar" yang mengirim ke `/api/anime-hub/reports`.
  - Peta sumber divalidasi `scripts/validate-verified-sources.mjs`; tes gagal
    bila satu URL dipakai beberapa ID tanpa penanda `shared`.
- Fase 3 (fitur pengguna, F12–F15): **selesai di kode**.
  - Status tonton Watchlist (`planned/watching/completed/dropped`) dan
    `episodes_watched` lewat aksi `status` di route library.
  - Ekspor/impor data akun: `/api/anime-hub/library/export` dan
    `/api/anime-hub/library/import` (batas 1 MB), tombol di halaman Explore.
  - Rekomendasi `GET /api/anime-hub/recommendations` memakai riwayat 90 hari
    dengan cache 10 menit per pengguna.
  - Pemutar: pintasan papan ketik, kecepatan putar tersimpan, dan PiP lewat
    `src/mini-apps/anime-hub/player/usePlayerShortcuts.ts`.
- Fase 4 (operasional, F4, F9, F17): **selesai di kode**.
  - `/admin/kesehatan` dan `GET /api/anime-hub/diagnostics` (khusus admin).
  - `RATE_LIMIT_REQUIRE_UPSTASH=1` membuat proses gagal cepat bila Upstash
    kosong, supaya hitungan batas laju berlaku sama di semua instans.
  - README memuat urutan migrasi 001–018. Semua SQL lepas dipindah ke
    `supabase/archive/`; tabel `favorites` kini punya migrasi sendiri
    (`20261225_018_favorites_table.sql`) karena sebelumnya hanya ada di berkas arsip.
### Fase 5 — Penyempurnaan setelah Fase 4 (selesai di kode)

- Koreksi judul manual dihapus: form di halaman tonton, panel moderasi admin,
  route `/api/anime-hub/title-corrections`, dan tabel `anime_title_corrections`.
  Pengenalan judul kini otomatis.
- Pencocokan judul: `normalizeSeasonMarker` dan `seasonTitleVariants` di
  `title-normalizer.ts` menyamakan `S2`, `Season 2`, `2nd Season`, dan
  `Musim 2`. Resolver memakai bentuk baku itu saat mencari dan memberi skor.
- Resume pemutar hanya memakai posisi tersimpan bila label episodenya sama,
  jadi posisi Episode 3 tidak dipakai untuk Episode 5.
- Rekomendasi pengguna baru: `buildPopularFallback` mengisi judul populer
  (cache 30 menit) bila riwayat dan genre benih kosong, termasuk untuk tamu.
- Pemantauan sumber terjadwal: `GET /api/anime-hub/source-health/check`
  dilindungi `CRON_SECRET` atau sesi admin, plus tombol di `/admin/kesehatan`.
- `docs/UJI_PEMUTARAN_20_JUDUL.md` berisi daftar 20 judul untuk uji pemutaran
  nyata di jaringan pengguna.
- Belum diverifikasi di browser: tampilan maskot, story viewer, PDF tools,
  admin Anime, kartu Watchlist baru, panel cek sumber, dan pemutar. Mesin VM
  diblokir Cloudflare untuk sumber streaming, jadi pemutaran nyata tidak bisa
  dicoba dari sini.

---

## 1. Kondisi Saat Ini (hasil pemeriksaan)

Angka ini dari pemeriksaan langsung di branch `freebuff/842303407433b35dfe2a5371`:

| Hal | Jumlah | Catatan |
| --- | --- | --- |
| File TypeScript/TSX | 262 | 48.482 baris |
| Migrasi SQL | 16 | `supabase/migrations/20261218_001` … `20261225_016` |
| File SQL lepas di `supabase/` | 5 | `security-final.sql`, `yashub-all-in-one.sql`, dll. |
| File tes | 13 (100 tes, semua lulus) | `node --test`, isinya memeriksa isi file, bukan perilaku runtime |
| Error ESLint | 15 | `npm run lint` GAGAL |
| Peringatan ESLint | 20 | Kebanyakan `<img>`, `react-hooks/set-state-in-effect` |
| Pemakaian `any` | 13 | Terpusat di `ExplorePage.tsx` dan alur pemutar |
| Provider metadata di aplikasi | 4 (`anilist`, `tenrai`, `kitsu`, `tmdb`) | |
| Provider yang diizinkan database | 2 (`anilist`, `tenrai`) | Tidak cocok — lihat F1 |
| File terbesar | `verified-sources.ts` 4.781 baris, `resolver.ts` 2.732 baris | Sulit dirawat |
| TODO / FIXME | 0 | Tidak ada catatan utang teknis di kode |

Kesimpulan singkat: fiturnya sudah banyak dan jalan, tetapi ada **satu ketidakcocokan data yang bisa membuat simpan watchlist gagal**, **pesan galat yang menyesatkan**, dan **kualitas kode yang belum bisa dijaga otomatis** (lint gagal, tes tidak menguji perilaku).

---

## 2. Temuan, Alasan, dan Solusi

Urutan P0 = harus dikerjakan dulu. P1 = cepat dan berdampak. P2 = pengembangan.

### P0 — Perbaikan yang memengaruhi kebenaran data

#### F1. Daftar provider di database tidak cocok dengan aplikasi
- **Bukti**: `types.ts` → `MetadataProvider = "anilist" | "tenrai" | "kitsu" | "tmdb"`. Migrasi 016 → `check (provider in ('anilist', 'tenrai'))`. `metadata-merge.ts` baris 361 memakai `primary.provider` dari provider mana pun, jadi judul dari Kitsu atau TMDB bisa menjadi provider utama.
- **Alasan ini penting**: menyimpan judul Kitsu/TMDB ke Watchlist akan ditolak database dengan kode `23514` (pelanggaran aturan). Pengguna hanya melihat "Gagal menyimpan data." Tanpa penjelasan.
- **Solusi**:
  1. Migrasi baru `017`: ganti aturan menjadi empat provider, atau simpan provider kanonik (`anilist`/`tenrai`) dan simpan provider asal di kolom terpisah `source_provider`.
  2. Pilihan yang saya sarankan: **kolom `source_provider`**. Kunci utama tetap `(user_id, provider, anime_id)` dengan provider kanonik. Alasannya: satu judul tidak tersimpan dua kali hanya karena sumber metadatanya berbeda.
  3. Tambah validasi payload di `api/anime-hub/library/route.ts` memakai daftar provider yang sama dengan `types.ts`, supaya tidak ada string bebas masuk.
- **Uji terima**: simpan judul dari Kitsu → baris masuk, tampil di Watchlist, tidak ada galat.

#### F2. Satu pesan galat untuk semua penyebab
- **Bukti**: `useLibrary.ts` menampilkan "Tabel database belum dijalankan" saat `!library.schemaReady`. `library-service.ts` mengembalikan `EMPTY_LIBRARY` (`schemaReady: false`) untuk semua kegagalan: jaringan putus, 500, JSON rusak, sesi kedaluwarsa.
- **Alasan**: pengguna dan kita sendiri jadi salah menduga. Kasus nyata di sesi ini: tabel sudah benar (semua `true`), tetapi pesan tetap muncul.
- **Solusi**: ganti `schemaReady: boolean` menjadi `status: "ok" | "need-login" | "not-configured" | "table-missing" | "server-error" | "offline"`, lalu tampilkan pesan sesuai status. Route mengembalikan `status` + `detail` (kode dan pesan Supabase).
- **Uji terima**: matikan jaringan → pesan "Koneksi gagal", bukan "Tabel belum dijalankan".

#### F3. Galat baca library tidak terlihat di server
- **Bukti**: `GET /api/anime-hub/library` menangkap semua galat dan membalas 500 "Kesalahan server internal" tanpa kode.
- **Solusi**: catat `code`/`message` ke log server, kirim `detail` ke klien (sudah saya tambah untuk kasus tabel hilang, belum di-commit), dan tambah penghitung galat per kode di `/api/anime-hub/source-health` atau endpoint diagnostik baru `/api/anime-hub/diagnostics` (khusus admin).
- **Uji terima**: buka endpoint diagnostik → tampil project Supabase, status tabel, dan hitungan galat.

#### F4. Folder migrasi punya dua jalur yang membingungkan
- **Bukti**: 16 migrasi berurutan, tetapi juga ada SQL lepas (`yashub-all-in-one.sql`, `security-final.sql`, `security-final-phase-3.sql`). README hanya menyebut migrasi 001–006. **Selesai**: semua SQL lepas dipindah ke `supabase/archive/`, README memuat urutan 001–018, dan tabel `favorites` kini punya migrasi `018`.
- **Alasan**: orang baru bisa menjalankan urutan yang salah, atau menjalankan `all-in-one` lalu migrasi, dan tabel jadi tidak sinkron.
- **Solusi**: satu sumber kebenaran. Tandai file lepas sebagai arsip (`supabase/archive/`), perbarui README dengan daftar 001–016, dan tambah tabel `schema_migrations` di migrasi 017 supaya status bisa diperiksa tanpa SQL Editor.
- **Uji terima**: `select * from schema_migrations` menampilkan 16 baris terpasang.

### P1 — Perbaikan cepat dan berdampak besar

#### F5. Lint gagal, jadi tidak bisa dipakai sebagai gerbang
- **Bukti**: 15 error: `react-hooks/set-state-in-effect` di `admin/anime/page.tsx:82`, `MascotSettings.tsx:41`, `StoryViewerModal.tsx:74`, `anime-hub/index.tsx:32`, `WatchPage.tsx:56`, `pdf-tools/index.tsx:112`; `react-hooks/purity` dan `refs` di `Live2DMascot.tsx`; `display-name` di `public/live2d/core/live2d.min.js`.
- **Alasan**: tanpa lint yang hijau, setiap perubahan berisiko menambah masalah baru tanpa ketahuan.
- **Solusi**: perbaiki 6 pola `setState` di efek (pindahkan ke inisialisasi state atau `useSyncExternalStore`), kecualikan `public/live2d/**` dari lint, dan jadikan `npm run lint` syarat sebelum commit.
- **Uji terima**: `npx eslint .` keluar dengan kode 0.

#### F6. Tes belum menguji perilaku
- **Bukti**: 13 file tes berisi pemeriksaan teks file (regex), bukan pemanggilan fungsi. Buktinya, penambahan bagian Watchlist/Favorit kemarin hanya bisa diperiksa dengan `tsc`, bukan tes.
- **Solusi**: tambah tes tingkat fungsi untuk `metadata-merge` (provider kanonik), `library-service` (pemetaan status), dan `isSupabaseSchemaMissingError`. Tambah tes kontrak ringan untuk route library memakai objek permintaan palsu.
- **Uji terima**: `npm test` gagal kalau F1 dikembalikan ke kondisi lama.

#### F7. `ExplorePage.tsx` terlalu besar dan berisi kode berulang
- **Bukti**: 974 baris. Tiga variasi kartu (lanjutkan tontonan, watchlist/favorit, katalog) dengan gaya berbeda. Ada `as any[]` dan `provider as any`.
- **Solusi**: pecah menjadi `ExplorePage` (pengaturan dan daftar), `SavedListSection`, `ContinueWatchingSection`, dan `AnimeCard` yang dipakai ulang. Ganti `any` dengan tipe nyata.
- **Uji terima**: `ExplorePage.tsx` di bawah 400 baris, tanpa `any`, tampilan sama.

#### F8. Gambar tidak dioptimalkan
- **Bukti**: 20 peringatan `<img>` (poster anime, avatar, maskot).
- **Alasan**: LCP lambat di ponsel, dan bandwidth tinggi untuk pengguna kuota.
- **Solusi**: pakai `next/image` untuk poster katalog, atau loader gambar bersama dengan `sizes` yang tepat. Batasi `priority` ke gambar hero saja.
- **Uji terima**: tidak ada peringatan `no-img-element` di halaman AnimeHub.

#### F9. Batas laju tidak akurat di produksi tanpa Upstash
- **Bukti**: `rate-limit.ts` jatuh ke penyimpanan memori proses. Di lingkungan serverless, tiap instans punya hitungan sendiri.
- **Solusi**: wajibkan Upstash di produksi (gagal saat build kalau kosong), atau pindahkan hitungan ke tabel Supabase dengan `on conflict do update`.
- **Uji terima**: dua instans berbeda tetap berbagi satu hitungan.

#### F10. Rate limit dan validasi belum seragam di semua route
- **Bukti**: `enforceRateLimit` dipakai di sebagian route saja. 112 pemanggilan `fetch` tersebar, hanya 22 memakai batas waktu (`AbortSignal.timeout`).
- **Solusi**: satu modul `fetchJson` bersama dengan batas waktu 8 detik, percobaan ulang 1 kali untuk 5xx, dan penanganan galat seragam.
- **Uji terima**: satu titik perubahan bisa menaikkan batas waktu semua panggilan keluar.

### P2 — Upgrade dan pengembangan fitur

Diambil dari `docs/SARAN_PENGEMBANGAN_300.md` dan `docs/ANIMEHUB_WATCH_IMPROVEMENT_DESIGN.md`, disaring ke yang paling berdampak untuk AnimeHub.

#### F11. Rancangan tonton yang belum dikerjakan
- **Bukti**: `docs/ANIMEHUB_WATCH_IMPROVEMENT_DESIGN.md` berstatus "RANCANGAN". Isinya: anime salah tayang karena `VERIFIED_SOURCE_MAP` memetakan banyak ID ke URL yang sama, ambang kemiripan judul 0.55 terlalu longgar, dan tidak ada penanda "sumber embed mengandung iklan".
- **Alasan**: ini keluhan inti pengguna (judul salah putar), bukan sekadar fitur baru.
- **Solusi**:
  1. Tampilkan `matchedTitle` dan sumbernya di pemutar, supaya salah cocok langsung terlihat.
  2. Naikkan ambang kemiripan judul ke 0.75 untuk jalur pencarian, dan wajibkan kecocokan tahun atau episode untuk jalur indeks.
  3. Pisahkan label sumber: `direct` (MP4/HLS) vs `embed`, dengan peringatan iklan hanya pada `embed`.
  4. Tambah tombol "Laporkan salah putar" yang mengirim ke `/api/anime-hub/reports` (route sudah ada).
- **Uji terima**: laporan salah putar masuk dan bisa dilihat di admin.

#### F12. Status tonton di Watchlist
- **Bukti**: tabel `anime_hub_watchlist` hanya punya `created_at`. Saran #61 belum ada.
- **Solusi**: migrasi 017 menambah kolom `status` (`planned`, `watching`, `completed`, `dropped`) dan `episodes_watched`. UI: pilihan status di kartu Watchlist.
- **Alasan**: watchlist tanpa status hanya jadi daftar mati. Ini langkah paling wajar setelah F1 dan F2 selesai.

#### F13. Ekspor dan impor data pengguna
- **Alasan**: pengguna tidak mau kehilangan data kalau akun bermasalah, dan ini juga cara aman pindah perangkat.
- **Solusi**: `/api/anime-hub/library/export` (JSON) dan `/api/anime-hub/library/import` dengan validasi ketat dan batas 1 MB. Tombol di halaman Watchlist.
- **Uji terima**: ekspor lalu impor mengembalikan jumlah baris yang sama.

#### F14. Rekomendasi berbasis riwayat sendiri
- **Bukti**: `PersonalRecommendations` sudah ada, tetapi memakai statistik populer, belum memakai `anime_hub_history` pengguna.
- **Solusi**: hitung genre yang paling sering ditonton dari riwayat 90 hari, lalu urutkan kandidat dari `/api/anime-hub/recommendations`. Cache hasil 10 menit per pengguna.

#### F15. Pemutar: pintasan, kecepatan, dan PiP
- **Bukti**: saran #85–#88 belum ada; `AnimePlayer.tsx` 1.302 baris.
- **Solusi**: satu modul `usePlayerShortcuts` (spasi, ←/→, F, M), simpan kecepatan per pengguna di `localStorage` kunci `anime-hub:player:v1`, dan tombol PiP lewat `requestPictureInPicture`.
- **Uji terima**: kecepatan tetap sama setelah muat ulang halaman.

#### F16. Peta sumber terverifikasi perlu dirawat, bukan ditambah
- **Bukti**: `verified-sources.ts` 4.781 baris berisi peta tangan. Dokumen desain mencatat banyak ID memetakan ke URL yang sama.
- **Alasan**: file ini yang membuat judul salah tayang, dan makin besar makin sulit diperiksa.
- **Solusi**: pindahkan peta ke data JSON + skrip validasi yang menolak satu URL dipakai lebih dari satu ID tanpa penanda `shared: true`. Jalankan validasi di `npm test`.
- **Uji terima**: entri bentrok muncul sebagai kegagalan tes, bukan bug di produksi.

#### F17. Halaman status dan diagnostik
- **Alasan**: sesi ini kehilangan banyak waktu karena tidak ada cara melihat "apakah aplikasi memakai project Supabase yang sama".
- **Solusi**: `/admin/kesehatan` menampilkan: project Supabase yang aktif, tiga tabel data pengguna, hitungan galat 24 jam, latensi metadata, dan kondisi sumber streaming. Endpoint `/api/anime-hub/diagnostics` khusus admin.

---

## 3. Rencana Kerja Bertahap

### Fase 0 — Menutup masalah data (target 1–2 hari)
1. Migrasi `017` : `source_provider`, aturan provider 4 nilai, `schema_migrations`, kolom `status` watchlist (F1, F4, F12 sebagian).
2. Validasi payload library dengan daftar provider bersama (F1).
3. Status library bertipe (`status` union) + pesan UI sesuai penyebab (F2, F3).
4. Tes: simpan provider kitsu, tes pemetaan status.

**Selesai bila**: simpan judul Kitsu berhasil, pesan galat sesuai penyebab, `npm test` lulus.

### Fase 1 — Kembalikan gerbang kualitas (2–3 hari)
1. Perbaiki 15 error ESLint, kecualikan `public/live2d` (F5).
2. Pecah `ExplorePage` dan hapus `any` (F7).
3. Satu modul `fetchJson` bersama (F10).
4. `next/image` untuk poster (F8).
5. Tes fungsi untuk `metadata-merge` dan `library-service` (F6).

**Selesai bila**: `npm run lint` = 0, `npx tsc --noEmit` = 0, `npm test` hijau.

### Fase 2 — Kebenaran pemutaran (3–5 hari)
1. Kerjakan F11: `matchedTitle`, ambang kemiripan, label `direct`/`embed`.
2. Skrip validasi peta sumber + JSON (F16).
3. Tombol "Laporkan salah putar" tersambung ke laporan admin.

**Selesai bila**: minimal 20 judul uji tidak lagi salah putar, dan laporan masuk.

### Fase 3 — Fitur pengguna (4–6 hari)
1. Status tonton penuh di Watchlist (F12).
2. Ekspor/impor (F13).
3. Rekomendasi dari riwayat (F14).
4. Pemutar: pintasan, kecepatan, PiP (F15).

### Fase 4 — Operasional (2–3 hari)
1. Halaman `/admin/kesehatan` + `/api/anime-hub/diagnostics` (F17).
2. Rate limit terpusat wajib Upstash (F9).
3. Perbarui README migrasi 001–017 dan arsipkan SQL lepas (F4).

---

## 4. Risiko dan Cara Menjaga

| Risiko | Kenapa | Penjagaan |
| --- | --- | --- |
| Migrasi 017 merusak baris lama | Ada baris dengan provider lama | Jalankan di project uji dulu, cadangkan tabel, semua perintah idempoten |
| Ubah bentuk respons library | UI lama bisa rusak | Kirim `status` di samping `schemaReady` selama satu rilis |
| `next/image` memperlambat build | Optimasi gambar butuh server | Uji build produksi, batasi domain poster di `next.config` |
| Perbaikan lint mengubah perilaku maskot | Ada `purity`/`refs` | Uji manual di halaman maskot sebelum lanjut |

---

## 5. Tidak Dikerjakan (sengaja)

- Self-host server streaming. Pengguna sudah menolak.
- Sumber ilegal baru. Kebijakan proyek: hanya sumber yang sudah dikonfigurasi di `sources-config.ts`.
- Pekerjaan yang tidak berhubungan dengan AnimeHub dan kualitas platform (mini-app lain), kecuali perbaikan lint yang menyeluruh.

---

## 6. Langkah Berikutnya

Mulai dari Fase 0. Dua hal perlu keputusan pengguna lebih dulu:

1. **F1**: pakai kolom `source_provider` (saran saya) atau perluas aturan provider menjadi empat nilai?
2. **Fase 0 nomor 1**: boleh saya siapkan migrasi 017 tanpa menjalankannya, seperti migrasi 016 sebelumnya?
