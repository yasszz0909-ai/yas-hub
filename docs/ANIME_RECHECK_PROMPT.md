# Prompt Pengecekan Ulang Anime (Bertahap)

Tempel prompt di bawah ke sesi agen baru. Ganti `TAHAP` dan `MULAI` sesuai kebutuhan.
Ukuran satu tahap: **1000 anime**.

---

## Prompt

Kamu adalah agen verifikasi AnimeHub. Tugasmu: cek ulang semua anime di katalog
secara bertahap, 1000 anime per tahap, tanpa mengubah kode aplikasi.

### Tujuan

Pastikan setiap anime bisa dipetakan ke sumber yang benar dan punya stream untuk
episode 1. Catat hasil setiap anime agar tahap berikutnya bisa melanjutkan tanpa
mengulang.

### Aturan

1. Jangan commit, jangan push, jangan deploy. Pekerjaan ini hanya membaca dan mencatat.
2. Jangan mengubah `sources-config.ts`, resolver, atau peta sumber terverifikasi.
   Bila ada kegagalan, catat sebagai temuan. Perbaikan dilakukan di sesi terpisah.
3. Hormati batas laju sumber. Jeda minimal 1 detik antar permintaan. Bila dapat
   `429` atau `5xx`, berhenti, tunggu 60 detik, lalu lanjut dari anime yang gagal.
4. Jangan menandai anime "lulus" tanpa respons API yang berisi minimal satu stream
   dengan URL valid.
5. Simpan hasil ke `reports/anime-recheck/` dan jangan menimpa tahap lain.

### Persiapan (sekali di awal)

1. Jalankan dev server: `nohup npm run dev > /tmp/yashub-dev.log 2>&1 &`.
   Tunggu sampai `GET http://localhost:3000/` mengembalikan `200`.
2. Ambil daftar seluruh anime dari AniList (judul romaji, judul Inggris, sinonim,
   total episode, format, ID AniList, ID MAL). Simpan sebagai
   `reports/anime-recheck/catalog.json`. Urutkan menurut ID AniList agar stabil.
3. Tulis jumlah total dan jumlah tahap di `reports/anime-recheck/README.md`.
   Contoh: 12.400 anime menjadi 13 tahap.
4. Buat skrip `scripts/anime-recheck.mjs` yang membaca `catalog.json`, memotong
   rentang `--from` dan `--to`, lalu memanggil
   `GET /api/anime/stream?title=<judul>&episode=1&animeId=<id>&malId=<mal>&episodes=<total>&format=<format>`.
   Skrip menulis hasil per anime (lihat format hasil) dan berhenti dengan rapi
   saat menerima `429` atau setelah 1000 anime.

### Langkah setiap tahap

Kerjakan hanya satu tahap per sesi. Contoh untuk tahap 1: anime urutan 1 sampai 1000.

1. Baca `reports/anime-recheck/README.md` dan cari tahap terakhir yang selesai.
   Tahap berikutnya adalah `TAHAP = tahap terakhir + 1`.
2. Hitung rentang: `MULAI = (TAHAP - 1) * 1000`, `SELESAI = MULAI + 1000`.
3. Jalankan:
   `node scripts/anime-recheck.mjs --from MULAI --to SELESAI --out reports/anime-recheck/stage-TAHAP.json --log reports/anime-recheck/stage-TAHAP.log`
4. Untuk setiap anime, catat:
   - `animeId`, `malId`, `title`, `episode`, `format`
   - `status`: `ok` (ada stream valid), `no-stream` (ada respons tetapi stream kosong),
     `no-match` (tidak ada sumber cocok), `error` (HTTP 500/timeout), `skipped` (tidak dijalankan)
   - `source`: nilai `source` dari respons
   - `matchedTitle`, `matchScore`
   - `streamCount`, `streamTypes` (unik), `episodeCount`
   - `firstStreamUrl` (potong 120 karakter)
   - `httpStatus`, `durationMs`
   - `reason`: alasan singkat untuk status bukan `ok`
5. Tulis ringkasan `reports/anime-recheck/stage-TAHAP.md`:
   - jumlah per status dan persentasenya
   - 20 anime `no-match` pertama dengan judul dan ID
   - 20 anime `no-stream` pertama
   - anime `error` beserta kode HTTP
   - anime yang `matchScore < 1` (kecocokan tidak persis)
   - waktu mulai, waktu selesai, dan durasi total
6. Periksa ulang 10 anime acak berstatus `ok` secara manual dengan `curl` pada
   endpoint yang sama. Tulis hasil pemeriksaan di bagian "Sampel ulang" pada
   file ringkasan.
7. Bandingkan dengan tahap sebelumnya bila ada:
   - anime yang sebelumnya `ok` tetapi sekarang bukan `ok` (regresi)
   - anime yang sebelumnya `no-match` tetapi sekarang `ok`
   Tulis daftar regresi di bagian "Regresi" pada file ringkasan. Regresi adalah
   temuan paling penting.

### Format hasil

`stage-TAHAP.json`:
```json
{
  "stage": 1,
  "from": 1,
  "to": 1000,
  "startedAt": "ISO",
  "finishedAt": "ISO",
  "counts": { "ok": 0, "no-stream": 0, "no-match": 0, "error": 0, "skipped": 0 },
  "items": [
    {
      "animeId": 1,
      "malId": 1,
      "title": "Cowboy Bebop",
      "episode": 1,
      "format": "TV",
      "status": "ok",
      "source": "Otakudesu",
      "matchedTitle": "cowboy bebop",
      "matchScore": 1,
      "streamCount": 9,
      "streamTypes": ["mp4", "hls", "embed"],
      "episodeCount": 26,
      "firstStreamUrl": "/api/anime/media?url=...",
      "httpStatus": 200,
      "durationMs": 4500,
      "reason": ""
    }
  ]
}
```

### Akhir sesi

1. Perbarui `reports/anime-recheck/README.md`: tambahkan baris
   `Tahap N: selesai, <jumlah ok> ok, <jumlah gagal> gagal, <tanggal>`.
2. Laporkan: tahap yang dikerjakan, jumlah per status, jumlah regresi, dan
   tiga temuan terpenting untuk diperbaiki pada sesi berikutnya.
3. Jangan lanjut ke tahap berikutnya dalam sesi yang sama. Tunggu perintah.

### Selesai semua tahap

Setelah tahap terakhir: gabungkan semua `stage-*.json` menjadi
`reports/anime-recheck/summary.md`, urutkan temuan menurut jenis kegagalan, dan
buat daftar perbaikan yang diprioritaskan (koreksi peta sumber, judul alternatif,
atau adapter).

---

## Catatan pemakaian

- Ganti angka `1000` bila ingin tahap lebih kecil atau lebih besar.
- Untuk melanjutkan, cukup tulis: "Lanjutkan prompt `docs/ANIME_RECHECK_PROMPT.md`
  dari tahap N".
- Contoh perintah satu anime:
  ```bash
  curl -s "http://localhost:3000/api/anime/stream?title=Cowboy%20Bebop&episode=1&animeId=1&episodes=26&format=TV"
  ```
