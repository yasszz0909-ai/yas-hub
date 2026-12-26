# Cek Manual 10 Selisih Episode

Diambil dari `reports/anime-recheck/episode-mismatch.md`, 5 baris paling pendek
dan 5 baris paling panjang. Semua butuh jaringan biasa; AniPm dan Otakudesu
diblokir dari VM pengembangan.

Cara mengisi:
1. Buka tautan sumber.
2. Hitung atau lihat daftar episode di halaman itu.
3. Isi kolom `Hasil` dengan salah satu: `cocok`, `sumber kurang`, `katalog salah`,
   atau `sumber pecah per item` (khusus Internet Archive yang memecah satu seri
   jadi banyak item).
4. Simpan hasil di kolom `Hasil` pada tabel ini, lalu jalankan ulang laporan bila
   perlu.

## Sumber lebih pendek dari katalog

| Anime ID | Judul | Format | Katalog | Sumber | Sumber dipakai | Tautan | Hasil |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2471 | Doraemon (1979) | TV_SHORT | 1787 | 64 | Internet Archive | [buka](https://archive.org/download/awi-doraemon-1979-s-01-e-01-576p-amzn-hevc-10bit-hindi-f-858-f-237_202509/%5BAWI%5D%20Dorae) tidak ditemukan | |
| 4936 | Ninja Hattori-kun | TV_SHORT | 694 | 1 | Internet Archive | [buka](https://archive.org/download/ninja-hatori-kun-1966-tshs-episode-01-fec-2438-d/Ninja%20Hattori-kun%20\(1966\)%20%5BTSHS%5D) The specified item's metadata does not exist or is unparseable. | |
| 11595 | Perman (1983) | TV_SHORT | 526 | 4 | Internet Archive | [buka](https://archive.org/download/xtremex-perman-1983-1080p/Perman%20\(1983\)%20-%20003%20-%20Ganko%20is%20an%20Inept%20Detecti) Page not found | |
| 6509 | Kiteretsu Daihyakka | TV | 331 | 7 | Internet Archive | [buka](https://archive.org/download/kiteretsu-daihyakka-001-1080p-arr/Kiteretsu%20Daihyakka%20-%20001%20%5B1080p%5D%5BARR%5D.mp) Page not found | |
| 3006 | Atashinchi | TV | 330 | 36 | Internet Archive | [buka](https://archive.org/download/atashinchi-mak-makan-di-restoran-perancis_202506/ATASHINCHI%20-%20mak%20makan%20di%20restor) 404 Not Found | |

## Sumber lebih panjang dari katalog

| Anime ID | Judul | Format | Katalog | Sumber | Sumber dipakai | Tautan | Hasil |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 9539 | Cardfight!! Vanguard | TV | 65 | 91 | Internet Archive | [buka](https://archive.org/download/cardfight-vanguard-sub/Cardfight!!%20Vanguard%2001.mp4) muncul video | |
| 3809 | Shirayuki Hime no Densetsu | TV | 52 | 70 | Internet Archive | [buka](https://archive.org/download/shirayuki-hime-no-densetsu-36_202412/Shirayuki%20Hime%20no%20Densetsu%2036.ia.mp4) muncul video | |
| 967 | Hokuto no Ken | TV | 109 | 125 | Internet Archive | [buka](https://archive.org/download/hnk-001/Hnk_001.mp4) muncul video | |
| 998 | BLUE SEED | TV | 26 | 39 | Internet Archive | [buka](https://archive.org/download/turner_video_140319/140319.mp4) muncul video tapi durasinya 1 menit lebih | |
| 21288 | Monster Strike | ONA | 51 | 63 | Otakudesu | [buka](https://otakudesu.digital/anime/monster-strike-sub-indo) Halaman belum ditemukan | |

## Dugaan awal

9 dari 10 baris memakai Internet Archive. Adapter archive hanya memakai satu
grup item (`groups.find(...) ?? groups[0]`). Satu seri yang dipecah menjadi
banyak item archive.org karena itu terlihat "kurang episode". Ini dugaan, bukan
bukti. Isi tabel dulu sebelum kode diubah.

Baris `Monster Strike` memakai Otakudesu. Halaman sumber perlu dibuka untuk tahu
apakah daftar episode di sana memang 63 atau adapter salah menghitung.
