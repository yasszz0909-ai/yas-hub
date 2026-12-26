# Rencana: Akhiri "Salah Putar" dan "Streaming Tidak Tersedia"

Tanggal: 26 Desember 2026.
Dasar: kode di `src/lib/anime-stream/`, `src/mini-apps/anime-hub/components/AnimePlayer.tsx`,
dan hasil `reports/anime-recheck/episode-mismatch.md` serta `source-coverage.md`.

Tujuan: keluhan "salah putar" dan "streaming tidak tersedia" turun sampai mendekati nol,
dan setiap keluhan yang tersisa punya sebab yang bisa dibaca, bukan tebakan.

## Diagnosis: ada enam lubang, bukan satu

| # | Lubang | Gejala yang muncul | Bukti di repo |
|---|---|---|---|
| 1 | Judul dicocokkan dengan skor, bukan dengan bukti | "Salah putar": judul beda jenis karya atau beda musim | `pickBestMatch` di resolver; ambang `VERIFIED_MATCH_SCORE = 0,9` |
| 2 | Stream tidak diuji sebelum ditampilkan | "Streaming tidak tersedia" padahal catatan sumber "hidup" | cek sumber hanya menguji halaman depan, belum URL video |
| 3 | Satu sumber memegang hampir semua judul | Gangguan satu host = 78,8% katalog mati | `source-coverage.md`: 12.158 judul hanya embed AniPm |
| 4 | Jumlah episode sumber tidak dicek terhadap katalog | Episode tidak ada, atau nomor episode meleset | 501 selisih episode, 228 selisih >= 5 |
| 5 | Keluhan pengguna tidak mengubah keputusan sistem | Judul yang dilaporkan salah tetap disajikan ke pengguna lain | laporan masuk ke tabel, tetapi resolver tidak membacanya |
| 6 | Tidak ada kontrak pesan untuk pengguna | Pesan generik, pengguna tidak tahu harus apa | `phase: "unavailable"`, "Streaming tidak tersedia" |

Urutan kerja di bawah menutup lubang ini satu per satu, dari yang paling murah.

## Aturan tetap (jangan dilanggar selama pengerjaan)

1. `src/lib/anime-stream/sources-config.ts` tetap satu-satunya daftar sumber.
2. Tidak menambah sumber ilegal. SankaVollerei, Wajik, Sansekai, Kuramanime, Anoboy
   tetap di luar. Hasil uji 26 Des: Sanka 404/403 Cloudflare, Sansekai 404, alamat
   `vercel.app` tidak nyata.
3. Setiap perubahan pemutaran harus punya tes di `tests/`.
4. Jangan mengubah ambang skor tanpa angka pembanding sebelum dan sesudah.

## Tahap 0 — Ukur dulu (1 hari, tanpa jaringan)

Buat `scripts/report-stream-failures.mjs`. Masukan: tabel `anime_player_errors` dan
`anime_reports` (laporan salah putar). Keluaran: `reports/stream-failures.md`.

Isi laporan:
- kode galat terbanyak per sumber (`code`, `source`, jumlah),
- judul yang paling sering dilaporkan salah putar,
- judul yang paling sering "tidak tersedia",
- porsi keluhan per sumber.

Selesai bila: laporan ada dan memuat minimal 30 hari data terakhir.
Angka ini jadi garis dasar. Tanpa angka ini, tidak ada cara membuktikan perbaikan.

## Tahap 1 — Gerbang judul tunggal (2 hari, tanpa jaringan)

Masalah: aturan judul tersebar di resolver, normalizer, dan pemutar.

1. Buat `src/lib/anime-stream/match-gate.ts` berisi satu fungsi
   `canPlay({ queryTitle, sourceTitle, queryFormat, sourceFormat, anilistId, malId })`
   yang mengembalikan `{ allowed, score, reason }`.
2. Semua jalur wajib lewat fungsi ini: peta terverifikasi, pencarian judul,
   indeks katalog, dan cek episode.
3. Alas penolakan ditulis jelas: `jenis-berbeda`, `musim-berbeda`, `skor-rendah`,
   `judul-ambigu`.
4. Tes: judul film vs serial, musim 1 vs musim 2, aksen, `tv`, `bd sub`,
   dan satu kasus yang harus lolos (skor 1,0).

Selesai bila: `psql` tidak diperlukan, `npm test` lulus, dan tidak ada jalur pemutaran
yang menghitung skor sendiri di luar `match-gate.ts`.

## Tahap 2 — Uji putar sebelum tayang (3 hari, perlu jaringan)

Masalah: pemutar baru tahu stream rusak setelah pengguna menunggu.

1. Tambah `probeStream(url)` di `src/lib/anime-stream/source-health.ts`:
   `GET` dengan `Range: bytes=0-1`, batas 5 detik, terima 200/206.
   Tolak bila `content-type` bukan `video/*`, `application/vnd.apple.mpegurl`,
   `application/x-mpegurl`, atau `text/html` (berarti halaman blokir).
2. Simpan hasil di tabel `anime_stream_probe` (dibuat di `ensureAnimeHubTables`):
   kunci `sumber + url`, kolom `ok`, `checked_at`, `ttl` 10 menit.
3. Resolver hanya menyajikan kandidat yang lulus probe. Bila tidak ada yang lulus,
   lanjut ke tahap 3 (rantai cadangan), jangan langsung bilang "tidak tersedia".
4. Cek dijalankan di server, bukan di browser, agar hasilnya bisa dipakai bersama.

Selesai bila: satu judul yang stream-nya sudah mati menghasilkan "coba sumber lain",
bukan pemutar kosong. Batas: embed iframe tidak bisa diperiksa isinya. Untuk embed,
cukup periksa status HTTP halaman embed dan catat `blocked` bila 401/403/451.

## Tahap 3 — Rantai cadangan berurutan (2 hari)

1. Resolver mengembalikan daftar kandidat terurut, bukan satu pilihan:
   `mp4` → `hls` → `archive` → `proxy` → `youtube` → `embed`, dengan kandidat yang
   lulus probe lebih dulu.
2. Pemutar mencoba kandidat 1; bila `error` atau tidak ada `loadedmetadata` dalam
   8 detik, pindah otomatis ke kandidat 2, dan tampilkan "Sumber 1 gagal, memakai sumber 2".
3. Catat kandidat yang gagal ke `anime_player_errors` dengan kode `auto-fallback`.
4. Target: porsi judul dengan dua sumber atau lebih naik dari angka dasar
   (`source-coverage.md`) ke minimal 30%.

Selesai bila: matikan satu sumber di lingkungan uji, pemutaran tetap jalan lewat
sumber kedua, dan pesan di layar menyebut sumber pengganti.

## Tahap 4 — Keluhan pengguna langsung mengubah keputusan (2 hari)

Ini yang paling mencegah "drama" berulang.

1. Tabel `anime_source_blocks`: `anime_id`, `source`, `reason`, `until`, `hits`.
2. Tombol "Laporkan salah putar" menulis blokir 24 jam untuk pasangan
   `anime + sumber` itu. Dua laporan dari pengguna berbeda = blokir 7 hari.
3. Resolver membaca daftar blokir dan melewati sumber tersebut.
4. Bila semua sumber diblokir, tampilkan pesan jujur: "Sumber untuk judul ini sedang
   diperbaiki", plus tombol "laporkan lagi".
5. Admin bisa membuka blokir dari `/admin/anime`.

Selesai bila: satu laporan salah putar membuat sumber itu tidak dipakai lagi untuk
judul tersebut, terlihat di log, dan ada tes untuk pembacaan daftar blokir.

## Tahap 5 — Batas jumlah episode (1 hari)

1. `isSourceEpisodeCountCompatible` sudah ada; tambahkan syarat rentang: episode
   pertama dan terakhir sumber harus mencakup nomor yang diminta, dan selisih total
   tidak lebih dari 40% kecuali format film.
2. Tulis nomor episode pertama dan terakhir ke laporan
   `episode-mismatch.md` supaya sebab bisa dibaca tanpa membuka halaman sumber.
3. Selesaikan `docs/CEK_MANUAL_EPISODE.md`. Bila 7 dari 10 baris berstatus
   "sumber pecah per item", baru ubah adapter archive agar menggabungkan grup
   dengan judul sama (lihat `RENCANA_LANJUT_ANIMEHUB.md`).

Selesai bila: sumber yang hanya punya 2 dari 26 episode ditolak, dan tes menutup
kasus itu.

## Tahap 6 — Pesan yang jujur dan bisa ditindak (1 hari)

Ganti satu pesan generik dengan empat pesan yang berbeda:

| Keadaan | Pesan | Tindakan di layar |
|---|---|---|
| Sumber ada, stream mati | "Sumber ini sedang tidak bisa diputar" | Tombol "Coba sumber lain" |
| Semua sumber diblokir | "Sumber judul ini sedang diperbaiki" | Tombol "Laporkan" |
| Judul tidak ada di sumber | "Judul ini belum tersedia di sumber kami" | Tombol "Cari judul lain" |
| Jaringan pengguna lambat | "Koneksi lambat, mencoba ulang" | Hitung mundur 5 detik, coba lagi otomatis |

Selesai bila: tiap keadaan punya jalur uji di pemutar dan tidak ada lagi teks
"Streaming tidak tersedia" tanpa tombol.

## Tahap 7 — Pagar rilis (berulang)

Sebelum setiap deploy yang menyentuh `src/lib/anime-stream/` atau pemutar:

1. `npm test` dan `tsc --noEmit` bersih.
2. Isi `docs/UJI_PEMUTARAN_20_JUDUL.md`: 20 judul, campur TV dan movie, satu musim
   lanjutan, satu judul dengan aksen, satu judul pendek/ambigu.
3. Bandingkan `reports/stream-failures.md` sesudah deploy dengan garis dasar Tahap 0.
4. Bila keluhan naik, kembalikan perubahan sebelum menyentuh hal lain.

## Urutan dan ketergantungan

1. Tahap 0 wajib lebih dulu. Tanpa angka, "berhasil" hanya opini.
2. Tahap 1 tidak butuh jaringan dan menutup penyebab "salah putar" paling besar.
3. Tahap 2 dan 3 berpasangan; probe tanpa cadangan hanya memindahkan keluhan.
4. Tahap 4 sesudah Tahap 3, supaya ada sumber pengganti saat satu sumber diblokir.
5. Tahap 5 dan 6 bisa jalan paralel dengan Tahap 4.
6. Tahap 7 berlaku untuk semua deploy berikutnya.

## Target terukur

| Ukuran | Sekarang | Target |
|---|---|---|
| Keluhan salah putar per 1.000 pemutaran | belum diukur | < 5 |
| Pemutaran berakhir "tidak tersedia" | belum diukur | < 2% |
| Judul dengan dua sumber atau lebih | 9,7% punya stream nyata | >= 30% |
| Waktu sampai pesan gagal muncul | tidak dibatasi | <= 10 detik |
| Laporan salah putar yang berulang pada judul sama | tidak dicegah | 0 setelah 24 jam |

## Risiko

- Probe dari server bisa diblokir Cloudflare, sedangkan browser pengguna tidak.
  Karena itu probe embed hanya mencatat, tidak memblokir permanen.
- Memblokir sumber setelah laporan bisa disalahgunakan. Batas: satu laporan = 24 jam,
  dan admin bisa membuka.
- Menggabungkan grup archive bisa mencampur dua seri berjudul sama. Tes wajib ada.
- Angka "sekarang" belum ada untuk dua baris pertama. Itu alasan Tahap 0.
