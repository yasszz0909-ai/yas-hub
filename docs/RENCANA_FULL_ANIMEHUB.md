# Rencana Lengkap: AnimeHub Lancar dan Berfungsi Penuh

Tanggal: 26 Desember 2026.
Dasar: `docs/RENCANA_LANJUT_ANIMEHUB.md`, `docs/RENCANA_ANTI_DRAMA_STREAMING.md`,
`docs/KANDIDAT_SUMBER_LEGAL.md`, dan kode saat ini.

## Status saat ini

Sudah selesai di kode:
- P0-2: skor judul diperbaiki (aksen, kata kemasan, beda jenis karya).
- P0-3: laporan selisih episode (501 selisih, 228 >= 5).
- P0-1: `sourceCount` di resolver, laporan cakupan sumber.
- P0-4: status `blocked` untuk 401/403/451, label di `/admin/kesehatan`.
- P1-5: riwayat cek sumber 7 hari + tren di admin.
- P1-6: panduan penjadwal kedua.
- P2-8: panel laporan di `/admin/anime`.
- Migrasi 017 dan 018 sudah dipasang pengguna.
- Tahap 1 anti-drama: `match-gate.ts` + tes + terpasang di jalur terverifikasi.

Belum selesai:
- Commit `8d9da07` sudah di-push, tetapi belum digabung ke `master` dan belum deploy.
- Isi `docs/CEK_MANUAL_EPISODE.md` dan `docs/UJI_PEMUTARAN_20_JUDUL.md` kosong.
- Tampilan admin belum diverifikasi (butuh login admin).
- Adapter archive belum diubah (menunggu 10 baris cek manual).

## Gerbang 0 — Push, deploy, bukti kode baru hidup (pengguna)

1. Gabungkan branch ke `master`, lalu deploy.
2. Buka `/admin/kesehatan`. Harus muncul "Tren 7 hari" setelah cek pertama jalan.
3. Lihat label sumber AniPm. Harus "diblokir", bukan "hidup", bila balasannya 403.

Selesai bila: tren tampil dan minimal satu label diblokir.

## Fase 1 — Gerbang judul tunggal (SELESAI)

- `match-gate.ts` jadi satu pintu keputusan "boleh putar".
- Terpasang di jalur terverifikasi.
- Sisa: pasang ke pencarian judul dan indeks katalog (Tahap 1b).

## Fase 1b — Pasang gerbang ke semua jalur (2 hari, tanpa jaringan)

1. `resolveViaSearch` memakai `canPlay` sebelum menerima hasil.
2. `catalog-index.ts` memakai `canPlay` untuk badge "bisa ditonton".
3. Tes: satu judul yang cocok lewat skor tetapi gagal musim tetap ditolak.

Selesai bila: tidak ada jalur yang menghitung skor sendiri di luar `match-gate.ts`.

## Fase 2 — Uji stream sebelum tayang (3 hari, perlu jaringan)

1. Tambah `probeStream(url)` di `source-health.ts`: `GET` 1 byte, batas 5 detik,
   terima 200/206, tolak bila `content-type` bukan video.
2. Simpan hasil di tabel `anime_stream_probe` (dibuat di `ensureAnimeHubTables`),
   TTL 10 menit.
3. Resolver hanya menyajikan kandidat yang lulus probe.

Selesai bila: judul dengan stream mati menghasilkan "coba sumber lain", bukan pemutar kosong.

## Fase 3 — Rantai cadangan + pesan jujur (2 hari)

1. Resolver mengembalikan daftar kandidat terurut: mp4 → hls → archive → proxy →
   youtube → embed, yang lulus probe lebih dulu.
2. Pemutar mencoba kandidat berikutnya otomatis bila gagal dalam 8 detik, dan
   menampilkan "Sumber 1 gagal, memakai sumber 2".
3. Ganti pesan generik dengan empat pesan berbeda + tombol (lihat
   `RENCANA_ANTI_DRAMA_STREAMING.md` Fase 6).

Target: pemutaran berakhir "tidak tersedia" < 2%.

## Fase 4 — Blokir per judul setelah laporan (2 hari)

1. Tabel `anime_source_blocks`: `anime_id`, `source`, `reason`, `until`, `hits`.
2. Tombol "Laporkan salah putar" menulis blokir 24 jam; dua laporan berbeda = 7 hari.
3. Resolver melewati sumber yang diblokir. Bila semua diblokir, tampilkan
   "Sumber judul ini sedang diperbaiki".
4. Admin bisa membuka blokir dari `/admin/anime`.

Target: laporan salah putar yang berulang pada judul sama = 0 setelah 24 jam.

## Fase 5 — Batas jumlah episode (1 hari)

1. `isSourceEpisodeCountCompatible` ditambah syarat rentang: episode pertama dan
   terakhir sumber harus mencakup nomor yang diminta; selisih total <= 40%
   kecuali format film.
2. Tulis nomor episode pertama dan terakhir ke `episode-mismatch.md`.
3. Selesaikan `docs/CEK_MANUAL_EPISODE.md`.

## Fase 6 — Internet Archive (tanpa jaringan untuk kode, butuh 10 baris manual)

1. Isi 10 baris cek manual (5 terpendek, 5 terpanjang).
2. Bila >= 7 baris berstatus "sumber pecah per item": ubah `ArchiveAdapter.getEpisodes`
   agar menggabungkan semua grup dengan judul sama, dedupe nomor episode, cap 5000,
   dengan tes baru.
3. Ukur ulang sampel 20 judul archive.

## Fase 7 — Otakudesu dan Nimegami (butuh bukti halaman)

1. Buka 5 baris Otakudesu dan 5 baris Nimegami dari laporan.
2. Bedakan tiga sebab: daftar mulai dari 0, episode spesial tidak dihitung,
   adapter berhenti di batch.
3. Tambah kolom nomor episode pertama dan terakhir di laporan.

Jangan ubah pemutar sebelum sebabnya jelas.

## Fase 8 — Ukur cadangan berantai (1 kali jaringan)

1. Tambah kolom `sourceCount` di `scripts/anime-recheck.mjs` (koordinasi dulu).
2. Jalankan 300 judul campur TV dan MOVIE.
3. Hitung porsi judul dengan `sourceCount >= 2`.

Target awal: 30% (boleh disesuaikan setelah angka dasar terlihat).

## Fase 9 — Cek embed per sumber (hati-hati)

1. Tambah kolom `embedStatus` terpisah dari `ok`. Uji satu contoh URL embed per
   sumber yang punya `embedPath`.
2. Jangan kirim peringatan minggu pertama. Kumpulkan data dulu.
3. Nyalakan peringatan hanya bila sumber yang sama gagal 3 kali berturut-turut.

## Fase 10 — Sumber baru (Commons)

1. Tambah entri `commons` di `sources-config.ts` dengan `adapter: "archive"` (pola
   API mirip: cari file, ambil URL, putar langsung).
2. Batasi pada file berlisensi domain publik/CC, simpan nama lisensi.
3. Uji 10 film klasik sebelum mengaktifkan.

AniPub tidak ditambah sebagai sumber utama (pencarian hanya cocok persis,
episode dipetakan berurutan). Bisa dipakai sebagai cadangan terakhir (embed)
dengan label "eksperimental" bila diinginkan.

## Fase 11 — Verifikasi oleh pengguna

1. Isi `docs/UJI_PEMUTARAN_20_JUDUL.md` dari jaringan rumah.
2. Cek `/admin/kesehatan`: tren, label diblokir, peringatan pindah host.
3. Cek watchlist: status tonton dan jumlah episode tersimpan setelah migrasi 017.
4. Cek laporan salah putar muncul di `/admin/anime` setelah menekan tombol di pemutar.

## Fase 12 — Kebersihan

1. Perbarui README: label "diblokir", tren 7 hari, skrip laporan baru.
2. Tambah peringatan `blocked` di workflow GitHub Actions (sekarang hanya `!ok`).
3. Pindahkan JSON tahap recheck ke artifact GitHub, pertahankan `summary.md` dan
   dua laporan baru.
4. Ukur durasi cek sumber di produksi; naikkan batas bila perlu.

## Target terukur

| Ukuran | Sekarang | Target |
|---|---|---|
| Keluhan salah putar per 1.000 pemutaran | belum diukur | < 5 |
| Pemutaran berakhir "tidak tersedia" | belum diukur | < 2% |
| Judul dengan dua sumber atau lebih | 9,7% punya stream nyata | >= 30% |
| Waktu sampai pesan gagal muncul | tidak dibatasi | <= 10 detik |
| Laporan salah putar berulang pada judul sama | tidak dicegah | 0 setelah 24 jam |

## Urutan dan ketergantungan

1. Gerbang 0 dulu, karena semua pengukuran memakai kode baru.
2. Fase 1b tanpa jaringan, bisa paralel dengan Gerbang 0.
3. Fase 2 dan 3 berpasangan.
4. Fase 4 setelah Fase 3.
5. Fase 5 dan 6 bisa paralel dengan Fase 4.
6. Fase 7 sesudah Fase 6.
7. Fase 8 dan 9 setelah angka dasar ada.
8. Fase 10, 11, 12 terakhir.

## Risiko yang membatasi

- VM ini diblokir Cloudflare oleh AniPm dan Otakudesu. Uji pemutaran nyata harus
  dari jaringan pengguna.
- Halaman admin butuh sesi admin.
- Skrip `anime-recheck.mjs` mungkin sedang dipakai AI lain; koordinasi dulu.
- Jadwal GitHub Actions mati setelah 60 hari tanpa aktivitas repo.
- Menggabungkan grup archive bisa mencampur dua seri berjudul sama. Tes wajib ada.
- Menambah AniPub berisiko salah putar (pencarian exact-only, episode posisional).