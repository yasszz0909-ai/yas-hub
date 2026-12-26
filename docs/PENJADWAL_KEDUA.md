# Penjadwal Kedua untuk Cek Sumber

Tujuan: cek sumber tetap jalan bila jadwal GitHub Actions berhenti. GitHub
mematikan jadwal otomatis setelah 60 hari tanpa aktivitas repo.

Alamat yang dipanggil sama dengan penjadwal GitHub:

```
GET https://<domain-anda>/api/anime-hub/source-health/check
Authorization: Bearer <CRON_SECRET>
```

Cara memasang di cron-job.org (gratis, perlu akun):

1. Masuk ke cron-job.org, buat cron job baru.
2. Isi URL seperti di atas, pilih metode GET.
3. Buka bagian header, tambah `Authorization` dengan nilai `Bearer <CRON_SECRET>`.
   Nilai secret sama dengan secret di GitHub Actions. Jangan tulis secret di repo.
4. Jadwal: setiap 30 menit. Zona waktu bebas.
5. Simpan, lalu tekan "Test run". Hasil harus HTTP 200 dan berisi daftar sumber.
6. Nyalakan notifikasi email bila hasil bukan 200.

Batas paket gratis cron-job.org: menit minimal 1, jumlah job terbatas. Satu job
cukup untuk AnimeHub.

Cara memeriksa hasilnya: buka `/admin/kesehatan` sebagai admin. Bagian "Tren 7
hari" menampilkan cek terakhir. Bila penjadwal berhenti, daftar tren tidak
bertambah.

Catatan: endpoint ini hanya memeriksa host sumber, bukan pemutaran video. Sumber
yang membalas 401/403/451 ditandai "diblokir", bukan "hidup".
