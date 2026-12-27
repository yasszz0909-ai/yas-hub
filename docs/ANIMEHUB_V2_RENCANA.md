# Rencana Rebuild AnimeHub v2

Status: riset dan perencanaan, direvisi 27 Desember 2026.

Database AnimeHub v1 sudah dibersihkan dengan migrasi
`20270101_027_drop_animehub.sql`. Dokumen ini merangkum keputusan sebelum
implementasi; belum ada kode AnimeHub baru yang ditulis.

## 1. Tujuan dan batasan final

Membangun ulang katalog anime Sub Indo dengan database sebagai sumber baca
tunggal untuk publik, dan mengambil data secara otomatis dari sumber streaming
yang sudah dikenal **tanpa YouTube**.

Batasan yang sudah dikunci:

- Hanya anime **Sub Indo**. Konten dewasa dikecualikan.
- Tidak ada campur tangan admin dalam alur katalog: tidak ada panel, tombol
  sinkronisasi, atau persetujuan manual.
- Sebisa mungkin **tanpa CRON**. Tidak ada ketergantungan pada penjadwal
  platform.
- Rute publik dibungkus sebagai **MiniApp** YAS Hub.
- Target rilis pertama: **1.000 anime** yang lolos semua gerbang kualitas.
- Target akhir: **2.000 anime** yang lolos semua gerbang kualitas.
- Anime **ongoing ikut dihitung** ke target selama semua episode yang sudah
  tayang terverifikasi dan lolos gerbang.
- Anime **coming soon ditampilkan sebagai poster** dengan metadata yang tervalidasi,
  tanpa tautan stream dan tanpa pemutar. Judul coming soon tidak dihitung ke
  target 1.000/2.000 sampai tayang dan lolos gerbang.
- Publik hanya melihat anime yang **semua episode tersedia** (menurut metadata
  dan sumber) sudah terverifikasi dapat diputar. Tidak ada kartu berisi stream
  tebakan atau episode setengah jadi.
- Empat sumber streaming: Otakudesu, Oploverz, Samehadaku, dan Kuronime.
  AniSail diganti Kuronime; penggantian ini sudah disetujui.

## 2. Hasil riset sumber

| Sumber | Cara akses | Temuan | Catatan |
| --- | --- | --- | --- |
| Otakudesu | API JSON tidak resmi | Daftar, detail, dan episode dapat dimuat. Alur pernah dipakai di versi lama. | Slug hasil pencarian harus dipakai apa adanya; contoh benar: `1piece-sub-indo`. |
| Oploverz | API JSON tidak resmi | Inventaris, detail, dan episode tersedia. | Episode mengembalikan token video Blogger yang harus di-resolve sebelum diverifikasi. |
| Samehadaku | HTML situs | `samehadaku.li` merespons normal; halaman title dapat dimuat. | Tidak ada API publik yang dipakai. Perlu parser HTML yang tahan perubahan markup. |
| Kuronime | HTML + data halaman | Pengganti AniSail yang sudah disetujui. Kuronime.net mengarah ke Kuronime.sbs. Sitemap, katalog, detail, dan halaman episode Sub Indo dapat diakses. | Endpoint stream membutuhkan kunci halaman. Resolusi stream belum diuji end-to-end; pengujian ini masuk fase pilot. |

Kandidat yang ditolak sementara:

- **AniSail**: dihapus dari daftar karena pernah mengembalikan HTTP 403 dari
  lingkungan Vercel.
- **Kuramanime**: API publik yang dicoba terkena Cloudflare; route pada API
  bersama mengembalikan 404.
- **Anoboy**: domain yang dicoba sudah tidak dapat di-resolve.
- **NontonAnime**: situsnya hidup, tetapi API publiknya mengembalikan katalog
  kosong saat pengujian.

Yang belum dibuktikan pada tahap riset ini: pemutaran end-to-end untuk keempat
adapter dan hasil verifikasi stream Kuronime. Pembuktian itu bagian dari fase
pilot, bukan asumsi.

## 3. Arsitektur

Komponen:

1. **Adapter sumber** - kode per sumber untuk membaca daftar, detail, episode,
   dan stream mentah (dan menyelesaikan embed bila perlu).
2. **Sinkronisasi** - mengambil data secara bertahap, menormalkan, lalu menulis
   ke database.
3. **Verifikasi** - memastikan stream benar-benar menyajikan media, bukan
   sekadar halaman HTTP 200.
4. **Gerbang publikasi** - hanya judul dengan cakupan episode penuh yang
   terverifikasi yang boleh tampil.
5. **Penyimpanan** - Supabase sebagai katalog dan antrean pekerjaan.
6. **MiniApp publik** - hanya membaca database dan endpoint pemutar milik
   aplikasi sendiri.

Alur:

```text
permintaan halaman publik
        |
        v
MiniApp -> database -> pemutar
        |
        +-- setelah respons terkirim: cek apakah tick perawatan sudah waktunya
                                |
                                v
                        lease di database
                                |
                adapter -> normalisasi -> deduplikasi -> database
                                                    |
                                         antrean verifikasi episode/stream
                                                    |
                                                    v
                                         status playable + stempel waktu

judul hanya dipublikasikan jika semua episodenya lolos gerbang
```

Prinsip operasi:

- Tidak ada panel admin dan tidak ada tindakan manual di alur publikasi.
- Proses perawatan dipicu oleh trafik dan dijalankan di belakang layar
  setelah respons halaman terkirim. Pengunjung tidak menunggu proses ini.
- Setiap tick dibatasi jumlah halaman, anime, atau stream yang ditangani agar
  selesai dalam batas durasi fungsi serverless.
- Kegagalan atau perubahan situs sumber terisolasi per adapter. Bila satu
  sumber gagal, judul dari sumber lain tetap aman.
- Bila tidak ada trafik, sinkronisasi berhenti. Tidak ada janji pembaruan saat
  aplikasi sama sekali tidak dikunjungi. Ini konsekuensi dari keputusan tanpa
  CRON dan dipilih secara sadar.
- Populasi awal 1.000 judul dijalankan sebagai pekerjaan seed satu kali oleh
  developer, di luar rute publik dan di luar panel admin. Setelah rilis,
  pembaruan berjalan otomatis lewat trafik.

## 4. Model data awal

Skema final ditentukan saat implementasi. Bentuk awal:

| Tabel | Isi |
| --- | --- |
| `anime` | Judul kanonik, slug publik, sinopsis, poster, tahun, tipe, status, genre, skor, jumlah episode, status/verifikasi metadata. |
| `anime_source` | Pemetaan judul ke sumber: nama adapter, ID/slug sumber, URL sumber, metadata sumber. Unik per sumber + ID sumber. |
| `anime_episode` | Episode kanonik: nomor, judul, urutan, status verifikasi, waktu verifikasi. |
| `anime_stream` | Tautan stream hasil resolve: episode, sumber, jenis media, kualitas, status verifikasi, waktu verifikasi, error terakhir. |
| `anime_maintenance` | Cursor per sumber, stempel waktu, lease, anggaran permintaan, `next_run_at`. |
| `anime_maintenance_run` | Catatan singkat setiap tick: mulai, selesai, jumlah diproses, jumlah gagal. |

Satu judul memakai satu sumber sebagai sumber metadata utama. Penggabungan
antarsumber hanya boleh dilakukan bila cocok setelah normalisasi judul, tahun,
tipe, dan jumlah episode. Bila meragukan, jangan digabung.

## 5. Gerbang "100% playable" dan metadata akurat

Sebuah judul berstatus **playable** boleh tampil di publik hanya bila:

1. **Metadata wajib lengkap**: judul, slug, poster, sinopsis, tahun, tipe,
   status, genre, dan jumlah episode. Data tidak konsisten atau kosong berarti
   belum layak tampil.
2. **Sub Indo dan non-dewasa**: terpenuhi sebelum data masuk pembaca publik.
3. **Cakupan penuh**:
   - anime tamat: jumlah episode yang tersedia sama dengan jumlah episode di
     metadata, tanpa nomor yang bolong;
   - anime ongoing: semua episode yang sudah tayang tersedia dan terverifikasi;
   - episode yang belum tayang belum dihitung.
4. **Setiap episode** memiliki minimal satu stream yang terverifikasi. Bukan
   sekadar judul memiliki satu stream.
5. **Stempel verifikasi** masih berlaku. Bila kedaluwarsa, judul ditahan dari
   katalog sampai verifikasi ulang selesai. Bila salah satu episode yang sudah
   tampil gagal, judul ditahan.

Aturan status:

- **Ongoing** masuk target bila semua episode yang sudah tayang dan sudah
  dipublikasikan terverifikasi. Episode baru tidak ditampilkan sampai lolos
  verifikasi; snapshot publik tetap utuh dan cocok dengan daftar episode yang
  bisa diputar.
- **Coming soon** tampil sebagai poster dengan metadata yang tervalidasi, tanpa
  tombol putar dan tanpa URL stream. Judul ini tidak dihitung ke target sampai
  mulai tayang dan lolos gerbang playable.
- **Completed** hanya tampil bila semua episode dalam metadata tersedia dan
  terverifikasi.

Verifikasi stream:

- Resolve embed sampai mendapatkan URL media bila memungkinkan.
- Untuk MP4: respons media HTTP 200/206 dan `Content-Type` media.
- Untuk HLS/M3U8: manifest mengembalikan segmen yang valid, bukan halaman
  HTML, iklan, atau halaman error.
- Tidak cukup hanya HTTP 200 dari halaman embed. Penanda player atau media
  harus terbukti ada.
- URL langsung dan header upstream (seperti referer) diselesaikan di server.
  MiniApp tidak menampilkan nama, URL, atau identitas sumber.

"100%" dalam dokumen ini berarti lolos gerbang teknis di atas, bukan jaminan
abadi terhadap situs pihak ketiga. Sumber bisa mengubah URL atau memblokir
akses kapan saja; karena itu verifikasi berulang dan penahanan otomatis
menjadi bagian wajib dari desain.

## 6. Rate limit dan proses tanpa CRON

Aturan yang dipegang semua adapter:

- Permintaan ke satu sumber berurutan, tidak paralel. Jeda minimum awal 1,5
  detik; nilainya dinaikkan bila sumber menunjukkan tanda dibanjiri.
- Retry memakai exponential backoff dan menghormati `Retry-After`.
- Simpan cursor, `ETag`, dan `Last-Modified` bila tersedia.
- Ada anggaran permintaan per sumber per tick dan per periode.
- Lease di database mencegah dua tick mengerjakan bagian yang sama.
- Tick perawatan hanya jalan bila `next_run_at` sudah lewat. Ini mencegah satu
  pengunjung memicu pekerjaan berulang.
- Jangan mencoba melewati Cloudflare, captcha, atau proteksi lain. Sumber yang
  memblokir server ditandai tidak sehat dan dilewati sementara.

Tanpa CRON, pemicu memakai trafik yang sudah ada. Setiap halaman MiniApp yang
memuat data dapat menjadwalkan tick terbatas setelah respons terkirim. Tick
tidak dijalankan pada setiap permintaan: database menjadi penentu waktu,
lease, dan anggaran. Seed awal 1.000 judul adalah pekerjaan terpisah
yang juga tunduk pada batas yang sama.

## 7. Tampilan dan rute publik

- MiniApp slug: `anime-hub`. Rute publik mengikuti mekanisme YAS Hub:
  **`/apps/anime-hub`**. Tidak ada rute publik `/anime` terpisah.
- Katalog, detail, dan pemutar berada di dalam MiniApp dan memakai komponen
  tema YAS Hub. Jangan menyalin CSS `.ah-*` dari versi lama.
- Fitur katalog: pencarian, filter status/tipe/genre, urutan terbaru, serta
  penanda "lengkap" atau "sedang tayang" yang jujur.
- Detail menampilkan metadata dan hanya episode yang lolos verifikasi. Untuk
  anime yang lolos gerbang, daftar episode harus utuh sesuai metadata.
- Pemutar menerima URL stream dari endpoint server aplikasi, bukan link sumber
  mentah. Identitas sumber tidak muncul di UI publik.
- Tidak ada halaman admin AnimeHub. Diagnostik teknis cukup lewat tabel
  operasional dan log server; tidak dipakai untuk mengelola katalog.

## 8. Tahapan implementasi

1. **Pilot**: satu adapter (Otakudesu), skema database awal, dan jalur baca
   dari database. Uji 50-100 judul dan buktikan bahwa semua episode yang tampil
   benar-benar bisa diputar.
2. **Empat adapter**: tambahkan Oploverz, Samehadaku, dan Kuronime. Satu sumber
   gagal tidak boleh menghentikan sumber lain.
3. **Verifikasi dan gerbang publikasi**: status playable per episode,
   kedaluwarsa, retry, penahanan otomatis, dan laporan hasil.
4. **Sinkronisasi tanpa admin**: cursor, lease, anggaran, tick setelah respons,
   dan seed awal dijalankan di luar aplikasi.
5. **MiniApp publik**: katalog, detail, pemutar dengan tema YAS Hub.
6. **Rilis pertama**: minimal 1.000 judul yang memenuhi gerbang penuh.
7. **Perluasan**: naikkan ke 2.000 judul dengan laporan cakupan yang jujur.
8. **Pengerasan**: pengujian kegagalan sumber, pemantauan, dan pembatasan
   pemakaian.

## 9. Kriteria lolos

- Semua judul yang tampil memiliki semua episode tersedia yang terverifikasi
  dan metadata yang konsisten.
- Tidak ada nama atau URL sumber di UI publik.
- MiniApp publik hanya membaca database.
- Satu sumber mati tidak membuat halaman error.
- Tidak ada panel admin dan tidak ada ketergantungan CRON.
- `npx tsc --noEmit`, test, lint, dan build produksi lolos.
- Jumlah judul dan episode yang lolos dilaporkan apa adanya, tanpa judul
  placeholder.

## 10. Keputusan yang sudah dikunci

- Anime ongoing dihitung ke target selama semua episode yang sudah tayang dan
  dipublikasikan lolos verifikasi.
- Anime coming soon ditampilkan sebagai poster tanpa tautan stream sampai
  tayang.
- Kuronime disetujui sebagai sumber keempat pengganti AniSail. Adapter Kuronime
  baru boleh mempublikasikan stream setelah resolver-nya terbukti di pilot.
- Anime ongoing tidak boleh membuat metadata atau daftar episode yang tampil
  berada di luar bukti verifikasi. Episode baru yang belum lolos verifikasi
  ditahan lebih dulu.

## 11. Langkah berikutnya

Rencana teknis Fase 1 sudah ditulis di
[ANIMEHUB_V2_FASE_1_RENCANA.md](ANIMEHUB_V2_FASE_1_RENCANA.md). Implementasi
dimulai dari Fase 1: adapter Otakudesu, skema database, verifikasi stream, dan
jalur baca MiniApp untuk sejumlah kecil judul. UI penuh tidak dibuka sebelum
pilot stream terbukti dan gerbang publikasi bekerja.
