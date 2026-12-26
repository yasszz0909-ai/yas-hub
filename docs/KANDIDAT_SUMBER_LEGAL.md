# Kandidat Sumber Video Legal (tanpa YouTube)

Tanggal: 26 Desember 2026. Semua diuji dengan `curl` dari server ini.

Aturan yang dipakai: hanya sumber yang memberi izin embed/API, dan hanya untuk
isi yang memang boleh disebarkan. Situs scrape (Otakudesu, Kuramanime, Anoboy,
Wajik, Sanka, Sansekai) tidak masuk daftar ini.

## Ringkasan uji

| # | Sumber | Endpoint uji | Hasil | Isi anime | Bisa untuk episode penuh? |
|---|---|---|---|---|---|
| 1 | Wikimedia Commons | `commons.wikimedia.org/w/api.php` | 200, JSON | Film anime domain publik (mis. Noburo Ofuji 1931) | Ya, tetapi jumlahnya kecil |
| 2 | Internet Archive | `archive.org/metadata/{id}` | 200, JSON | 16.698 item koleksi animasi, 63.885 film berlabel "anime" | Ya. Sudah dipakai |
| 3 | PeerTube (instance publik) | `framatube.org/api/v1/search/videos` | 200, total 322 | Nyaris tidak ada anime | Tidak |
| 4 | Dailymotion | `api.dailymotion.com/videos?search=anime` | 200 | Trailer dan klip resmi | Tidak, hanya klip |
| 5 | Vimeo | `vimeo.com/api/oembed.json` (200), `api.vimeo.com` (401) | Butuh token untuk cari | Trailer dan animasi pendek | Tidak |
| 6 | Bilibili | `player.bilibili.com/player.html?bvid=...` | 200, iframe | Anime berlisensi, wilayah terbatas | Tidak pasti, izin embed terbatas |

## Rincian

### 1. Wikimedia Commons — layak dipakai

- Pencarian: `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=filetype:video%20anime&srnamespace=6&format=json`
- Metadata file + URL video: `action=query&prop=videoinfo&titles=File:NAMA.webm&viiprop=url`
- Lisensi: domain publik atau CC. Setiap file punya syarat sendiri (atribusi,
  ShareAlike). Wajib dibaca per file.
- Uji: kategori `Category:Anime videos` berisi film pendek lama, bukan serial TV.
- Nilai: menambah judul klasik yang tidak ada di Internet Archive. Jumlah kecil.

### 2. Internet Archive — sudah aktif

- Metadata: `https://archive.org/metadata/{identifier}`
- Koleksi animasi: 16.698 item. Pencarian `subject:"anime" AND mediatype:movies`
  memberi 63.885 item.
- Catatan: banyak item adalah unggahan pengguna tanpa bukti lisensi. Untuk
  AnimeHub, pakai item yang punya field lisensi jelas, atau yang sudah ada di
  peta terverifikasi.
- Masalah yang belum selesai: satu seri sering dipecah jadi banyak item, jadi
  daftar episode terlihat pendek. Lihat `docs/CEK_MANUAL_EPISODE.md`.

### 3. PeerTube — tersedia, tetapi isinya bukan anime

- Cari: `https://{instance}/api/v1/search/videos?search=anime&count=15`
- Embed: `https://{instance}/videos/embed/{uuid}`
- Uji: `framatube.org` membalas 200 dengan 322 hasil, `peertube.tv` 200 dengan
  20.376 video. Hasil pencarian "anime" tidak berisi anime.
- Putusan: jangan dipakai untuk katalog. Bisa dipakai bila suatu saat ada
  instance yang dikelola pemegang lisensi.

### 4. Dailymotion — hanya trailer dan klip

- API: `https://api.dailymotion.com/videos?search=anime&fields=id,title,url`
- Embed sekarang butuh Player ID: `https://geo.dailymotion.com/player/{playerId}.html?video={id}`
- Uji: 200, hasil "trailer Anime" dan klip pendek.
- Putusan: cocok untuk trailer di halaman detail, bukan untuk memutar episode.

### 5. Vimeo — butuh token, isinya klip

- oEmbed tanpa token: 200. Pencarian lewat `api.vimeo.com` membalas 401 tanpa
  token.
- Embed hanya jalan bila pemilik video mengizinkan domain kita.
- Putusan: sama seperti Dailymotion. Bukan sumber episode.

### 6. Bilibili — jangan dipakai tanpa izin

- Pemutar: `https://player.bilibili.com/player.html?bvid={bvid}` membalas 200.
- Katalog anime Bilibili bergantung wilayah, dan API resmi hanya untuk kanal
  milik pengunggah. Iframe yang jalan bukan berarti izin menyebarkan.
- Putusan: di luar kebijakan sampai ada kerja sama resmi.

## Yang sudah ada di kode

Aktif: Otakudesu, Samehadaku, Nimegami, Miruro, AniPm, MegaPlay, VidSrc,
Internet Archive. Nonaktif: AnimeDoc (kunci berbayar), Anivexa (403), VidLink
(pemutar rusak).

## Kesimpulan

Dari enam kandidat, hanya dua yang memberi video penuh dan boleh dipakai:
**Wikimedia Commons** dan **Internet Archive**. Internet Archive sudah aktif.
Commons bisa ditambah sebagai sumber cadangan untuk film domain publik.

Empat lainnya tidak menambah episode. Memaksakannya akan membuat "streaming tidak
tersedia" makin sering, karena judulnya ada tetapi videonya tidak.

Langkah berikut bila disetujui:

1. Tambah entri `commons` di `sources-config.ts` dengan `adapter: "archive"`,
   karena pola API-nya mirip (cari file, ambil URL, putar langsung).
2. Batasi pada file berlisensi domain publik/CC saja, dan simpan nama lisensi.
3. Uji 10 film Ofuji/klasik lain sebelum mengaktifkan.
