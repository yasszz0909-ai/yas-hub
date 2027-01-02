# Rencana Perbaikan Semua Sumber + AnimeData + AnimeHub (2 Januari 2027)

Dasar angka: laporan status AnimeData 12:08Z, query `jobs` 13:35Z, audit kode
`sources/*.ts`, `worker.ts`, `source-http.ts`, `turso/backend.ts`.

Target akhir: **>7.000 anime PLAYABLE**, verifikasi >90 %, jadwal selalu update,
+5 sumber baru yang benar-benar jalan.

---

## 1. Status tiap sumber (bukti terukur)

| Sumber | Anime | Playable | Hidden | Antrean verify | Antrean detail | Kondisi |
|---|---:|---:|---:|---:|---:|---|
| kuramanime | 5.045 | 1.684 | 3.361 | 33.494 | 1.935 | **Terblokir** (403 Cloudflare di semua domain + 6 proxy) |
| animeindo | 4.645 | 974 | 3.671 | 11.557 | 3.714 | Bisa diakses, antrean besar, **11.404 job belum pernah dicoba** |
| kuronime | 2.528 | 837 | 1.691 | 20.740 | 710 | Sebagian 403, sebagian "server player belum tersedia" |
| otakudesu | 2.408 | 390 | 2.018 | 6.772 | 1.340 | 403 + 400 berulang |
| oploverz | 1.034 | 838 | 196 | 278 | 135 | Sehat, katalog kecil |
| samehadaku | 723 | 621 | 102 | 227 | 30 | Sehat, katalog kecil |

Kesimpulan: **hambatan utama bukan parser, tapi klaim antrean + blokir.**
Kuramanime menyumbang playable terbanyak tetapi sedang mati; animeindo punya
antrean terbesar yang belum tersentuh.

## 2. Rencana per sumber

### 2.1 animeindo — prioritas 1 (bisa diakses, antrean 11.404 belum dicoba)
- Verifikasi antrean: pastikan rotasi sumber selalu aktif (sudah), pantau
  `attempts` naik setelah satu siklus penuh.
- Variasi error yang muncul: "Tidak ada embed Animeindo di halaman episode"
  (struktural → sekarang langsung FAILED, tidak diulang 8×) dan "Byte awal bukan
  video yang dikenal" (stream bukan video valid → cek apakah URL embed berubah
  format).
- Tindakan: jalankan `probe-page` pada 3 halaman episode yang error "tidak ada
  embed" untuk memastikan selectornya belum berubah.

### 2.2 otakudesu — prioritas 2 (403 + 400)
- 403 massal: pakai proxy sekali jalan (sudah ada `triedMirror`), lanjut rotasi
  proxy. Perlu memastikan `reportProxyResult` menandai proxy buruk.
- 400: cek apakah URL pencarian berubah (query param) — kalau ya, perbaiki
  builder URL di adapter.
- Tindakan: `probe-page` 2 URL episode yang 400.

### 2.3 kuronime — prioritas 2 (403 + "Server player belum tersedia")
- "Server player Kuronime belum tersedia" 2.292 → struktural, sekarang FAILED
  langsung. Kurangi beban antrean.
- 403: sumber ini butuh header Referer/Origin asli; coba tambahkan header
  tersebut di client per-sumber (bukan global).
- Tindakan: uji 1 URL dengan header Referer lewat `probe-sources`.

### 2.4 kuramanime — prioritas 3 (sedang diblokir)
- Semua domain (`v20`, `v21`) 403; proxy publik gagal.
- Tindakan: biarkan breaker mem-blokir otomatis (sudah), cek ulang 2×/hari lewat
  `probe-sources`; jangan buang kuota worker untuknya.
- Bonus: parser `discoverPage` sudah dibersihkan dari kartu sampah (`*.jpg`).

### 2.5 oploverz & samehadaku — prioritas 1 (sehat, katalog bisa tumbuh)
- Discovery sudah jalan (oploverz 133 halaman, samehadaku 149 halaman) tetapi
  jumlah anime kecil (1.034 / 723) → cek `hasNextPage` berhenti di halaman
  berapa dan apakah section "completed" ikut di-discover.
- Tindakan: jalankan `probe-page` pada halaman daftar terakhir untuk memastikan
  masih ada halaman berikutnya.

### 2.6 Sumber baru (target 5)
Kandidat yang sudah diuji dan gagal: anoboy.*, animekita.*, nontonanimeid.*,
animesaku.*, animevibe.tv, anichin.vip → 000ERR/403/kosong.
Rencana:
1. Uji ulang kandidat dengan `probe-sources proxy=1` (proxy berganti tiap run).
2. Tambahkan kandidat baru dari daftar situs anime Indonesia yang aktif.
3. Aturan masuk: minimal 1 halaman daftar + 1 halaman episode + 1 stream yang
   benar-benar bisa diputar, dibuktikan lewat run worker (bukan hanya HTTP 200).

## 3. AnimeData — perbaikan teknis

| Masalah | Perbaikan | Status |
|---|---|---|
| Timeout job gagal 20 dtk × 3 | Percobaan ke-2 dst. 10 dtk | sudah di-push |
| Mirror diulang semua percobaan | Mirror cukup sekali | sudah di-push |
| Breaker tidak pernah terbuka | Decay −1 per sukses | sudah di-push |
| Lane klaim dikuasai otakudesu | Rotasi sumber selalu aktif | sudah di-push |
| Kartu rusak jadi judul `*.jpg` | Filter di adapter + worker | sudah di-push |
| Kegagalan struktural diulang 8× | Langsung FAILED | sudah di-push |
| Autopilot buta 403 | `retrying` masuk penyebut | sudah di-push |
| Autopilot tidak jalan (cron) | Dipicu tiap akhir siklus collect | sudah di-push |
| Jadwal hanya cocok judul persis | Kemiripan token Jaccard ≥0,8 | sudah di-push |

Berikutnya:
- **Verifikasi klaim**: setelah satu siklus, cek `attempts > 0` untuk antrean
  animeindo (target: 11.404 → turun).
- **Kecepatan**: ukur job/detik setelah timeout 10 dtk; target ≥1,0 job/dtk.
- **Metrik autopilot**: laporkan success rate per sumber, bukan global.
- **Tingkat keberhasilan**: pakai rasio percobaan (attempt) yang sekarang sudah
  benar dihitung; target >90 % hanya mungkin bila sumber terblokir dikarantina.

## 4. AnimeHub (yas-hub) — perbaikan & pengembangan

- **Jadwal**: `snapshotSchedule()` bergantung penuh pada `schedule.json`; entri
  tumbuh hanya jika PLAYABLE bertambah dan pencocokan AniList berhasil.
- **Playable**: aturan `PLAYABLE` butuh ≥1 episode `VERIFIED`; naik hanya lewat
  verifikasi animeindo/oploverz/samehadaku.
- **Pengaturan**: halaman pengaturan belum punya animasi, belum ada kontrol
  kekuatan animasi, belum ada navigasi cepat dan tombol reset. (dikerjakan di
  ronde ini)
- **Animasi**: `.yh-reveal` hanya dipakai di beberapa berkas; halaman lain tidak
  beranimasi. Transisi halaman memakai View Transitions API dan otomatis
  mematikan `.yh-route-enter`; jika browser tidak mendukung API itu, animasi
  masuk masih ada. Perlu: kontrol kekuatan animasi (`data-motion-gain`),
  `Reveal` di lebih banyak halaman, dan pratinjau ulang di Pengaturan.
