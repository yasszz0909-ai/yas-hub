# Kebijakan AnimeHub — Yas-Hub

## Tujuan Dokumen

Dokumen ini mencakup kebijakan penggunaan, sumber data, dan risiko terkait MiniApp AnimeHub di platform Yas-Hub.

## Arsitektur

AnimeHub menggunakan arsitektur hybrid 3 lapisan:

1. **Lapisan Katalog & Metadata:** 5 sumber publik tanpa API key (Jikan, AniList, Kitsu, Shikimori, Anime News Network). `mal_id` digunakan sebagai kunci utama aplikasi. Entri katalog baru hanya dibuat dari sumber yang ID-nya sah sebagai `mal_id` (Jikan, AniList, Shikimori); Kitsu dan ANN tidak boleh membuat entri baru karena ID-nya berbeda. Data disimpan ke cache database Supabase dengan RLS.
2. **Lapisan Streaming YouTube Resmi:** Pemutar embed YouTube untuk kanal berlisensi (Muse Indonesia, Ani-One Indonesia). Tidak ada proxy server, tidak ada iklan pop-up pihak ketiga.
3. **Lapisan Streaming Cadangan Non-YouTube:** 8 sumber publik tanpa self-host (SankaVollereii, Sansekai, Oploverz melalui Wajik Anime API, Otakudesu API, AnimeSail, Akuari, Anitop/Anitrendz, Consumet instance Publik). Semua bersifat non-resmi tanpa jaminan uptime. Oploverz, Otakudesu, dan AnimeSail sudah diverifikasi alur dasarnya; Sansekai dinonaktifkan karena endpoint-nya membutuhkan API key; sumber lain belum berisi URL.

## Kebijakan Tampilan Sumber

- Tidak ada tautan luar atau atribusi sumber yang ditampilkan kepada pengguna di dalam UI Yas-Hub dan MiniApp AnimeHub.
- Semua konfigurasi sumber disimpan server-side (base URL literal di kode dan database internal) dan tidak bocoran ke klien.
- Sumber streaming cadangan ditampilkan sebagai "Sumber Cadangan" tanpa menampilkan nama atau URL situs asli.

## Kebijakan Konten Dewasa

- AnimeHub tidak menampilkan konten hentai atau konten dewasa/NSFW.
- Filter dilakukan server-side pada jalur katalog, cache database, pencarian, detail, jadwal, dan seed. Hasil streaming langsung tidak boleh menjadi hasil pencarian karena tidak membawa metadata genre/rating yang dapat diverifikasi.
- Genre `Hentai`, `Ecchi`, `Erotica`, `Adult`, `NSFW`, rating `Rx - Hentai`/`R+ - Mild Nudity`, flag `isAdult`, serta judul yang jelas dewasa diblokir secara konservatif.
- Filter ini adalah pengaman minimum, bukan jaminan bahwa seluruh metadata pihak ketiga selalu akurat. Sumber baru wajib diuji terhadap aturan ini sebelum diaktifkan.

## Fitur yang Dikecualikan

- Tabel unduhan (MP4, MKV, batch) tidak ditampilkan dan tidak dibuat.
- Tidak ada backend terpisah, tidak ada layanan streaming baru, dan tidak ada dependensi baru.
- Halaman AnimeHub memakai route terpisah di bawah `/apps/anime-hub` (beranda, katalog, jadwal, detail, episode).

## Risiko & Tanggung Jawab

| Risiko | Mitigasi |
|--------|----------|
| Domain sumber cadangan berubah | Base URL literal di kode; pembaruan membutuhkan commit dan deploy |
| Iklan pihak ketiga pada sumber cadangan | Peringatan transparan di UI, prioritas YouTube resmi di atas semuanya |
| Uptime sumber tidak terjamin | Failover otomatis ke sumber berikutnya, pesan jika semua gagal |
| Konten berisiko hak cipta | Tandai sebagai sumber non-resmi, tidak menyimpan video di server sendiri |
| Judul berbeda antar sumber | Fungsi normalisasi judul untuk pencocokan yang lebih akurat |

## Database

Semua tabel AnimeHub di Supabase menggunakan Row Level Security (RLS) dengan `FORCE RLS`. Data katalog dapat dibaca publik, sedangkan watchlist hanya dapat diakses oleh pemilik data melalui autentikasi.

## Lisensi

AnimeHub dikembangkan oleh Tim Yas-Hub. Pola UI dan sebagian logika sisi klien diadaptasi dari `otakudesu-fe` (https://github.com/rizkyhaksono/otakudesu-fe, MIT License, Copyright (c) 2023 Rizky Haksono). Salinan lisensi asli dan catatan perubahan disimpan bersama dokumentasi MiniApp. Tabel unduhan dan backend `otakudesu-be` tidak dipakai. Sumber data publik digunakan sesuai ketentuan masing-masing penyedia.
