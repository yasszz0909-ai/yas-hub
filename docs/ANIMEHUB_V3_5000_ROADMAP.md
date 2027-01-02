# AnimeHub v3 — Roadmap >5.000 Anime Sub Indo

Tanggal: 28 Desember 2026
Status: aktif, database produksi memakai Turso (libSQL); proyek Convex sudah dipensiunkan
Target akhir: **>5.000 judul publik**, **status `PLAYABLE`**, metadata akurat, ongoing/upcoming tercakup, hentai dikecualikan permanen.

## 1. Ringkasan

AnimeHub memakai model **collector + verifier terpisah**:

- `AnimeData` (Turso/libSQL + GitHub Actions) mengambil katalog dan memverifikasi stream dari lima sumber.
- `yas-hub` hanya membaca katalog publik dan memutar stream.
- Turso menjadi sumber kebenaran; tidak ada pemilihan/approval manual per judul.
- Hanya judul dengan stream terverifikasi yang boleh menjadi publik.

Dengan baseline saat ini (sekitar 60 judul publik, 2 sumber utama benar-benar lolos, dan 3 sumber masih terblokir sebagian), target >5.000 membutuhkan dua hal yang harus diselesaikan paralel:

1. **Suplai katalog**: akses penuh ke lima sumber dan penelusuran katalog historis, bukan hanya episode terbaru.
2. **Kualitas publikasi**: semua judul publik harus playable, metadata benar, dan hop playback tidak bergantung pada URL yang terikat IP collector.

## 2. Baseline per 28 Desember 2026

| Komponen | Kondisi |
|---|---|
| Database | Turso (libSQL) `animedata` — Convex sudah dihapus |
| URL produksi | https://yas-hub.web.id |
| Jumlah publik | sekitar 60 judul, masih bertambah |
| Sumber utama | Samehadaku dan Oploverz |
| Sumber terblokir | Kuronime dan Kuramanime (403); Otakudesu halaman bisa diakses tetapi host embed tertentu memblokir egress |
| Playback | embed di-resolve ulang di YasHub; stream baru teruji HTTP 206 `video/mp4` |
| Pencegahan hentai | belum ada filter khusus; ini prioritas keamanan konten |
| Pengujian skala | belum ada audit 5.000 judul, belum ada health check playback massal |

## 3. Sasaran dan definisi selesai

Target utama bukan sekadar jumlah baris database. Definisi selesai:

- [ ] **>5.000 judul** berstatus publik `PLAYABLE` di katalog produksi.
- [ ] Minimal **5.250 judul terverifikasi** untuk memberi buffer 5% terhadap kerusakan link.
- [ ] **≥98%** judul publik berhasil diputar dalam health check 24 jam.
- [ ] **≥95%** episode yang sudah tayang untuk judul ongoing terverifikasi memiliki minimal satu stream.
- [ ] **0 judul hentai** di database publik, pencarian, API, sitemap, dan rekomendasi.
- [ ] Deduplikasi lintas sumber: **<0,5% duplikat** berdasarkan judul kanonik + tahun + tipe.
- [ ] Metadata minimum terisi: judul, slug, sinopsis, genre, tipe, tahun/rilis, status tayang, jumlah episode.
- [ ] Ongoing dan upcoming muncul dengan status yang benar; upcoming tidak dihitung sebagai `PLAYABLE`.
- [ ] Collector, verifier, health check, dan playback berjalan otomatis tanpa tindakan manual per judul.
- [ ] Ada dashboard operasional untuk jumlah per sumber, antrean, error rate, dan playback success rate.
- [ ] Backup katalog dan kode dapat dipulihkan.

## 4. Milestone

| Milestone | Judul publik | Fokus utama | Kriteria naik |
|---|---:|---|---|
| M0 | 60 | Klaim, stabilkan backend | Playback stabil, tidak ada token bocor |
| M1 | 100 | Content policy + akses sumber | Hentai terfilter, minimal 2 sumber stabil |
| M2 | 500 | Backfill katalog Samehadaku/Oploverz | Hampir semua judul ≥1 stream |
| M3 | 1.000 | Skala worker dan verifikasi | Error rate sumber <10% |
| M4 | 2.500 | Sumber 3-5 masuk, dedup lintas sumber | 98% playback health |
| M5 | 5.000 | Backfill agresif, health check massal | Target utama tercapai |
| M6 | >5.000 | Buffer dan pemeliharaan | 5.250 verified, stabil 7 hari |

## 5. Pilar pekerjaan

### 5.1 Keamanan konten: hentai dikecualikan permanen

Ini adalah **gerbang rilis**, bukan filter tampilan belaka. Pengecualian harus terjadi sebelum data menjadi publik.

**Kebijakan**

- Hentai, adult OVA, R-18, R18+, 18+, dan konten seksual eksplisit: **hard exclude**.
- Tidak dihitung ke target >5.000.
- Tidak boleh muncul di halaman detail, pencarian, API publik, sitemap, atau rekomendasi.
- Label `Ecchi`, `Mature`, `Nudity` tidak otomatis dianggap hentai, tetapi judul dengan label tersebut mendapat metadata peringatan usia. Keputusan akhir tetap berbasis genre/sumber.
- Tidak ada jalur "opt-in" untuk hentai pada fase ini.

**Implementasi berlapis**

1. **Discovery filter**: jangan memasukkan sumber/daftar yang secara eksplisit dikategorikan hentai.
2. **Detail filter**: setelah metadata diambil, periksa genre dan kategori sumber. Jika hentai/adult, batalkan publikasi dan jangan buat stream.
3. **Publication filter**: query publik hanya untuk judul yang lulus `content_policy = allowed`. Status `HIDDEN` atau flag blokir tidak boleh lolos.
4. **Denylist editorial**: daftar judul/alias dewasa yang diketahui. Disimpan sebagai hash/nilai kanonik, tanpa menyimpan sinopsis eksplisit.
5. **Audit data lama**: migrasi sekali jalan yang menandai/menghapus kandidat hentai dari database saat ini.
6. **Test regresi**: daftar fixture genre `Hentai`/`Adult` harus selalu mengembalikan `blocked`.
7. **Review queue**: judul yang metadata genrenya kosong/meragukan ditahan sebagai `PENDING_REVIEW` dan tidak dihitung ke target sampai jelas.
8. **Monitoring**: laporan mingguan jumlah kandidat yang diblokir per sumber.

**Lokasi kerja**

- Tambahkan modul kebijakan konten bersama di collector, dipakai oleh discovery, detail, dan verifikasi.
- Tambahkan field audit (misalnya `contentPolicy`, `excludedAt`, `exclusionReason`) pada database.
- Tambahkan filter hard pada query publik di `convex/catalog.ts`.
- Tambahkan tes unit untuk sinonim genre berbahasa Indonesia/Inggris (`Hentai`, `Adult`, `R-18`, `18+`, `Dewasa`).
- Tambahkan laporan audit agar pemilik bisa melihat hasil tanpa menampilkan sinopsis dewasa.

### 5.2 Suplai: lima sumber dan katalog historis

**Tujuan**: discovery harus menjangkau seluruh katalog, bukan hanya episode terbaru.

**Rencana sumber**

- **Samehadaku**: pertahankan sebagai sumber utama; tambahkan pagination daftar anime, sitemap, dan backfill.
- **Oploverz**: pertahankan; bedakan daftar ongoing dan completed; backfill.
- **Kuronime**: diagnosis 403; coba user-agent wajar, header/referer yang benar, laju lebih lambat, dan endpoint/feed resmi. Jangan melakukan bypass ilegal atau merusak layanan.
- **Kuramanime**: audit 403; cek apakah ada halaman/API resmi yang dapat diakses dari runner.
- **Otakudesu**: detail sudah terbaca; sambungkan resolver embed ke playback agar host video yang memblokir egress tidak menjadi blocker.
- Jika satu sumber tetap menolak akses, jangan hentikan katalog: lanjutkan sumber yang stabil dan dokumentasikan blocking sebagai risiko eksternal.

**Discovery**

- Simpan cursor per sumber, bukan "mulai dari halaman 1" setiap tick.
- Ambil daftar judul lintas halaman dan lintas status (ongoing, completed, movie, OVA).
- Antrean prioritas: judul yang sudah punya episode lebih dulu, lalu judul baru, lalu katalog lama.
- Batasi laju per sumber; jangan paralel berlebihan.

**Deduplikasi**

- Kunci kandidat: slug/nama kanonik: lowercase, hapus aksen, normalisasi season/angka romawi, buang embel-embel kualitas.
- Gabungkan berdasarkan judul kanonik + tahun (jika ada) + tipe.
- Simpan `sourceMappings[]` untuk semua sumber.
- Slug konflik diberi sufiks sumber/tahun, bukan menimpa judul.
- Jangan menampilkan dua kartu untuk anime yang sama.

### 5.3 Metadata akurat

- Field wajib: judul, judul alternatif, sinopsis, genre, tipe, status, tahun, jumlah episode, studio (bila ada), rating (bila ada).
- Status: `ONGOING`, `COMPLETED`, `UPCOMING`, `HIATUS`.
- Ongoing dihitung ke target bila semua episode yang sudah tayang memiliki stream.
- Upcoming tampil di halaman akan datang tetapi tidak dihitung `PLAYABLE`.
- Konflik metadata antar sumber: pilih sumber utama, lalu isi field kosong dari sumber lain; jangan menimpa data yang lebih lengkap dengan data kosong.
- Audit berkala: judul tanpa genre, tanpa tahun, atau tanpa jumlah episode masuk laporan kualitas.

### 5.4 Verifikasi dan kualitas stream

- Verifikasi harus menghasilkan minimal satu stream yang bisa diputar untuk setiap episode yang dihitung.
- Simpan `embedUrl` dan, bila perlu, URL media segar.
- Stream yang hanya punya URL IP-bound tidak boleh dijadikan satu-satunya sumber tanpa jalur embed.
- Health check berkala: uji stream produksi, jangan hanya status database.
- Auto-hide atau hold publikasi bila semua stream gagal berulang kali.
- Antrean retry dengan backoff; jangan mengulang job mati selamanya.
- Batasi pemborosan request: satu judul cukup diverifikasi ulang saat diperlukan untuk publikasi, bukan setiap tick.

### 5.5 Playback yang lancar

- Resolver embed di sisi YasHub harus mendukung semua host yang dipakai lima sumber.
- Prioritaskan embed/iframe resmi; proxy HLS/MP4 hanya bila memang didukung dan tidak melanggar kebijakan host.
- Uji video penuh, bukan hanya byte pertama:
  - HTTP 200/206,
  - `Content-Type` video/hls,
  - durasi/seek beberapa titik,
  - pengujian dari lebih dari satu egress Vercel.
- Fallback berjenjang:
  1. stream segar hasil resolve ulang;
  2. server lain dari episode yang sama;
  3. iframe embed;
  4. pesan error yang jelas dan laporan otomatis.
- Untuk video besar, hindari proxy yang melewati batas fungsi Vercel: gunakan redirect ke URL segar atau embed resmi.
- Cache metadata dan hasil resolve jangka pendek agar tidak membebani sumber.
- Jangan pernah mengembalikan halaman sukses palsu bila stream 404/403.

### 5.6 Operasional

- Workflow collector berjalan terjadwal; heartbeat/keepalive mencegah antrean berhenti.
- Pisahkan job discovery, detail, verifikasi, health check, dan audit.
- Dashboard/telemetry: jumlah judul per sumber, antrean, retry, stream gagal, playback success.
- Alert: collector tidak berjalan >30 menit, error rate >20%, atau angka publik turun drastis.
- Backup database dan ekspor katalog berkala.
- Rotasi token; jangan simpan token di repo.
- Batas Convex dan Vercel dipantau sebelum target >5.000.

### 5.7 Produk publik

- Pencarian instan dan filter genre/status/tahun.
- Halaman ongoing, upcoming, terbaru, dan populer.
- Riwayat tontonan dan favorit (bila fitur akun diaktifkan).
- Tampilan error playback yang ramah dan kontribusi laporan rusak.
- Label peringatan usia untuk kategori mature non-hentai.
- Tidak ada iklan pihak ketiga yang mengganggu pemutar.

## 6. Fase eksekusi

### Fase 0 — Hari 0 (selesai sebagian)

- [x] Klaim proyek Convex ke akun pemilik.
- [x] Buat deploy key baru setelah klaim.
- [x] Playback embed baru berjalan di produksi.
- [ ] Kunci akses proyek dan backup credentials.

### Fase 1 — Hari 1-2: pagar keamanan konten

- [x] Tambah modul content policy, guard detail/publikasi/playback, dan tes.
- [x] Audit database saat ini: 250 baris dipindai, 10 kandidat diblokir.
- [x] Verifikasi katalog publik tetap hanya memuat judul yang lolos publikasi.
- [x] Gerbang: tidak ada judul hentai di API publik (filter berlapis aktif).

### Fase 2 — Hari 3-7: katalog stabil 1.000

- Perbaiki pagination/discovery Samehadaku dan Oploverz.
- Jalankan backfill bertahap dengan health check.
- Tangani job verifikasi yang gagal dan judul tanpa stream.
- Gerbang: 1.000 judul publik, >95% health check.

### Fase 3 — Minggu 2: 2.500

- Masukkan sumber ketiga/keempat yang berhasil diakses.
- Dedup lintas sumber dan lengkapi metadata.
- Uji playback per host dan fallback iframe.
- Gerbang: 2.500 judul, 98% playback, <1% duplikat.

### Fase 4 — Minggu 3-4: 5.000

- Backfill katalog historis penuh.
- Perbanyak worker untuk job detail/verifikasi sesuai batas sumber.
- Health check massal dan pembersihan judul mati.
- Gerbang: 5.000 judul publik dan target KPI terpenuhi.

### Fase 5 — Minggu 5: >5.000 dan stabil

- Tambah buffer 5.250 verifikasi.
- Pantau 7 hari tanpa penurunan berarti.
- Siapkan laporan pemeliharaan mingguan.

## 7. Prioritas 72 jam berikutnya

1. Implementasi content policy hentai dan audit katalog saat ini (risiko tertinggi secara reputasi).
2. Audit pagination/discovery Samehadaku dan Oploverz; hitung berapa judul kandidat yang tersedia.
3. Perbaiki penyebab job verifikasi yang gagal/menggantung.
4. Buat endpoint/health check ringkas untuk mengukur persentase judul playable nyata.
5. Setelah gerbang konten lulus, mulai backfill ke 1.000.

## 8. Risiko utama

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Sumber memblokir collector | Katalog berhenti tumbuh | Sumber cadangan, rate limit, job retry, status source |
| Video IP-bound | Judul terlihat tetapi tidak bisa diputar | Embed resolve ulang, iframe fallback, health check |
| Proxy video melewati batas Vercel | Video putus di tengah | Redirect/embed, streaming adapter |
| Hentai lolos dari metadata | Pelanggaran kebijakan | Filter berlapis, audit, tes regresi |
| Duplikat lintas sumber | Jumlah semu | Normalisasi dan dedup |
| Biaya/kuota | Layanan berhenti | Monitor kuota, backup, bullet-proof scheduler |
| Perubahan struktur situs sumber | Adapter rusak | Tes adapter dan alert error |

## 9. Keputusan yang dikunci

- Hanya judul terverifikasi yang dihitung ke target.
- Hentai **tidak** masuk katalog, tanpa jalur opt-in.
- Target akhir **>5.000 judul Sub Indo**, dengan buffer verifikasi 5%.
- Sumber tetap lima (tanpa YouTube), tetapi sumber yang memblokir tidak boleh menghentikan publikasi sumber lain.
- Database produksi memakai Convex yang sudah diklaim.
- Tidak ada pemilihan manual per judul untuk publikasi; manual hanya untuk kasus kebijakan/keamanan.

## 10. Status & temuan 2 Januari 2027 (target dinaikkan ke >7.000)

Target publik dinaikkan dari >5.000 menjadi **>7.000 judul PLAYABLE**.
Angka dari `animehub-status.json` (reports/status, 12:08Z):

| Metrik | Nilai |
|---|---|
| Total judul | 10.749 |
| PLAYABLE | **2.426** |
| HIDDEN | 8.755 |
| COMING_SOON | 79 |
| Alasan HIDDEN | episodes not verified 4.559 · no episodes 2.253 · no title/poster 844 · blocked 573 · no type 55 · upcoming 19 |
| PLAYABLE per sumber | kuramanime 1.684 · animeindo 974 · oploverz 838 · kuronime 837 · samehadaku 621 · otakudesu 390 |
| Plafon realistis | 6.090 judul HIDDEN memakai 5 sumber allowlist → plafon ≈ 8.457 |

### Temuan penting

1. **Kuramanime tidak bisa dipakai** — semua domain (v20/v21/v2/kuramalink/s3/space/id) membalas
   `403 Just a moment…` (Cloudflare) dari runner. 33.494 job verify masih QUEUED tetapi tidak di-claim.
2. **Kunci angka bukan kuota, tapi kualitas klaim.** Run collect 53273875442:
   1.162 sukses / 1.436 gagal (44,7%). Run 53287153579: 762 sukses / 1.991 gagal (27,7%)
   karena badai 403 oploverz (831×). `DONE/(DONE+FAILED)` pada laporan tetap 98–99% sebab job
   yang gagal dikembalikan ke QUEUED, jadi metrik itu **bukan** angka sukses nyata.
3. **Breaker sumber tidak pernah terbuka**: satu keberhasilan menghapus seluruh penghitung gagal.
   Sudah diperbaiki menjadi peluruhan (−1 per sukses) di `AnimeData/src/worker.ts`.
4. **Lane detail dikuasai satu sumber.** otakudesu mengambil 1.066 klaim detail/discover, animeindo
   hanya 200, padahal 3.714 job detail animeindo masih antre. Rotasi sumber kini selalu aktif.
5. **Jadwal**: pencarian AniList 900+ judul butuh ~35 menit; workflow dipotong timeout 30 menit.
   Diperpanjang ke 75 menit, batch pencarian 3× paralel, `cancel-in-progress: false`.
   Hasil: 14 entri (dari 11). Pencocokan judul masih ketat — 110 entri sweep 8 hari hanya cocok 13.
6. **Kandidat sumber baru tidak ada yang lolos**: anoboy.*/animekita/nontonanimeid/animesaku/
   animevibe/anichin — semua `000ERR`, 403 Cloudflare, atau halaman kosong.

### Fokus berikutnya

- Kuras antrean 11.557 verify + 3.714 detail animeindo (rotasi + breaker sudah aktif).
- Turunkan `no episodes` (2.253) lewat job detail yang belum jalan, bukan perubahan parser
  (halaman detail animeindo terbukti masih memuat daftar episode di `div.ep`).
- Perbaiki pencocokan jadwal (cocokkan sweep dengan judul alternatif/sinonim lebih longgar).
- Metrik sukses autopilot perlu memakai rasio percobaan nyata (processed vs failed dari worker),
  bukan hanya DONE/(DONE+FAILED).

## 11. Hasil siklus pertama setelah perbaikan (14:06Z)

- PLAYABLE **2426 → 2472** (+46). Per sumber: animeindo 974 → 1025, otakudesu
  390 → 460, kuronime 837 → 880, samehadaku 621 → 641, kuramanime 1684 → 1716,
  oploverz 838 → 843. HIDDEN 8755 → 8589.
- Worker: processed 1855 + failed 2037 dalam 74 menit = **0,88 job/detik**
  (sebelumnya 0,64 job/detik, +37 %) berkat timeout percobaan ulang 20 → 10 dtk.
- Sisa pekerjaan ada di `docs/RENCANA_PERBAIKAN_SEMUA_SUMBER_2027-01.md`.
