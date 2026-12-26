# Rencana Lanjutan AnimeHub

Tanggal: 25 Desember 2026, diperbarui 26 Desember 2026.
Dasar: hasil recheck 16 tahap (`reports/anime-recheck/summary.md`) dan status kode fase 1–5.

Status: P0 butir 2 sudah diubah di kode dan lulus tes. Butir lain masih rencana.

## Hasil kerja 26 Desember 2026

- P0-2: skor judul diperbaiki. Beda jenis karya (movie/film/ova/special)
  dibatasi skor 0,6. `npm test` lulus 129 tes.
- P0-3: `scripts/report-episode-mismatch.mjs` dibuat. Hasil ada di
  `reports/anime-recheck/episode-mismatch.md`: 15.202 judul dibandingkan,
  501 selisih, 228 selisih >= 5, 283 sumber lebih pendek, 218 lebih panjang.
  Kolom cek manual belum diisi (butuh buka halaman sumber).
- P0-1: `scripts/report-source-coverage.mjs` dibuat. Hasil ada di
  `reports/anime-recheck/source-coverage.md`: 14.930 judul hanya embed (96,8%),
  1.494 punya stream nyata (9,7%), 6.238 judul embed-only dengan 12 episode
  atau lebih. Resolver kini mencatat `sourceCount` (jumlah sumber yang memberi
  kandidat valid).
- P0-4: sumber yang membalas 401/403/451 ditandai `blocked`, bukan "hidup".
  Halaman `/admin/kesehatan` menampilkan label "diblokir".
- P1-5: tabel `anime_source_check_history` dibuat otomatis, disimpan 7 hari,
  dan ditampilkan sebagai tren di `/admin/kesehatan`.
- P1-6: panduan penjadwal kedua ada di `docs/PENJADWAL_KEDUA.md`.
- P2-8: panel laporan sudah ada di `/admin/anime` (daftar laporan, galat
  pemutar, dan kondisi sumber). Tidak perlu halaman baru.
- Masih butuh pengguna: jalankan migrasi 017/018, cek tampilan admin, dan uji
  putar 20 judul dari jaringan pengguna.

## Bukti yang dipakai

- 15.424 anime status `ok`, tetapi 12.158 (78,8%) hanya punya embed AniPm. Stream nyata (hls/mp4) hanya 1.494 (9,7%).
- 10 judul cocok dengan skor < 1. Polanya: embel-embel di judul sumber (`movie`, `tv`,
  `bd sub`, `s1`, `s2`) dan diakritik (`Übel Blatt`).
- Klaim "501 anime beda jumlah episode dari katalog" tidak bisa dihitung ulang dari JSON,
  karena total episode katalog tidak disimpan di item.
- VidSrc membalas 403 saat cek host, tetapi tetap dihitung hidup.
- Jadwal cek sumber memakai GitHub Actions. Jadwal otomatis GitHub mati setelah 60 hari
  tanpa aktivitas repo.

## P0 — Kebenaran pemutaran

1. **Cadangan berantai saat embed AniPm gagal.**
   Saat ini satu sumber memegang 78,8% judul. Tambahkan urutan cadangan
   (AniPm → sumber lain → Internet Archive) dan catat sumber mana yang dipakai.
   Ukur: persentase judul dengan minimal dua sumber. Target awal 30%.

2. **Perbaiki 10 judul skor < 1. — SELESAI DI KODE (25 Desember 2026)**
   - Aksen dibuang sebelum skor dihitung (`Übel Blatt` = `ubel blatt`), skor naik 0,947 → 1.
   - Kata tambahan sumber `tv`, `bd sub`, `double`, `batch`, dst. dibuang dari kedua
     pihak. Skor naik 0,90–0,94 → 0,95 untuk 5 judul.
   - Beda jenis karya (`movie`, `film`, `ova`, `special`) tidak lagi lolos: skor
     dibatasi 0,6, jadi serial dan filmnya tidak dianggap sama walaupun judulnya mirip.
     Kata kemasan seperti `tv` dan `bd sub` tetap diabaikan (skor 0,95).
   - Musim bentuk `sN` kini dibaca sebagai musim. Judul tanpa penanda musim tidak lagi
     mendapat penalti bila sumber menulis `s1`.
   - Catatan: aturan ini membuat 2 judul (Kobayashi Maidragon S, Slime Sono ni) turun di
     bawah 0,9 karena sumbernya menulis `s2`. Keduanya memang musim 2, tetapi judul
     AniList-nya tanpa penanda musim. Perlu entri peta terverifikasi bila sumber tetap
     dipakai.
   - Fungsi `titleSimilarity` dan `stripSourceQualifiers` pindah ke `title-normalizer.ts`
     agar bisa diuji. Tes ada di `tests/anime-title-normalizer.test.mjs`.

3. **Audit selisih episode. — BISA DIKERJAKAN SEKARANG**
   Dugaan lama salah: total episode katalog ternyata ada di
   `reports/anime-recheck/catalog.json` dan `catalog-extra.json`. Skrip perubahan
   `anime-recheck.mjs` tidak diperlukan. Hitungan ulang dari JSON yang ada:
   15.202 anime punya total episode di kedua sisi, 501 berbeda, 228 berbeda >= 5.
   Contoh: `Initial D` katalog 26, sumber 2; `Love Hina` katalog 24, sumber 29.
   Langkah: buat `scripts/report-episode-mismatch.mjs` yang membaca JSON itu,
   tulis `reports/episode-mismatch.md`, lalu periksa manual 10 baris pertama
   (5 lebih pendek, 5 lebih panjang) di halaman sumber sebelum angka dipakai.

4. **Tangani VidSrc 403.**
   Bedakan "host hidup" dari "embed bisa dipakai". Jangan tampilkan pemutar kalau
   iframe menolak; arahkan ke sumber lain dan catat di laporan salah putar.

## P1 — Pemantauan

5. **Riwayat cek sumber. — SELESAI DI KODE** Simpan 7 hari, tampil sebagai tren di
   `/admin/kesehatan`. Notifikasi webhook bila host pindah domain belum dibuat.

6. **Lapis kedua penjadwalan. — PANDUAN SIAP** Lihat `docs/PENJADWAL_KEDUA.md`.
   Pemasangan butuh akun cron-job.org milik pengguna.

7. **Uji embed, bukan hanya host.** Cek URL embed utama per sumber, bukan hanya halaman
   depan. Perlu hati-hati: banyak host memblokir permintaan dari server.

## P2 — Data dan pengalaman pengguna

8. **Panel laporan salah putar. — SUDAH ADA** `/admin/anime` menampilkan laporan,
   galat pemutar, dan kondisi sumber. Status tiket dan tombol "perbaiki peta sumber"
   belum ada; keduanya butuh kolom baru di database.

9. **Verifikasi tampilan yang belum dilihat.** `/admin/kesehatan` (peringatan pindah
   host), kartu Watchlist, saran populer, dan resume pemutar. Semua butuh login admin
   dan tidak bisa dicek dari VM ini.

10. **Uji pemutaran nyata 20 judul.** Isi kolom hasil di
    `docs/UJI_PEMUTARAN_20_JUDUL.md` dari jaringan pengguna.

## P3 — Teknis dan kebersihan

11. **Migrasi tertunda.** Jalankan `20261225_017` dan `20261225_018` di Supabase
    SQL Editor. Build baru menulis kolom `source_provider`.

12. **Ukuran repo.** `reports/anime-recheck` berukuran 12 MB dan pack git 49,65 MiB.
    Belum diubah: memindahkan 16 JSON tahap ke artifact GitHub butuh akses riwayat
    dan bisa mengganggu pemeriksaan ulang yang sedang jalan. Laporan baru
    (`episode-mismatch.md`, `source-coverage.md`) tetap kecil dan ikut repo.

13. **Batas waktu cek sumber.** Probe memakai 8 detik per sumber dan `maxDuration = 60`.
    Ukur durasi nyata di produksi; naikkan bila sumber makin lambat.

## Rencana berikutnya (urutan kerja)

Urutan ini dipilih karena makin ke bawah makin butuh akun atau login pengguna.

### Langkah 1 — Commit P0-2 (butuh izin pengguna)

Berkas: `src/lib/anime-stream/resolver.ts`,
`src/lib/anime-stream/title-normalizer.ts`, `tests/anime-title-normalizer.test.mjs`,
`docs/RENCANA_LANJUT_ANIMEHUB.md`.
Jangan sertakan `next-env.d.ts` dan `tmp/`.
Selesai bila: `npm test` lulus dan commit masuk tanpa dua berkas itu.

### Langkah 2 — Audit selisih episode (tanpa jaringan)

1. Buat `scripts/report-episode-mismatch.mjs`: baca `catalog.json`,
   `catalog-extra.json`, dan semua `stage-*.json`; tulis
   `reports/episode-mismatch.md` dengan dua tabel (sumber lebih pendek, sumber
   lebih panjang), urut selisih terbesar.
2. Periksa manual 10 baris pertama ke halaman sumber. Tandai "cocok",
   "sumber kurang episode", atau "katalog salah".
3. Baru putuskan: perbaiki peta sumber, atau biarkan dan catat sebagai batas sumber.

Selesai bila: laporan ada, 501/228 cocok dengan hitungan ulang, dan 10 baris
punya status manual. Belum ada perubahan kode pemutaran di langkah ini.

### Langkah 3 — Cadangan berantai (P0-1)

Fakta: `resolveAnimeStream` sudah menjalankan semua sumber aktif secara paralel
dan mengurutkan hasil: mp4, hls, archive, proxy, youtube, lalu embed. Jadi yang
kurang bukan urutan, tetapi ukuran dan pencatatan.

1. Buat `scripts/report-source-coverage.mjs` yang memakai indeks judul katalog
   untuk menghitung berapa judul punya 1, 2, atau lebih sumber. Tulis
   `reports/source-coverage.md`. Ini angka dasar sebelum kode diubah.
2. Tambah kolom jumlah sumber per judul di hasil resolver (mis. `sourceCount`)
   dan simpan di laporan recheck berikutnya.
3. Baru tambah urutan cadangan eksplisit bila angka dasar menunjukkan satu
   sumber memegang hampir semua judul.

Selesai bila: angka dasar ada, dan minimal 30% judul punya dua sumber atau
lebih (atau ada alasan tertulis bila target tidak tercapai).

### Langkah 4 — VidSrc 403 (P0-4)

Pisahkan "host hidup" dari "embed bisa dipakai". Simpan status `blocked` di
`SourceProbeResult`, jangan tampilkan pemutar untuk embed yang menolak, dan
catat di laporan salah putar. Berkas: `src/lib/anime-stream/source-checks.ts`,
route cek, dan halaman `/admin/kesehatan`.
Selesai bila: sumber 403 tidak lagi dihitung hidup.

### Langkah 5 — Riwayat 7 hari dan penjadwal kedua (P1-5, P1-6)

1. Tabel riwayat dibuat otomatis di `ensureAnimeHubTables` (tanpa migrasi manual).
2. Simpan tiap hasil cek, hapus baris lebih tua dari 7 hari.
3. Tampilkan tren di `/admin/kesehatan`.
4. Siapkan panduan cron-job.org (butuh akun pengguna) sebagai penjadwal kedua.

### Langkah 6 — Panel laporan dan verifikasi tampilan (P2)

Halaman admin laporan salah putar. Verifikasi `/admin/kesehatan`, watchlist,
dan resume butuh login admin, jadi dikerjakan bersama pengguna.

### Langkah 7 — Kebersihan (P3)

Migrasi `017`/`018` di Supabase, pemindahan JSON recheck ke artifact, dan ukur
durasi cek sumber di produksi.

## Risiko yang membatasi rencana

- VM ini diblokir Cloudflare oleh AniPm dan Otakudesu. Uji pemutaran nyata harus
  dari jaringan pengguna.
- Halaman admin butuh sesi admin. Tanpa itu, tampilan tidak bisa dilihat dari sini.
- Skrip `anime-recheck.mjs` mungkin sedang dipakai AI lain. Langkah 2 sengaja
  tidak mengubah skrip itu.
- Jadwal GitHub Actions mati setelah 60 hari tanpa aktivitas repo. Itu alasan
  Langkah 5 butir 4.
