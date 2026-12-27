# Laporan Playable-First AnimeHub

Tanggal: 2026-12-27

## Ringkasan

Implementasi playable-first sudah masuk ke kode, migrasi, dan tes. Semua jalur
publik kini membaca hanya katalog yang dipublikasikan, terverifikasi, aman,
dan memiliki jumlah episode playable lebih dari nol.

Database Supabase tidak dikonfigurasi di lingkungan ini. Karena itu angka akhir
`mapped`, `verified`, dan `published` **belum dapat diukur dari database**,
dan backfill produksi belum dijalankan. Laporan ini memisahkan hasil nyata yang
terukur dari proyeksi.

## A. Uji kelayakan nyata (100 judul)

Sumber inventaris aktif: AnimeSail 5.434, Otakudesu 1.886, Oploverz 452.
Total inventaris mentah: **7.772 judul**. Sampling deterministik dan merata,
bukan dipilih berdasarkan judul yang mudah dicocokkan.

| Sumber | Sampel | Cocok MAL ketat | Terverifikasi | Pass rate |
|---|---:|---:|---:|---:|
| AnimeSail | 34 | 22 | 21 | 61,8% |
| Otakudesu | 33 | 2 | 0 | 0% |
| Oploverz | 33 | 15 | 15 | 45,5% |
| **Total** | **100** | **39** | **36** | **36%** |

Alasan kegagalan:

- AnimeSail: 7 judul tidak cocok ketat, 1 stream tidak tersedia, 2 ambigu, 3 dewasa.
- Otakudesu: 29 judul tidak cocok ketat, 2 stream tidak tersedia, 1 ambigu, 1 dewasa.
- Oploverz: 13 judul tidak cocok ketat, 4 ambigu, 1 dewasa.

Detail per judul ada di
[anime-playable-feasibility-2026-12-27.json](anime-playable-feasibility-2026-12-27.json)
dan ringkasannya di
[anime-playable-feasibility-2026-12-27.md](anime-playable-feasibility-2026-12-27.md).

Kelayakan berdasarkan sampel (proyeksi, **bukan** hasil backfill):

- AnimeSail: 61,8% × 5.434 ≈ 3.358
- Otakudesu: 0% × 1.886 = 0
- Oploverz: 45,5% × 452 ≈ 206
- Proyeksi kasar: ≈ **3.564 judul** (masih dalam target 1.500–4.000).

Angka proyeksi tidak boleh dijadikan bukti selesai. Kriteria playability tidak
diturunkan. Otakudesu perlu perbaikan judul inventaris karena judul dari slug
sering terpotong/berupa singkatan; ini peluang pekerjaan berikutnya, bukan
alasan melonggarkan pencocokan.

## B–H. Perubahan yang diterapkan

- Migrasi `20270101_025_anime_playable_first.sql`: kolom publikasi/playability,
  tabel inventaris, cursor sync, indeks, RLS, dan promosi transisi agar katalog
  lama tidak kosong saat deploy. Hanya mapping lama yang benar-benar resolved
  dan punya episode > 0 yang dipromosikan.
- Alur backfill: inventaris -> pencocokan ketat (AniList lebih dulu, Jikan
  fallback) -> detail episode -> verifikasi episode pertama/terakhir -> simpan
  mapping -> publikasikan -> metadata tidak dapat membatalkan judul terverifikasi.
- Backfill dan sinkronisasi inventaris ber-cursor, idempoten, retryable, hanya
  lewat admin/cron; tidak ada crawl massal di request pengguna.
- Semua query publik (`catalog`, pencarian, rekomendasi, library, detail)
  memfilter `is_published`, `playability_status = verified`, `is_safe`, dan
  `playable_episode_count > 0`. Total diambil dari `count` database.
- `CATALOG_SEED_TARGET` diubah dari 5.000 menjadi 0 sehingga seed metadata tidak
  mempublikasikan judul.
- Detail hanya menampilkan mapping sumber yang resolved dan pemetaan YouTube
  resmi yang resolved. Pengguna hanya melihat label “Sumber Cadangan”.
- Stream yang tidak lagi dapat diverifikasi menurunkan judul dari publik bila
  tidak ada sumber lain; laporan cakupan tersedia di endpoint admin.
- `vercel.json`: cron playable sekali sehari pukul 03:30 UTC, dibatasi
  `CRON_SECRET`. Vercel Hobby menolak cron yang berjalan lebih dari sekali
  per hari; untuk backfill awal yang cepat, jalankan endpoint/admin atau CLI
  secara manual berulang. Paket Pro atau scheduler eksternal diperlukan jika
  verifikasi otomatis ingin berjalan lebih sering.

## Bukti filter publik

Audit SQL ada di [anime-playable-audit.sql](../scripts/anime-playable-audit.sql).
Di database produksi, query pertama harus menghasilkan
`without_verified_evidence = 0`. Query kedua harus menghasilkan
`unverified_published = 0` dan `zero_episode_published = 0`.

```sql
-- Semua baris publik harus memiliki bukti mapping resolved.
```

Semua jalur baca yang dipakai beranda, katalog, pencarian, rekomendasi, dan
detail memakai filter yang sama. Ini juga dikunci oleh tes regresi.

## Bukti teknis

- TypeScript: `npx tsc --noEmit` bersih.
- Tes: 82 lulus, 0 gagal.
- Lint diperiksa sebelum commit.
- Endpoint cron/admin dilindungi dan tercatat di audit log.

## Langkah yang belum dapat dijalankan di sini

1. Terapkan migrasi 025 ke database produksi.
2. Deploy kode.
3. Panggil sinkronisasi inventaris (admin `POST /api/admin/anime/playable`
   action `sync-inventory` atau cron pertama).
4. Jalankan backfill berulang sampai cursor selesai.
5. Jalankan audit SQL dan endpoint laporan cakupan untuk mengisi angka final.

Tanpa kredensial Supabase, langkah di atas tidak dapat dilakukan dari lingkungan
ini, sehingga klaim “1.500 judul sudah tayang” belum bisa dibuat.
