# YASHUB_OPEN_SOURCE_POLICY.md

# Kebijakan Open-Source First Yas-Hub

**Tanggal:** 2026-12-15  
**Workspace:** `C:\Users\ayyas\startup-yashub`  
**Agent:** Kilo Code  
**Target biaya:** Rp0  
**Status:** Keputusan resmi proyek

---

## 1. Tujuan dan cakupan

### Tujuan
Menjamin bahwa setiap MiniApp Yas-Hub dibangun dengan prioritas penggunaan source code terbuka (open source) terlebih dahulu sebelum pengembangan dari nol, sambil menjaga biaya Rp0, isolasi MiniApp, keamanan, dan kompatibilitas dengan arsitektur registry yang ada.

### Cakupan
Kebijakan ini berlaku untuk seluruh MiniApp Yas-Hub, termasuk:
- MiniApp yang sudah tersedia (`file-converter`),
- MiniApp yang sedang dikembangkan,
- MiniApp yang direncanakan (`calculator`, `notes`, `weather`),
- Semua MiniApp baru pada masa mendatang.

---

## 2. Urutan prioritas penggunaan source code

Untuk setiap MiniApp baru atau ditambahkan, urutan prioritas adalah:

1. **Source code open source dengan lisensi yang jelas dan kompatibel** — dievaluasi terlebih dahulu melalui katalog kandidat source code (bagian 5).
2. **Pengembangan dari nol (in-house)** — hanya dilakukan jika tidak ada kandidat open source yang layak atau jika semua kandidat ditolak berdasarkan kriteria penolakan.
3. **Source code dengan lisensi tidak jelas atau proprietary berbayar** — **dilarang** digunakan tanpa persetujuan terpisah dan pengecualian tertulis.

Source code yang sudah ada **tidak dianggap otomatis memenuhi** kebijakan ini. Setiap kandidat harus melalui audit kelayakan terlebih dahulu sebelum diintegrasikan.

---

## 3. Persyaratan lisensi

Hanya source code yang memenuhi semua syarat berikut yang diperbolehkan:

- Lisensi tertera secara eksplisit dan dapat divalidasi (mis. MIT, Apache-2.0, ISC, BSD, atau setara).
- Izin penggunaan, modifikasi, dan distribusi ulang dalam konteks proyek Yas-Hub (Rp0, non-komersial, internal/hub).
- Tidak memaksa pembukaan sumber seluruh proyek Yas-Hub (tidak ada copyleft kuat yang bertentangan dengan tujuan proyek, kecuali dengan persetujuan tertulis).
- Tidak ada keterkaitan dengan merek dagang atau merek layanan yang melarang penggunaan.

Source code dengan lisensi tidak jelas, lisensi proprietary berbayar, atau lisensi yang membatasi penggunaan komersial/modifikasi **dilarang** digunakan.

---

## 4. Standar keamanan dan privasi

Setiap kandidat source code harus diuji terhadap:

- Tidak ada penyimpanan atau pengiriman data pengguna sungguhan ke server eksternal tanpa persetujuan.
- Tidak ada operasi tulis ke database/Supabase/RLS/Auth/OTP tanpa evaluasi keamanan terpisah.
- Tidak ada pembacaan atau penampilan secret/kredensial (termasuk Supabase URL/anon key) dalam kode MiniApp.
- Pemrosesan data file pengguna dilakukan secara lokal di browser jika relevan (seperti File Converter).
- Tidak ada dependency tambahan yang menambah risiko rantai pasok (supply chain).
- Kompatibel dengan target biaya Rp0 (tidak memerlukan layanan berbayar).

---

## 5. Kompatibilitas teknis

Setiap kandidat source code harus:

- Dapat diintegrasikan ke arsitektur MiniApp Yas-Hub tanpa mengubah registry utama, routing, atau isolasi MiniApp.
- Dapat di-wrap dalam `MiniAppWrapper` dan di-resolusi melalui `entry-points.tsx` berdasarkan `entryPoint`.
- Tidak menambah dependency baru ke `package.json` kecuali dengan evaluasi dan persetujuan terpisah.
- Tidak merusak kompatibilitas route `/apps` dan `/apps/[slug]` yang sudah ada.
- Kompatibel dengan Next.js `16.4.6`, React `19.3.1`, dan Tailwind CSS v4 yang dipakai proyek.

---

## 6. Pengelolaan atribusi dan copyright

- Setiap MiniApp yang menggunakan source code eksternal harus mencantumkan atribusi penulis asli dan lisensi dalam dokumentasi MiniApp terkait.
- Copyright asli tidak boleh dihapus atau diubah.
- Jika ada modifikasi, perubahan harus dicatat secara ringkas (apa yang diubah, kapan, dan oleh siapa) tanpa mencantumkan data pribadi pengembang.
- Daftar atribusi terkumpul dalam katalog kandidat source code (bagian 7) dan merujuk ke lisensi asli.

---

## 7. Kriteria penolakan source code

Sebuah kandidat source code ditolak (**rejected**) jika memenuhi salah satu:

- Lisensi tidak jelas, tidak tercantum, atau proprietary berbayar.
- Memerlukan dependency baru yang menambah risiko keamanan atau biaya.
- Mengakses database, Supabase, Auth, OTP, atau environment tanpa evaluasi terpisah.
- Menyimpan atau mengirim data pengguna sungguhan ke luar browser tanpa persetujuan.
- Tidak kompatibel dengan arsitektur MiniApp (tidak dapat di-isolasi per aplikasi).
- Memperluas scope proyek atau mengubah keputusan arsitektur utama tanpa persetujuan.
- Bertentangan dengan target biaya Rp0.

---

## 8. Kondisi yang membolehkan pengembangan dari nol

Pengembangan MiniApp dari nol (in-house) diizinkan jika:

- Tidak ada kandidat open source yang layak setelah audit katalog.
- Semua kandidat open source ditolak berdasarkan kriteria bagian 7.
- Kebutuhan fungsional MiniApp terlalu spesifik dan tidak terpenuhi oleh source code yang ada.
- Pengembangan dari nol memenuhi semua standar keamanan, privasi, kompatibilitas teknis, dan biaya Rp0.

Keputusan pengembangan dari nol harus dicatat dalam katalog kandidat dengan status dan alasan penolakan setiap kandidat yang dievaluasi.

---

## 9. Berlaku untuk semua MiniApp

Kebijakan ini berlaku secara konsisten untuk:

| Kategori | Contoh | Keterangan |
|----------|--------|------------|
| Sudah tersedia | `file-converter` | Audit kelayakan dilakukan terhadap source yang ada. |
| Sedang dikembangkan | (belum ada) | Harus mengikuti kebijakan sebelum diluncurkan. |
| Direncalkan | `calculator`, `notes`, `weather` | Evaluasi kandidat open source sebelum implementasi. |
| Baru di masa depan | (belum ditentukan) | Kebijakan ini berlaku secara otomatis. |

---

## 10. Katalog kandidat source code (standar pencatatan)

Dokumen ini hanya menetapkan **standar pencatatan**; tidak ada source code yang diintegrasikan pada tahap ini.

Setiap kandidat source code untuk MiniApp dicatat dengan informasi berikut:

| Field | Deskripsi |
|-------|-----------|
| Nama MiniApp | Nama MiniApp yang dituju (mis. Kalkulator, Catatan). |
| Nama repositori | Nama repositori source code. |
| URL repositori | Alamat repositori (GitHub/GitLab/etc.). |
| Lisensi | Jenis lisensi (mis. MIT, Apache-2.0). |
| Teknologi | Bahasa dan framework yang digunakan. |
| Aktivitas pemeliharaan | Terakhir diperbarui, frekuensi rilis, status aktif. |
| Dependensi | Daftar dependency utama dan kebutuhan layanan eksternal. |
| Risiko keamanan dan privasi | Evaluasi risiko data, secret, dan rantai pasok. |
| Status | `approved` | `needs-review` | `rejected`. |

Tabel katalog akan ditempatkan dalam dokumen terpisah atau bagian laporan setelah audit kandidat dilakukan. Tahap ini **hanya dokumentasi standar**, tidak ada integrasi source code.

---

## 11. Batasan

- Tidak ada perubahan database, Supabase, Auth, OTP, RLS, atau environment.
- Tidak ada penambahan dependency.
- Tidak ada penghapusan fitur yang sudah ada.
- Tidak ada perubahan source code MiniApp yang sudah ada.
- Tidak ada penggunaan source code dengan lisensi tidak jelas.
- Target biaya tetap Rp0.
- Tidak ada implementasi MiniApp baru tanpa instruksi terpisah.

---

## 12. Integrasi ke dokumentasi proyek

Kebijakan ini adalah keputusan resmi proyek dan telah diintegrasikan ke `YASHUB_PROJECT_STATUS.md` (bagian keputusan arsitektur). Tidak ada duplikasi dokumentasi yang dibuat di luar halaman ini dan `YASHUB_PROJECT_STATUS.md`.

---

## 13. Hal yang perlu diputuskan berikutnya

- Audit kelayakan source code untuk MiniApp `calculator`, `notes`, dan `weather` sebelum implementasi.
- Pembuatan tabel katalog kandidat source code yang aktual.
- Keputusan apakah `file-converter` memenuhi kebijakan ini terhadap source aslinya.
