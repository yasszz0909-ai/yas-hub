# Uji Pemutaran Nyata 20 Judul

VM pengembang diblokir Cloudflare untuk sumber video. Uji ini harus dijalankan
dari jaringan dan browser Anda sendiri.

## Cara uji

1. Buka AnimeHub dan login (opsional, agar riwayat tersimpan).
2. Untuk setiap judul, buka halaman tonton, putar episode yang diminta, dan
   catat: judul sumber yang cocok (tampil di pemutar), judul yang Anda lihat di
   video, dan apakah video berputar.
3. Isi kolom Hasil dengan `ok`, `salah judul`, atau `gagal putar`.
4. Kirim tabel yang sudah diisi beserta tangkapan layar pemutar bila ada.

## Daftar judul

Pilih judul yang mewakili kasus rawan: musim, film, judul romaji/Inggris, dan
judul panjang.

| No | Judul yang dicari | Episode | Alasan masuk daftar | Hasil |
| --- | --- | --- | --- | --- |
| 1 | Attack on Titan Season 2 | 1 | Penanda musim (rawan tertukar dengan Season 1) | |
| 2 | Jujutsu Kaisen 2nd Season | 1 | Penanda musim bentuk ordinal | |
| 3 | Demon Slayer Season 3 | 1 | Judul Inggris, musim | |
| 4 | Shingeki no Kyojin | 1 | Judul romaji tanpa musim | |
| 5 | Kimetsu no Yaiba | 1 | Judul romaji, sumber sering menulis Inggris | |
| 6 | Spy x Family Part 2 | 1 | Penanda bagian | |
| 7 | One Piece | 1 | Judul sangat panjang, banyak episode | |
| 8 | Naruto Shippuden | 1 | Judul dengan tanda baca | |
| 9 | Hunter x Hunter (2011) | 1 | Tahun dalam judul | |
| 10 | Fullmetal Alchemist: Brotherhood | 1 | Tanda baca titik dua | |
| 11 | Re:Zero Season 2 | 1 | Tanda baca dan musim | |
| 12 | Kaguya-sama: Love Is War Ultra Romantic | 1 | Judul panjang dengan tanda hubung | |
| 13 | Mob Psycho 100 II | 1 | Angka dan angka Romawi | |
| 14 | Steins;Gate | 1 | Titik koma | |
| 15 | Chainsaw Man | 1 | Judul baru, mungkin hanya di sebagian sumber | |
| 16 | Frieren: Beyond Journey's End | 1 | Judul Inggris panjang | |
| 17 | Solo Leveling | 1 | Judul baru populer | |
| 18 | Jujutsu Kaisen 0 | 0 (film) | Film dengan judul mirip serialnya | |
| 19 | Suzume | 1 (film) | Film, tanpa nomor episode | |
| 20 | Made in Abyss Season 2 | 1 | Musim yang sering salah ke Season 1 | |

## Catatan

- Nomor episode film: bila pemutar tidak memakai nomor episode, biarkan
  episode 1 dan tulis di kolom Hasil.
- Bila hasilnya `salah judul`, sebutkan judul yang muncul. Itu bahan perbaikan
  pencocokan judul otomatis.
- Kanal koreksi judul manual sudah dihapus. Perbaikan judul kini sepenuhnya
  otomatis lewat pencocokan judul.

## Hasil uji pencocokan otomatis (25 Desember 2026)

Uji dijalankan dari VM pengembang lewat `/api/anime/stream` dengan ID AniList
asli tiap judul. Uji ini memeriksa judul sumber yang dipilih dan jumlah sumber
yang ditemukan. Pemutaran video tidak ikut diuji karena VM diblokir Cloudflare
untuk host video. Kolom Hasil di atas tetap untuk uji pemutaran Anda.

| No | Judul | Judul sumber yang dipilih | Sumber | Skor | Sumber ditemukan |
| --- | --- | --- | --- | --- | --- |
| 1 | Attack on Titan Season 2 | shingeki no kyojin season 2 | Otakudesu | 1 | 12 |
| 2 | Jujutsu Kaisen 2nd Season | jujutsu kaisen 2nd season | Otakudesu | 1 | 13 |
| 3 | Demon Slayer Season 3 | kimetsu no yaiba katanakaji no sato hen | Otakudesu | 1 | 8 |
| 4 | Shingeki no Kyojin | Shingeki no Kyojin | Otakudesu | 1 | 11 |
| 5 | Kimetsu no Yaiba | kimetsu no yaiba | Otakudesu | 1 | 13 |
| 6 | Spy x Family Part 2 | Spy x Family Part 2 | Miruro | 1 | 6 |
| 7 | One Piece | one piece | Otakudesu | 1 | 10 |
| 8 | Naruto Shippuden | NARUTO: Shippuuden | Miruro | 1 | 7 |
| 9 | Hunter x Hunter (2011) | HUNTER×HUNTER (2011) | Samehadaku | 1 | 8 |
| 10 | Fullmetal Alchemist: Brotherhood | hagane no renkinjutsushi fullmetal alchemist | Otakudesu | 1 | 7 |
| 11 | Re:Zero Season 2 | Re:Zero Season 2 | Miruro | 1 | 6 |
| 12 | Kaguya-sama: Love Is War Ultra Romantic | Kaguya-sama wa Kokurasetai: Ultra Romantic | Samehadaku | 1 | 4 |
| 13 | Mob Psycho 100 II | mob psycho 100 ii | Otakudesu | 1 | 8 |
| 14 | Steins;Gate | Steins;Gate | Otakudesu | 1 | 8 |
| 15 | Chainsaw Man | chainsaw man | Otakudesu | 1 | 12 |
| 16 | Frieren: Beyond Journey's End | sousou no frieren | Otakudesu | 1 | 12 |
| 17 | Solo Leveling | Solo Leveling | Samehadaku | 1 | 8 |
| 18 | Jujutsu Kaisen 0 | Jujutsu Kaisen 0 | Miruro | 1 | 6 |
| 19 | Suzume | Suzume | Miruro | 1 | 6 |
| 20 | Made in Abyss Season 2 | Made in Abyss Season 2 | Otakudesu | 1 | 11 |

Kesimpulan: 20 dari 20 judul memilih judul sumber yang benar dengan skor 1.
Tidak ada salah putar pada tahap pencocokan judul. Jumlah sumber terbanyak ada
pada judul populer panjang (One Piece 10, Chainsaw Man 12).

Temuan sampingan yang sudah diperbaiki: pencarian katalog AniList kosong untuk
kueri seperti "Demon Slayer Season 3" dan "Spy x Family Part 2". Route katalog
kini mencoba ulang dengan judul dasar bila hasilnya kosong, sehingga kueri itu
tetap menampilkan hasil.
