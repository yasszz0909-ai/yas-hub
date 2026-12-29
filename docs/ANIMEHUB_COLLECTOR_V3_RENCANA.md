# AnimeHub Collector v3 — Rancangan Repo Kolektor & Verifikasi

Status: draf arsitektur, belum diimplementasikan.

> **Catatan (29 Desember 2026):** dokumen ini ditulis saat database masih direncanakan memakai Convex. Implementasi aktual kini memakai **Turso (libSQL)** — Convex sudah dihapus. Bagian yang menyebut Convex dianggap warisan dan tidak mengikat; lihat `docs/ANIMEHUB_V3_5000_ROADMAP.md` untuk status terbaru.

Keputusan yang sudah diambil:

- Runner tanpa kartu: GitHub Actions.
- Sumber: Otakudesu, Kuronime, Oploverz, Samehadaku, Kuramanime.
- Database: Convex deployment baru khusus kolektor; YasHub membaca query publik dan endpoint pemutaran yang dilindungi token.
- Realtime: katalog YasHub berlangganan query Convex (`useQuery`) sehingga perubahan status langsung tampil.
- Catatan kapasitas: free tier Convex saat ini 0,5 GB, setara database Supabase free 500 MB. Keunggulan utamanya realtime, bukan kapasitas gratis yang lebih besar.

## 1. Tujuan

Memisahkan seluruh pekerjaan berat dari YasHub:

- Mengumpulkan metadata anime Sub Indo dari 5 sumber.
- Menormalkan dan menggabungkan judul yang sama dari beberapa sumber.
- Menyelesaikan episode dan stream yang benar-benar bisa diputar.
- Memverifikasi stream secara berkala tanpa bergantung pada request publik Vercel.
- Menyimpan katalog akhir yang siap dibaca YasHub.
- Target bertahap: 1.000 judul terverifikasi, lalu 5.000 judul.

YasHub tidak lagi mengumpulkan, memverifikasi, atau memilih stream. YasHub hanya membaca katalog yang sudah terbit.

## 2. Prinsip utama

1. **Satu sumber kebenaran:** deployment Convex katalog. Tidak ada data yang di-hardcode di YasHub.
2. **Verifikasi di runner, bukan di request pengguna.** Request publik hanya membaca.
3. **Semua atau tidak sama sekali.** Judul hanya PLAYABLE jika semua episode wajib terverifikasi.
4. **Tanpa campur tangan admin untuk alur normal.** Operasional hanya lewat CLI/daemon.
5. **Tanpa CRON di YasHub.** Worker kolektor memakai queue + lease + backoff; penjadwalan GitHub Actions hanya pemicu.
6. **Sumber disembunyikan dari publik.** YasHub tetap memakai URL internal dan stream proxy.
7. **Bisa pulih.** Worker boleh mati; job yang sedang berjalan diambil alih setelah lease habis.

## 3. Pembagian tugas

### Repo `animehub-collector` (baru)

- Adapter 5 sumber.
- Convex functions untuk skema, antrean, publikasi, dan query publik.
- Discovery katalog (ongoing/completed/coming soon).
- Sinkronisasi detail dan daftar episode.
- Resolver stream.
- Verifier MP4/HLS.
- Deduplikasi lintas sumber.
- Publikasi status.
- Queue, rate limiter, retry, backoff.
- CLI untuk backfill, audit, retry, dan laporan.
- Runner daemon yang berjalan terus-menerus.

### Repo `yas-hub` (yang sudah ada)

- Hanya API baca, UI MiniApp, pencarian, halaman detail, pemutar.
- Tidak ada tick sinkronisasi.
- Tidak ada akses tulis ke tabel kolektor.
- Data AnimeHub dibaca dari Convex; Supabase tetap untuk fitur YasHub lain.
- Stream tetap diproksikan agar URL sumber tidak tampil di UI.

## 4. Bentuk data di Convex

Tabel domain (dokumen Convex, bukan tabel SQL):

- `anime`: satu dokumen untuk satu judul kanonik.
- `animeSources`: hubungan judul dengan satu sumber dan URL halaman sumber.
- `episodes`: episode per judul, termasuk status verifikasi.
- `streams`: kandidat stream yang lolos verifikasi, beserta header dan masa berlaku.
- `jobs`: antrean pekerjaan discovery/detail/verifikasi.
- `runs`: laporan eksekusi worker.
- `syncState`: cursor, lease, backoff, dan status worker.

Field penting:

- `canonicalKey`: hasil normalisasi judul + tahun + tipe untuk deduplikasi.
- `episodeKey`: nomor episode + tipe (regular/special) untuk mencegah duplikat.
- `verifiedAt`, `expiresAt`, `staleAt`: umur dan kesehatan stream.
- `leaseOwner`, `leaseUntil`: penguncian job agar satu job hanya diproses satu worker.
- `lastSeenAt`: kapan data sumber terakhir terlihat.

Indeks yang perlu dibuat:

- `anime.canonicalKey`
- `anime.status + tahun + popularitas`
- `animeSources.source + sourceAnimeKey`
- `episodes.animeId + episodeKey`
- `jobs.status + nextRunAt`
- `jobs.leaseUntil`
- Search index pada `anime.title` dan judul alternatif.

Aturan publikasi:

- `PLAYABLE`: semua episode wajib verified.
- `COMING_SOON`: hanya poster, tanpa stream.
- `HIDDEN`: data belum lengkap, ada episode gagal, atau metadata wajib belum siap.
- `ONGOING`: boleh tampil jika semua episode yang sudah terbit terverifikasi; episode baru ditambahkan tanpa menyembunyikan riwayat lama.

Keamanan data:

- Query publik Convex tidak boleh mengembalikan `mediaUrl`, header, URL episode sumber, atau nama sumber internal.
- URL media dan header hanya boleh keluar melalui HTTP action pemutaran yang membutuhkan token server YasHub.
- Mutasi tulis hanya lewat mutation internal atau HTTP action dengan token worker.
- Query publik katalog harus mendukung paginasi dan search index, bukan mengambil seluruh 5.000 judul sekaligus.

## 5. Lima sumber

Usulan awal:

| Sumber | Peran | Catatan |
| --- | --- | --- |
| Otakudesu | Utama | Sudah punya adapter dan parser |
| Kuronime | Utama | Sudah disetujui |
| Oploverz | Utama | Katalog besar |
| Samehadaku | Utama | Katalog lama dan ongoing |
| Kuramanime | Pelengkap | Cadangan lintas sumber |

Anoboy dapat dipertimbangkan sebagai pengganti jika salah satu adaptor tidak stabil. Setiap adaptor harus melewati uji kontrak yang sama sebelum diaktifkan.

## 6. Alur kolektor

```
Discovery per sumber
  → tabung judul ke queue
  → ambil detail
  → normalisasi metadata + episode
  → deduplikasi ke anime kanonik
  → verifikasi tiap episode
  → pilih stream utama yang lolos
  → hitung ulang status publikasi
  → tersedia untuk YasHub
```

Pekerjaan tidak saling menunggu sepanjang rantai. Setiap tahap adalah job terpisah dengan status:

- `QUEUED`
- `RUNNING`
- `RETRY`
- `DONE`
- `FAILED`
- `STALE`

Worker mengambil job dengan lease di Convex. Jika mati, job kembali diambil setelah lease habis.

## 7. Verifikasi stream

Verifikasi minimum:

- HTTP 200/206 dan redirect valid.
- Content-Type sesuai.
- Byte awal media valid.
- MP4: `moov`/`ftyp` yang wajar.
- HLS: manifest `#EXTM3U` valid, fetch varian pertama, lalu fetch segmen pertama.
- Header yang diperlukan ikut disimpan (User-Agent, Referer, Origin).
- Coba beberapa kandidat server, pilih yang paling sehat.

Verifikasi ulang:

- Stream yang sudah verified memiliki `verified_at`.
- Recheck periodik, misalnya 6 jam untuk ongoing dan 24 jam untuk completed.
- Jika stream kedaluwarsa, coba resolve ulang dari URL sumber episode yang tersimpan.
- Jika semua kandidat gagal, judul tidak langsung dihapus; perlu kebijakan eksplisit:
  - sumber bisa pulih → status sementara `STALE`, publik tetap tampil selama belum lewat grace period;
  - setelah grace period → `HIDDEN` agar tidak menjanjikan pemutaran yang gagal.

Klaim "100% bisa diputar" harus berarti:

> Pada saat verifikasi terakhir, semua episode wajib lolos uji media dan stream yang disimpan dapat diambil.

Ini bukan jaminan bahwa host tidak akan berubah setelah itu; karena itu recheck berkala wajib.

## 8. Deduplikasi lintas sumber

- Normalisasi judul: hapus "Sub Indo", tanda baca, tahun, season, dan suffix kualitas.
- Gunakan tahun dan tipe sebagai pembeda secondary.
- Simpan beberapa `anime_source` untuk judul kanonik yang sama.
- Pilih sumber utama berdasarkan kelengkapan episode, kualitas, dan stabilnya stream.
- Jangan mencampur episode dari sumber berbeda tanpa penanda source.
- Status `COMPLETED` hanya jika sumber yang dipilih mengklaim jumlah episode cocok dan semuanya ada.

## 9. Runner gratis tanpa kartu

Ditentukan: **GitHub Actions**. Tidak memakai server atau kartu kredit.

Cara kerja:

- Workflow dijadwalkan setiap 15 menit dengan `schedule` dan bisa dipicu manual lewat `workflow_dispatch`.
- Satu job memproses queue sampai kosong atau mendekati batas 6 jam; job berikutnya melanjutkan dari cursor.
- `concurrency` per sumber mencegah dua job mengerjakan job yang sama.
- Queue dan lease di Convex tetap menjadi pengaman utama; jadwal hanya pemicu.
- Convex scheduler boleh dipakai untuk tugas pendek, tetapi verifikasi media yang lama tetap di GitHub Actions.
- Worker tetap bisa dijalankan di PC lokal tanpa mengubah kode.
- Larangan CRON berlaku untuk YasHub. Kolektor memakai penjadwalan GitHub Actions karena itu satu-satunya runner gratis tanpa kartu yang layak untuk 5.000 judul.

Pertimbangan batas:

- Repo private: 2.000 menit/bulan gratis.
- Repo public: tidak ada batas menit, tetapi kode dan workflow terlihat publik. Jangan pernah menaruh kredensial di kode.
- Stream dan kredensial tetap hanya ada di database/secret.
- Gunakan `schedule` minimum 5 menit; 15 menit lebih aman untuk menghindari antrean menumpuk.
- Jika kuota habis, QC lokal tetap bisa melanjutkan.

## 10. Delivery ke YasHub

Ditentukan: **Convex deployment khusus kolektor**.

- Collector menulis lewat function/HTTP action Convex.
- GitHub Actions tidak memakai service role database; ia memakai URL Convex dan token worker.
- YasHub tidak pernah menerima token tulis.
- Query publik yang diekspor:
  - `catalog.list` dengan paginasi
  - `catalog.get`
  - `catalog.search`
- Query publik hanya mengembalikan field tampilan yang aman. Field sumber, URL episode, URL media, dan header tidak pernah ikut.
- YasHub memakai `ConvexHttpClient` untuk pembacaan di server dan `ConvexProvider` + `useQuery` untuk komponen realtime.
- Realtime: perubahan status verifikasi yang ditulis worker langsung memperbarui katalog yang sedang dibuka pengguna.
- Pemutaran: browser meminta ID stream ke route internal YasHub; server YasHub memanggil HTTP action Convex yang dilindungi token untuk mengambil URL media dan header, lalu memproksikan media. URL asli tidak pernah sampai ke browser.
- Token dipisah:
  - `CONVEX_COLLECTOR_TOKEN` untuk GitHub Actions (baca antrean + tulis hasil).
  - `YASHUB_PLAYBACK_TOKEN` untuk server YasHub (hanya membaca data pemutaran).
  - Keduanya disimpan sebagai GitHub Secrets/Vercel Environment Variables, bukan di repo.
- Jika deployment Convex belum siap, gunakan deployment dev terlebih dahulu, lalu migrasikan data.

Konsekuensi:

- Perlu membuat project Convex baru (deployment production + dev) dan mengisi secret:
  - `NEXT_PUBLIC_CONVEX_URL` untuk YasHub.
  - `CONVEX_URL` dan `CONVEX_COLLECTOR_TOKEN` untuk GitHub Actions.
  - `YASHUB_PLAYBACK_TOKEN` untuk endpoint pemutaran.
- YasHub butuh perubahan provider dan tipe data pembaca, tetapi tidak perlu tahu skema internal kolektor.
- Batas free tier: 0,5 GB database, 1 GB I/O database per bulan, dan batas function call bulanan. Stream video tidak melewati Convex; yang disimpan hanya metadata dan URL.

## 11. Struktur repo yang disarankan

```
animehub-collector/
  convex/
    schema.ts
    catalog.ts
    playback.ts
    jobs.ts
    admin.ts
    http.ts
  src/
    core/
      queue.ts
      lease.ts
      rate-limit.ts
      normalize.ts
      publication.ts
      deadline.ts
    sources/
      otakudesu.ts
      kuronime.ts
      oploverz.ts
      samehadaku.ts
      kuramanime.ts
      registry.ts
    verify/
      http.ts
      mp4.ts
      hls.ts
    store/
      convex.ts
      contracts.ts
    worker/
      loop.ts
      handlers.ts
    cli/
      discover.ts
      backfill.ts
      audit.ts
      retry.ts
      report.ts
  tests/
    fixtures/
    sources/
    verify/
  deploy/
    systemd/
    docker/
  docs/
  README.md
```

## 12. Tahapan pekerjaan

1. **Kontrak data v3** — finalisasi skema Convex, query publik, endpoint pemutaran, dan aturan publikasi.
2. **Core queue/lease/rate limit** — worker tidak memakai CRON; antrean dan lease ada di Convex.
3. **Dua adaptor pertama** — Otakudesu + Kuronime, uji discovery/detail.
4. **Verifier MP4 + HLS** — termasuk recheck dan status STALE.
5. **Pilot 50–100 judul** — bukti full episode terverifikasi.
6. **Aktifkan API baca YasHub** — hapus tick dari request publik.
7. **Backfill 1.000 judul** — laporan kualitas per sumber.
8. **Skala 5.000 judul** — tambah 3 sumber lain, monitoring, dan rotasi prioritas.
9. **Pengujian akhir** — random playback audit, deteksi sumber yang mati, laporan publik.

## 13. Keputusan yang sudah diambil

1. Runner: GitHub Actions (tanpa kartu).
2. Sumber: Otakudesu, Kuronime, Oploverz, Samehadaku, Kuramanime.
3. Database: Convex deployment baru khusus kolektor.
4. Target publikasi tetap bertahap: 1.000 judul terverifikasi lebih dulu, lalu 5.000.

## 13a. Langkah berikutnya

1. Buat project Convex baru. Simpan token worker hanya di GitHub Secrets.
2. Terapkan skema Convex, query publik, dan endpoint pemutaran.
3. Scaffold repo `animehub-collector`.
4. Port adaptor Otakudesu dan Kuronime, lalu pilot 50 judul.
5. Uji satu judul sampai pemutaran nyata melalui YasHub.
6. Baru backfill 1.000, kemudian 5.000.

## 14. Batasan

- Free tier Convex adalah 0,5 GB database dan 1 GB I/O database per bulan. Ini setara database Supabase free, bukan lebih besar. Video tidak disimpan di Convex, jadi angka ini terutama untuk metadata, URL, dan indeks. Jika 5.000 judul melewati batas, perlu upgrade berbayar atau pemangkasan data.
- Realtime Convex berarti langganan query yang terbuka. Jangan membuat satu query mengambil seluruh katalog; gunakan paginasi dan halaman detail.
- GitHub Actions juga berjalan dari datacenter. Bisa saja host media memblokir IP runner seperti yang terjadi pada Vercel. Karena itu langkah pertama adalah smoke test satu judul dari GitHub Actions. Jika gagal, verifikasi harus dipisah: runner hanya resolve metadata, sedangkan pengecekan media dilakukan dari PC lokal yang jaringan Indonesianya terbukti bisa mengakses host. Jangan backfill 5.000 judul sebelum smoke test lulus.
- Ketersediaan 5.000 judul bergantung pada katalog sumber, bukan hanya keinginan.
- Stream bisa berubah atau kedaluwarsa; recheck membuat sistem lebih jujur, tetapi tidak menghilangkan kemungkinan host menolak request tertentu.
- Beberapa sumber memakai proteksi anti-bot. Jika perlu, runner dapat memakai browser headless, dengan biaya kompleksitas lebih tinggi.
- Target 100% harus diperiksa per judul dan per episode, bukan dihitung dari jumlah judul.
