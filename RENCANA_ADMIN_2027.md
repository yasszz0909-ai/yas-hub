# Rencana Super Upgrade Admin Yas Hub 2027

Tujuan: Admin berubah dari kumpulan halaman CRUD menjadi **Mission Control** —
satu tempat untuk memantau, mengelola, dan memperbaiki Yas Hub. Tanpa emoji,
tanpa AI image, semua ikon garis (Lucide).

---

## 1. Audit kondisi sekarang

| Bagian | Kondisi | Masalah |
|---|---|---|
| Navigasi | Baris chip horizontal yang wrap | 10 item, tidak ada grup, sulit di mobile |
| Tabel | Dibuat manual di tiap halaman | Gaya dan perilaku beda-beda, tanpa sort/filter/bulk |
| Overview | Kartu angka statis | Tidak ada tren, tidak ada "apa yang perlu saya lakukan" |
| Monitoring | Kartu angka + tabel | Tidak ada grafik, tautan ke GitHub Actions masih mentah |
| Status Katalog | Ringkasan katalog | Belum ada aksi (dispatch perbaikan) dari UI |
| Form | Modal per halaman | Validasi tidak seragam, tanpa konfirmasi destruktif |
| Umpan balik | Alert teks | Tidak ada toast/undo, tidak ada skeleton |
| Keamanan | `requireAdmin` di layout | Belum ada peran granular, belum ada audit otomatis |
| Mobile | Tabel scroll horizontal | Tidak nyaman |

Yang sudah bagus dan dipertahankan: guard `requireAdmin` di layout, pemisahan
halaman per domain, `force-dynamic` pada admin, tabel status katalog.

---

## 2. Arah desain: "Mission Control"

- **Shell kiri** (sidebar 240 px) dengan 4 grup:
  - *Pantau* — Overview, Monitoring, Status Katalog
  - *Kelola* — MiniApps, Users, Developers
  - *Konten* — Announcements, Changelog, Submissions
  - *Sistem* — Audit Logs, Pengaturan Admin
- **Topbar**: breadcrumb, kotak pencarian global, tombol Command Palette
  (Ctrl/⌘+K), indikator lingkungan (Production), menu akun.
- **Kepadatan tinggi**: baris tabel 36 px, font 13 px, ID memakai font mono
  (`tabular-nums`).
- **Warna**: netral berkontras tinggi; hanya status yang berwarna
  (hijau=aktif, kuning=menunggu, merah=gagal, biru=proses).
- **Latar**: gelap-ke-terang berlapis; latar hidup kanvas boleh dipakai
  sangat tipis (opacity 0.25) agar tidak mengganggu bacaan.

---

## 3. Fondasi komponen (dibuat sekali, dipakai semua halaman)

| Komponen | Isi |
|---|---|
| `AdminShell` | Sidebar, topbar, breadcrumb, slot halaman, state sidebar mobile |
| `PageHeader` | eyebrow → judul → deskripsi → aksi kanan |
| `DataTable` | sort per kolom, filter, pencarian, pagination server, pilih banyak, aksi massal, density, skeleton, empty state, state tersimpan di URL |
| `Sheet` (drawer) | edit cepat tanpa pindah halaman |
| `ConfirmDialog` | konfirmasi destruktif, wajib mengetik nama untuk aksi berat |
| `StatCard` | nilai + delta persen + sparkline SVG |
| `Chart` | grafik garis/batang SVG ringan (tanpa pustaka) |
| `StatusDot` + `Badge` | status konsisten di semua tabel |
| `CommandPalette` | navigasi cepat + aksi (buka mini app, setujui submission, dll) |
| `Toast` | hasil aksi, dengan tombol Undo untuk hapus ringan |
| `AdminGuard` | cek peran di server per halaman aksi |

---

## 4. Rencana per halaman

### 4.1 Overview
- 4 KPI: total MiniApp, aktif, review menunggu, error 24 jam.
- Grafik 14 hari: instalasi MiniApp dan pengunjung.
- Panel **"Perlu tindakan"**: submission baru, error monitoring, anomali audit.
- Aktivitas terbaru (10 baris, aktor + aksi + waktu).

### 4.2 MiniApps
- `DataTable`: ikon (AppIcon), nama, slug, kategori, status, versi, aksi.
- Filter status + kategori + pencarian; sort nama/versi/update.
- Aksi massal: aktifkan, sembunyikan, ubah kategori.
- Toggle status langsung di baris (optimistic + toast).
- Drawer edit: semua field, validasi inline, ikon memakai *icon key* (bukan emoji).

### 4.3 Submissions & Developers
- Antrean review: kartu preview MiniApp + metadata pengirim.
- Tombol Setujui / Tolak dengan alasan wajib (tercatat di audit).
- Tab: Menunggu · Disetujui · Ditolak; riwayat keputusan.

### 4.4 Users
- Tabel: nama, email, peran, status, terakhir aktif.
- Aksi: jadikan admin, suspend, impersonate (dengan banner mencolok).
- Detail pengguna: sesi, riwayat aktivitas.

### 4.5 Announcements & Changelog
- Editor dengan pratinjau langsung (2 kolom).
- Penjadwalan tayang, status draft/terbit.
- Statistik: tayangan, klik (halaman analytics sudah ada, digabung).

### 4.6 Status Katalog (pindah dari publik)
- KPI: Playable, Hidden, Coming Soon, total judul.
- Grafik pertumbuhan Playable 30 hari (dari laporan).
- Tabel per sumber: judul, detail, playable, hidden, pending episode.
- Daftar alasan HIDDEN teratas (dari `hiddenReasons`).
- Tombol **"Jalankan perbaikan"** → dispatch workflow GitHub + status
  terakhirnya (dari branch `reports/status`).

### 4.7 Monitoring
- Uptime & error rate per jam, workflow terakhir GitHub, durasi worker,
  antrean job. Tautan langsung ke halaman Actions repo.

### 4.8 Audit Logs
- Tabel: waktu, aktor, aksi, objek, hasil.
- Filter rentang tanggal + aktor + aksi; ekspor CSV.

---

## 5. Keamanan & peran

1. **RBAC**: owner, admin, editor, support, viewer. Setiap aksi API memeriksa
   peran, bukan hanya halaman.
2. **Audit otomatis**: setiap mutasi admin menulis baris audit (aktor, aksi,
   objek, sebelum–sesudah ringkas, IP).
3. **Konfirmasi destruktif**: hapus/perubahan massal wajib dialog.
4. **Sesi**: timeout idle, 2FA opsional untuk owner.
5. **Tidak ada rahasia di klien**: token GitHub hanya dipakai server action.

---

## 6. Performa & aksesibilitas

- Pagination server (limit 25/50/100), filter di SQL, indeks pada kolom filter.
- Streaming + Suspense per panel: halaman tetap cepat walau grafik lambat.
- `Ctrl/⌘+K` untuk Command Palette, `/` fokus pencarian, `Esc` menutup panel.
- Semua tombol ikon punya `aria-label`; fokus terlihat; `aria-live` untuk toast.
- Kontras teks ≥ 4.5:1 di terang dan gelap.

---

## 7. Urutan eksekusi

| Fase | Isi | Dampak |
|---|---|---|
| 0 | `AdminShell` + `PageHeader` + `DataTable` | Semua halaman admin langsung seragam |
| 1 | MiniApps, Users, Submissions pakai `DataTable` | Pemakaian harian jauh lebih cepat |
| 2 | Overview grafik + Monitoring + Status Katalog (aksi dispatch) | Dari sekadar laporan jadi alat |
| 3 | Editor Announcements/Changelog + Audit Logs + Command Palette | Alur konten lengkap |
| 4 | RBAC, audit otomatis, polish a11y, QA mobile | Selesai |

**Definisi selesai**: tidak ada tabel manual; semua halaman memakai
`PageHeader`; semua aksi tercatat di audit; semua mutasi lewat server action
berperan; build + test hijau; tidak ada emoji.
