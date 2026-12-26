# Rencana Rebuild AnimeHub (Legal-Only)

Dibuat setelah penghapusan total kode AnimeHub lama. Tujuan: bangun ulang
dari nol dengan sumber yang sah secara hukum.

## 1. Prinsip

- Hanya sumber legal: domain publik, Creative Commons, dan kanal YouTube resmi (dengan cek embeddable + region).
- Tidak ada scraping situs pihak ketiga (Otakudesu, Samehadaku, dll.).
- Metadata boleh dari katalog publik (AniList, Kitsu, TMDB, MAL).
- Stream harus dapat diverifikasi lisensinya sebelum ditampilkan.

## 2. Sumber video yang diizinkan

Catatan riset 26 Des 2026: YouTube resmi DIPAKAI (keputusan pengguna).
Sumber legal terbagi dua kelompok.

### A. Bisa di-embed (pemutar sendiri)

| Sumber | Perkiraan judul | Catatan |
|---|---|---|
| Kanal YouTube resmi (IFrame embed) | ~688 seri (AS) / 1.000+ (global) | Cek embeddable + region; AnimeSphere Dec 2026 |
| Wikimedia Commons (kategori Anime videos) | ~101 file | API videoinfo untuk URL turunan; wajib atribusi |
| Internet Archive (PD terverifikasi) | ~10-30 judul | Hanya pra-1930 + item dengan lisensi nyata; verifikasi manual |
| Sol Levante (Netflix Open Content) | 1 film pendek | CC BY 4.0; contoh pola atribusi |

Total A: ~800 (AS) / 1.000+ (global) judul yang bisa diputar di app.

### Subtitle Indonesia (sub indo)

| Sumber | Perkiraan judul | Sub indo |
|---|---|---|
| Muse Indonesia | ~398-429 proyek (DB Tontonan) | Ya, semua |
| Ani-One Indonesia | ~256-296 proyek (DB Tontonan) | Ya, sebagian |
| Roxxy Hub (playlist lengkap) | 452 show / 8.595 eps (gabungan) | 391 sub indo, 61 dub indo |
| Atashin'chi Official | 1 show | Ya |
| GundamInfo / Animelog / TV Tokyo | Tidak pasti | Belum terverifikasi |

Total sub indo legal: ~450-700 judul unik. Jauh di bawah 1.000.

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

Total streaming legal di app: ~800 (AS) / 1.000+ (global).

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
  ├─ YouTube (Data API v3, IFrame embed, embeddable + region check)
  ├─ Wikimedia Commons (videoinfo derivatives) [embed]
  └─ Internet Archive (metadata + embed, hanya terverifikasi) [embed]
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
- Adapter YouTube (Data API v3, embeddable check) [embed].
- Adapter Wikimedia Commons (videoinfo) [embed].
- Adapter Internet Archive (metadata + embed), hanya item terverifikasi [embed].

### Fase 3 — Player & atribusi (2-3 hari)
- Player: IFrame YouTube + HTML5 untuk Commons/Archive.
- Tampilkan atribusi lisensi di bawah player.
- Auto-failover antar sumber yang legal.

### Fase 4 — Verifikasi & uji (2-3 hari)
- Uji 20 judul PD/CC nyata.
- Dokumentasikan hasil.
- Pastikan tidak ada salah putar.

## 6. Risiko

- Dengan YouTube resmi: ~800 judul (AS) / 1.000+ (global) bisa diputar di app. Tanpa YouTube: ~100-150.
- Sumber B (Tubi, RetroCrush, dll.) tidak di-embed; hanya katalog metadata.
- Internet Archive lisensi tidak dapat dipercaya tanpa verifikasi manual.
- AniList/Kitsu bisa rate-limit; perlu cache.
- Target streaming di app: 1.000 judul (global, dengan gating region).
- Target streaming sub indo: ~450-700 judul (Muse Indonesia + Ani-One Indonesia).
- Target katalog metadata: 2.000 judul.

## 7. Yang tidak dilakukan

- Tidak menambah sumber ilegal.
- Tidak scraping.
- Tidak menjanjikan lebih dari yang bisa diverifikasi.

## 8. Kriteria selesai MVP

- Mini-app AnimeHub muncul di registry.
- Metadata tampil untuk minimal 2.000 judul (dari anime-offline-database/AniList, disaring TV series, diurut popularitas).
- Minimal 1.000 judul dapat diputar dari sumber legal (YouTube resmi + Commons/Archive), dengan gating region.
- Sub indo: ~450-700 judul (Muse Indonesia + Ani-One Indonesia).
- Sisanya menampilkan pesan jujur "tidak tersedia".
- Atribusi lisensi tampil untuk setiap video yang di-embed.
- Tes dan build lulus.