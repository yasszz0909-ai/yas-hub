# Kebijakan AnimeHub — Yas-Hub

## Tujuan Dokumen

Dokumen ini mencakup kebijakan penggunaan, sumber data, dan risiko terkait MiniApp AnimeHub di platform Yas-Hub.

## Arsitektur

AnimeHub menggunakan arsitektur hybrid 3 lapisan:

1. **Lapisan Katalog & Metadata:** 5 sumber publik tanpa API key (Jikan, AniList, Kitsu, Shikimori, Anime News Network). `mal_id` digunakan sebagai kunci utama aplikasi. Data disimpan ke cache database Supabase dengan RLS.
2. **Lapisan Streaming YouTube Resmi:** Pemutar embed YouTube untuk kanal berlisensi (Muse Indonesia, Ani-One Indonesia). Tidak ada proxy server, tidak ada iklan pop-up pihak ketiga.
3. **Lapisan Streaming Cadangan Non-YouTube:** 5 sumber publik tanpa self-host (SankaVollereii, Sansekai, Akuari, Anitop/Anitrendz, Consumet instance Publik). Semua bersifat non-resmi tanpa jaminan uptime.

## Kebijakan Tampilan Sumber

- Tidak ada tautan luar atau atribusi sumber yang ditampilkan kepada pengguna di dalam UI Yas-Hub dan MiniApp AnimeHub.
- Semua konfigurasi sumber disimpan server-side (environment variable dan database internal) dan tidak bocoran ke klien.
- Sumber streaming cadangan ditampilkan sebagai "Sumber Cadangan" tanpa menampilkan nama atau URL situs asli.

## Risiko & Tanggung Jawab

| Risiko | Mitigasi |
|--------|----------|
| Domain sumber cadangan berubah | Konfigurasi di environment variable, mudah diperbarui tanpa rebuild |
| Iklan pihak ketiga pada sumber cadangan | Peringatan transparan di UI, prioritas YouTube resmi di atas semuanya |
| Uptime sumber tidak terjamin | Failover otomatis ke sumber berikutnya, pesan jika semua gagal |
| Konten berisiko hak cipta | Tandai sebagai sumber non-resmi, tidak menyimpan video di server sendiri |
| Judul berbeda antar sumber | Fungsi normalisasi judul untuk pencocokan yang lebih akurat |

## Database

Semua tabel AnimeHub di Supabase menggunakan Row Level Security (RLS) dengan `FORCE RLS`. Data katalog dapat dibaca publik, sedangkan watchlist hanya dapat diakses oleh pemilik data melalui autentikasi.

## Lisensi

AnimeHub dikembangkan secara in-house oleh Tim Yas-Hub. Sumber data publik digunakan sesuai ketentuan masing-masing penyedia.
