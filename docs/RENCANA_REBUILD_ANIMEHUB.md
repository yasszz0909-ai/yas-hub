# Rencana Rebuild AnimeHub (Legal-Only)

Dibuat setelah penghapusan total kode AnimeHub lama. Tujuan: bangun ulang
dari nol dengan sumber yang sah secara hukum.

## 1. Prinsip

- Hanya sumber legal: domain publik dan Creative Commons. YouTube resmi tidak dipakai.
- Tidak ada scraping situs pihak ketiga (Otakudesu, Samehadaku, dll.).
- Metadata boleh dari katalog publik (AniList, Kitsu, TMDB, MAL).
- Stream harus dapat diverifikasi lisensinya sebelum ditampilkan.

## 2. Sumber video yang diizinkan

Catatan riset 26 Des 2026: YouTube resmi TIDAK dipakai (permintaan pengguna).
Sumber legal non-YouTube terbagi dua kelompok.

### A. Bisa di-embed (pemutar sendiri) — sangat kecil

| Sumber | Perkiraan judul | Catatan |
|---|---|---|
| Wikimedia Commons (kategori Anime videos) | ~101 file (kebanyakan pendek/sangat tua) | API videoinfo untuk URL turunan; wajib atribusi |
| Internet Archive (PD terverifikasi) | ~10-30 judul | Hanya pra-1930 + item dengan lisensi nyata; verifikasi manual |
| Sol Levante (Netflix Open Content) | 1 film pendek | CC BY 4.0; contoh pola atribusi |

Total A: sekitar 100-150 judul yang benar-benar bisa diputar di app.

### B. Hanya tautan keluar (tidak bisa di-embed) — lebih besar

| Sumber | Perkiraan judul unik | Catatan |
|---|---|---|
| Tubi | ~500+ | AVOD; katalog berputar; tidak ada angka resmi |
| RetroCrush | ~200+ | Klasik; "lebih dari 200 seri dan fitur" |
| Pluto TV | ~20-40 on-demand + kanal linear | FAST; judul on-demand terbatas |
| Hoopla | ~70 | Perlu kartu perpustakaan; katalog beda-beda |
| Kanopy | ~10-30 | Perpustakaan/universitas; katalog beda-beda |
| AsianCrush | ~13-31 | Campuran Asia; anime bukan fokus |
| CONtv Anime | ~24 seri | Klasik/kultus |

Total B: sekitar 800-900 judul unik yang bisa ditautkan (setelah hapus duplikat).

Total legal non-YouTube (A+B): sekitar 900-1.000 judul. Jauh di bawah 3.000.

Dengan YouTube resmi (tidak dipakai): tambah ~688 seri (AnimeSphere, Des 2026).

## 3. Sumber metadata

- AniList (GraphQL) — judul, sinopsis, genre, cover, jumlah episode.
- Kitsu (JSON:API) — metadata tambahan.
- TMDB — gambar dan data film/TV.
- MyAnimeList via Jikan — cadangan.

Metadata hanya untuk tampilan. Tidak ada file video dari sumber ini.

## 4. Arsitektur baru

```
Browser
  └─ Player (HTML5 video)
       └─ Stream URL dari resolver
Metadata API (AniList/Kitsu/TMDB)
Stream Resolver
  ├─ Wikimedia Commons (videoinfo derivatives) [embed]
  └─ Internet Archive (metadata + embed, hanya terverifikasi) [embed]

Tautan keluar (bukan embed) ke Tubi/RetroCrush/Pluto/Hoopla/Kanopy/
AsianCrush/CONtv disimpan sebagai "where to watch" per judul.
```

- Resolver mengembalikan satu URL yang siap diputar + atribusi lisensi.
- Cache 10 menit per judul.
- Jika tidak ada sumber legal, tampilkan pesan jujur "tidak tersedia", bukan salah putar.

## 5. Fase

### Fase 0 — Fondasi (1-2 hari)
- Buat folder `src/mini-apps/anime-hub` baru dengan manifest kosong.
- Buat `src/lib/anime-stream/` baru: types, resolver skeleton.
- Tambah migrasi sudah dibuat (019 drop tabel lama).
- Tes minimal: registry discovery.

### Fase 1 — Metadata (2-3 hari)
- Integrasi AniList GraphQL di server route `/api/anime/metadata`.
- Tampilan daftar anime + detail di mini-app.

### Fase 2 — Sumber video legal (3-5 hari)
- Adapter Wikimedia Commons (videoinfo) [embed].
- Adapter Internet Archive (metadata + embed), hanya item terverifikasi [embed].
- Tabel tautan keluar per judul ke Tubi/RetroCrush/Pluto/Hoopla/Kanopy/AsianCrush/CONtv (bukan embed).

### Fase 3 — Player & atribusi (2-3 hari)
- Player HTML5 untuk Commons/Archive.
- Tampilkan atribusi lisensi di bawah player.
- Auto-failover antar sumber yang legal.

### Fase 4 — Verifikasi & uji (2-3 hari)
- Uji 20 judul PD/CC nyata.
- Dokumentasikan hasil.
- Pastikan tidak ada salah putar.

## 6. Risiko

- Katalog legal non-YouTube jauh di bawah target 3.000: ~900-1.000 judul, dan hanya ~100-150 yang bisa di-embed.
- Sumber B (Tubi, RetroCrush, dll.) tidak bisa di-embed di app; hanya tautan keluar.
- Internet Archive lisensi tidak dapat dipercaya tanpa verifikasi manual.
- AniList/Kitsu bisa rate-limit; perlu cache.
- Target minimal 2.000 dipahami sebagai katalog metadata dengan tautan legal (gratis+berbayar), bukan 2.000 judul yang bisa diputar. Pemutaran gratis di app tetap ~100-150 judul.

## 7. Yang tidak dilakukan

- Tidak menambah sumber ilegal.
- Tidak scraping.
- Tidak menjanjikan katalog besar.

## 8. Kriteria selesai MVP

- Mini-app AnimeHub muncul di registry.
- Metadata tampil untuk minimal 2.000 judul (dari anime-offline-database/AniList, disaring TV series, diurut popularitas).
- Minimal 20 judul dapat diputar dari sumber legal yang di-embed (Commons/Archive).
- Sisanya menampilkan tautan keluar ke layanan legal (Tubi, RetroCrush, dll.) atau pesan jujur "tidak tersedia".
- Atribusi lisensi tampil untuk setiap video yang di-embed.
- Tes dan build lulus.