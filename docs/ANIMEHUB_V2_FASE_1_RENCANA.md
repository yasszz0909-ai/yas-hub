# Rencana Implementasi AnimeHub v2 - Fase 1

Status: rencana, 27 Desember 2026.

Fase 1 adalah fondasi. Tujuannya membuktikan bahwa data dari Otakudesu dapat
disimpan, diverifikasi, dan diputar 100% sesuai metadata sebelum empat sumber
dan 2.000 judul dikerjakan.

Dokumen pendamping: [ANIMEHUB_V2_RENCANA.md](ANIMEHUB_V2_RENCANA.md).

## 1. Sasaran fase

- Skema database AnimeHub v2 yang baru setelah migrasi 027.
- Satu adapter lengkap: Otakudesu.
- Pipeline: ambil data, normalisasi, simpan, verifikasi episode/stream, lalu
  publikasi bersyarat.
- Pemutar uji di MiniApp untuk sampel 50-100 judul.
- Seed awal dapat dijalankan tanpa panel admin.
- Perawatan tanpa CRON: tick pasca-respons yang aman dan terbatas.

Fase 1 belum membuka katalog publik penuh. Katalog baru dibuka setelah laporan
pilot menunjukkan tidak ada judul tampil dengan episode yang belum terverifikasi.
Oploverz, Samehadaku, dan Kuronime masuk Fase 2.

## 2. Status judul dan aturan publikasi

Sumber memberi status `upcoming`, `ongoing`, atau `completed`. Status publik
dihitung dari fakta yang tersimpan, bukan dimasukkan manual:

```text
HIDDEN        belum lolos metadata/verifikasi
COMING_SOON   upcoming, metadata & poster valid, tidak ada player
PLAYABLE      semua episode yang dipublikasikan lolos verifikasi
```

Aturan:

- Coming soon tampil sebagai poster. Tidak ada tombol putar, URL stream, atau
  episode. Boleh ada halaman detail metadata. Tidak dihitung ke target.
- Saat sumber sudah menyatakan judul tayang, label coming soon dicabut. Jika
  episode pertamanya belum lolos verifikasi, judul sementara berstatus
  `HIDDEN`, bukan tetap berlabel coming soon.
- Ongoing dihitung ke target bila seluruh episode yang sudah tayang dan
  dipublikasikan lolos verifikasi.
- Completed dihitung bila seluruh episode dalam metadata tersedia dan lolos.
- Saat sumber menambah episode baru, episode itu masuk antrean verifikasi dan
  tidak muncul ke publik sampai lolos. Snapshot publik tetap cocok dengan daftar
  episode yang tampil.
- Bila episode yang sudah tampil kemudian gagal verifikasi, judul ditahan
  sampai pulih.
- Jumlah target dihitung dari status `PLAYABLE`, bukan jumlah baris di tabel.
- Judul tanpa poster valid atau metadata wajib tetap `HIDDEN`.

Konsekuensi yang disengaja: anime yang baru saja merilis episode atau sedang
berpindah status dapat sempat tidak tampil sampai verifikasi selesai. Ini lebih
baik daripada menampilkan tombol putar yang tidak berfungsi.

## 3. Skema database

Nama tabel final ditetapkan di migrasi. Bentuk yang direncanakan:

| Tabel | Kolom penting | Aturan |
| --- | --- | --- |
| `anime` | `id`, `slug`, `title`, `poster_url`, `synopsis`, `year`, `type`, `source_status`, `total_episodes`, `publication_status`, `primary_source`, temporal fields | `slug` unik; status publik tidak boleh `PLAYABLE` tanpa metadata lengkap. |
| `anime_source` | `id`, `anime_id`, `source`, `source_id`, `source_url`, `is_primary`, `last_seen_at`, `last_error` | Unik pada (`source`, `source_id`); satu judul hanya punya satu sumber metadata utama. |
| `anime_episode` | `id`, `anime_id`, `number`, `kind`, `title`, `verification_status`, `verified_at`, `next_check_at` | Unik pada (`anime_id`, `kind`, `number`); nomor reguler tidak boleh bolong saat dipublikasikan. |
| `anime_stream` | `id`, `episode_id`, `source`, `media_type`, `resolver`, `source_url`, `media_url`, `verification_status`, `verified_at`, `valid_until`, `last_error` | URL hasil resolve dan header upstream tidak keluar ke klien. |
| `anime_sync_state` | `source`, `cursor`, `lease_owner`, `lease_until`, `next_run_at`, `health`, `backoff_until` | Lease atomik; satu sumber hanya diproses satu worker. |
| `anime_sync_run` | `id`, `source`, `started_at`, `finished_at`, `processed`, `failed` | Catatan operasional tanpa antarmuka admin. |

Keputusan data:

- Satu judul memakai satu sumber metadata utama. Pencocokan antarsumber hanya
  dilakukan jika judul, tahun, tipe, dan jumlah episode cocok setelah
  normalisasi. Kalau ragu, pisahkan.
- Episode reguler dan spesial dibedakan lewat `kind`. Total episode metadata
  mengacu pada episode reguler.
- Metadata publik dihitung dari snapshot terverifikasi; bukan menyalin mentah
  data sumber yang belum benar-benar bisa diputar.
- RLS: akses anon ditutup untuk tabel penulisan dan tabel internal. Pembacaan
  publik lewat API server YAS Hub dengan service role di server saja. Kunci
  service role tidak boleh masuk bundel klien.

## 4. Kontrak adapter

Setiap adapter harus menyediakan operasi berikut:

```ts
discover(cursor)             // daftar judul, halaman berikutnya
fetchAnime(sourceId)         // metadata sumber
fetchEpisodes(sourceId)      // episode + referensi halaman episode
resolveStreams(episodeRef)   // hasil raw, bukan URL siap tampil ke klien
healthCheck()                // status sumber untuk backoff
```

Aturan adapter:

- Validasi bentuk respons sebelum menulis. Respons parsial tidak boleh menimpa
  data baik yang sudah ada.
- Permintaan satu sumber berurutan, jeda minimum 1,5 detik, exponential
  backoff, dan hormati `Retry-After`.
- Jangan mencoba menembus Cloudflare/captcha. Tandai sumber tidak sehat.
- Pertahankan cursor, `ETag`, dan `Last-Modified` bila sumber menyediakannya.
- Simpan bukti verifikasi dan error terakhir. Jangan menelan error tanpa jejak.
- Adapter Otakudesu memakai slug sumber apa adanya, misalnya
  `1piece-sub-indo`, bukan slug karangan.
- Resolver Kuronime harus membuktikan alur kunci halamannya di Fase 2. Jangan
  mengaktifkan sumber hanya karena halaman episode bisa diambil.

## 5. Verifikasi stream

Gerbang media yang harus dilalui:

- MP4/media langsung: status 200/206, jenis konten media, dan data video
  benar-benar dapat diambil.
- HLS: manifest valid dan memiliki segmen yang dapat diambil, bukan HTML,
  iklan, atau halaman error.
- Halaman embed saja tidak cukup. Token video harus di-resolve menjadi media.
- Untuk episode yang ditampilkan, minimal satu stream harus lulus.
- Validitas URL yang bergantung token disimpan bersama waktu kedaluwarsa.
  URL kedaluwarsa ditolak dan masuk antrean resolusi ulang.

Jadwal pemeriksaan awal:

- episode selesai: ulang berkala, contoh 7 hari;
- episode ongoing: lebih rapat, contoh 24 jam;
- stream gagal: retry backoff 15 menit, 1 jam, 6 jam, lalu karantina;
- sumber ditandai sakit: tunda, jangan membanjiri.

Nilai akhir TTL ditentukan setelah pilot berdasarkan stabilitas sumber.

## 6. Tick tanpa CRON

Tick dijalankan setelah respons publik selesai, bukan di depan pengunjung:

1. Halaman/API MiniApp memanggil pemeriksaan `next_run_at`.
2. Jika waktunya, worker mengambil lease atomik di database.
3. Worker mengerjakan sejumlah kecil pekerjaan: satu halaman katalog, beberapa
   resolusi stream, atau beberapa verifikasi.
4. Worker menyimpan cursor, hasil, dan `next_run_at`, lalu melepas lease.
5. Bila tidak ada trafik, tidak ada tick. Ini perilaku yang diterima.

Batas awal usulan: satu sumber tidak boleh diproses lebih cepat dari jendela
minimum, dan satu tick tidak boleh mengejar seluruh katalog. Tidak ada admin
yang memicu sinkronisasi. Seed awal 1.000 judul dijalankan sebagai skrip lokal
sekali jalan dengan batas rate yang sama.

## 7. MiniApp dan API

- Slot MiniApp: `anime-hub`, rute `/apps/anime-hub`.
- Manifest sementara memakai `implementationStatus: "planned"` sampai pilot
  lulus. Setelah lulus diubah menjadi implementasi aktif.
- API server hanya mengirim data siap tampil:
  - daftar katalog;
  - detail judul;
  - endpoint pemutar untuk episode yang sudah terverifikasi.
- Endpoint pemutar memeriksa validitas verifikasi sebelum mengembalikan media.
  Identitas dan URL sumber tidak dikirim ke klien.
- Coming soon tidak memiliki endpoint pemutar yang dapat dipanggil.
- UI memakai komponen YAS Hub; jangan memakai ulang CSS `.ah-*` yang sudah
  dihapus.
- Tidak ada panel admin AnimeHub.

## 8. Urutan kerja Fase 1

1. Kunci schema database, constraint status publik, index pencarian, dan RLS.
2. Buat tipe data bersama dan adapter Otakudesu.
3. Implementasikan ingestion idempoten + deteksi perubahan.
4. Implementasikan antrean verifikasi dan aturan publikasi.
5. Tambahkan tick tanpa CRON dengan lease.
6. Tambahkan API baca dan MiniApp minimal: daftar, detail, pemutar.
7. Jalankan seed pilot 50-100 judul dan periksa manual di browser.
8. Perbaiki kegagalan sampai laporan pilot bersih.

## 9. Gerbang lulus Fase 1

- Semua judul pilot yang tampil lolos metadata dan seluruh episodenya lulus
  verifikasi.
- Coming soon tidak memiliki tautan pemutar.
- Ongoing kehilangan akses putar secara benar bila episode yang tampil gagal.
- Judul tidak hilang hanya karena sumber sedang lambat, tetapi tidak pernah
  menampilkan episode yang belum terverifikasi.
- Tick tidak berjalan ganda saat dua permintaan datang bersamaan.
- Tidak ada URL atau nama sumber pada UI publik.
- Unit test, typecheck, lint, dan build lulus.
- Laporan pilot menyebut jumlah judul, episode, stream, dan kegagalan secara
  terbuka.

## 10. Di luar Fase 1

- Oploverz, Samehadaku, dan Kuronime.
- Pencapaian 1.000 dan 2.000 judul.
- Optimasi kualitas video dan pilihan sumber cadangan.
- Fitur akun, riwayat tontonan, dan favorit AnimeHub.

Fase 2 baru dimulai setelah gerbang Fase 1 lulus.
