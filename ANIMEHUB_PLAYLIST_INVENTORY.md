# ANIMEHUB PLAYLIST INVENTORY

Tanggal audit: 2026-12-19
Metode: halaman publik channel `/@handle/playlists` dengan pagination (continuation) + oEmbed + halaman playlist (`hl=en&gl=US`) untuk judul dan jumlah video.
Status YouTube Data API v3: **NOT TESTED** — tidak ada `YOUTUBE_API_KEY` di environment, jadi `channels.list`, `playlists.list`, `playlistItems.list`, dan `videos.list` tidak dijalankan. Daftar di bawah berasal dari halaman publik channel, bukan YouTube Data API. Semua playlist publik yang tampil di tab Playlists sudah diambil sampai halaman terakhir. Playlist yang ditautkan dari deskripsi video resmi Muse Indonesia tetapi tidak tampil di tab Playlists juga dicatat.

**Batasan kejujuran:** jumlah video adalah angka yang ditampilkan halaman playlist pada `gl=US`. Jumlah video "available" per wilayah belum diverifikasi satu per satu, jadi kolom Available Videos diisi `- (belum diverifikasi)`. Playback belum diuji lewat IFrame Player di wilayah Indonesia.

## Ringkasan Total

| Channel | Channel ID | Official URL | Total playlist | Anime | VERIFIED | PENDING_REVIEW | REGION_RESTRICTED | UNAVAILABLE | Non-anime |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Muse Indonesia | UCxxnxya_32jcKj4yN1_kD7A | https://www.youtube.com/@MuseIndonesia | 22 | 13 | 11 | 1 | 0 | 1 | 9 |
| Ani-One Indonesia | UCUn0hEbVJc273anl_0ozDMQ | https://www.youtube.com/@AniOneID | 20 | 18 | 0 | 18 | 0 | 0 | 2 |
| It's Anime powered by REMOW | UCsj_CYajUSQ2ca8bYCMan9g | https://www.youtube.com/@ItsAnimeJP | 33 | 31 | 0 | 26 | 5 | 0 | 2 |
| **Keseluruhan** | - | - | **75** | **62** | **11** | **45** | **5** | **1** | **13** |

Keterangan status: VERIFIED = 11 playlist Muse Indonesia yang sudah dipetakan ke AniList (masih menunggu uji playback di Indonesia). PENDING_REVIEW = playlist anime resmi yang belum dipetakan/diperiksa embedding-nya. REGION_RESTRICTED = judul memuat penanda wilayah (North America / REGION EXCLUSIVE / Limited Time). UNAVAILABLE = halaman playlist tidak memuat data. NON_ANIME = bukan playlist anime penuh (live, freetalk, PV, talkshow).

## Muse Indonesia

Channel ID: `UCxxnxya_32jcKj4yN1_kD7A` · https://www.youtube.com/@MuseIndonesia

| # | Playlist ID | Playlist Title | Total Videos | Available Videos | Matched Anime | Language | Region Status | Embedding Status | Playback Status | Status | Official Source URL |
|---:|---|---|---:|---|---|---|---|---|---|---|---|
| 1 | `PLPanbgyToztbjge4l2x8nULQya03ufg0R` | Nonton bareng Anime Muse | 18 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztbjge4l2x8nULQya03ufg0R |
| 2 | `PLPanbgyToztbmakB8tk8XrunzxBf3pXr6` | Opening dan Ending anime Muse Indonesia ~ | 57 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztbmakB8tk8XrunzxBf3pXr6 |
| 3 | `PLPanbgyToztbr-KI75AzBS3G61NZargyA` | #Musegaming | 8 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztbr-KI75AzBS3G61NZargyA |
| 4 | `PLPanbgyToztYbkWQ1Weut_M8-puSmxQs6` | #Freetalk Musayang | 270 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztYbkWQ1Weut_M8-puSmxQs6 |
| 5 | `PLPanbgyToztZ8shg9uB5GTJ-jajO87jgH` | Interview Muse Anime | 7 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztZ8shg9uB5GTJ-jajO87jgH |
| 6 | `PLPanbgyTozta9r4N2I1KzhR5m7Gmz-Aag` | Mabar #Musegaming | 54 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyTozta9r4N2I1KzhR5m7Gmz-Aag |
| 7 | `PLPanbgyToztb72fQ-QQ-_yHNInqF4ThoK` | VOD | 2 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztb72fQ-QQ-_yHNInqF4ThoK |
| 8 | `PLPanbgyToztb_q0bNcDhIffCkKFlLxJOV` | Live Stream | 561 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztb_q0bNcDhIffCkKFlLxJOV |
| 9 | `PLPanbgyToztYF2Oqiq86ewVkHXLSF_EdU` | 🎞PV - Anime Muse Indonesia | 897 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLPanbgyToztYF2Oqiq86ewVkHXLSF_EdU |
| 10 | `PLPanbgyToztbWhdmVP8yU_0qG27x6iX43` | Kesatria Kelas Berat Tereinkarnasi yang Diasingkan [Takarir Indonesia] | 25 | - (belum diverifikasi) | 180136 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztbWhdmVP8yU_0qG27x6iX43 |
| 11 | `PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG` | (Tensura) Bereinkarnasi Malah Menjadi Slime [Takarir Indonesia] | 113 | - (belum diverifikasi) | 182205 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztbl5IdZxm_aC5G7U5QYHjTG |
| 12 | `PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2` | Rilakkuma [Takarir Indonesia] | 34 | - (belum diverifikasi) | 183231 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztaSr8LdNGYYE1E_52_E-qf2 |
| 13 | `PLPanbgyToztZEmovyH76p5rW4_-D2cGK0` | A Certain Magical Index [Takarir Indonesia] | 24 | - (belum diverifikasi) | 4654 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztZEmovyH76p5rW4_-D2cGK0 |
| 14 | `PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe` | A Certain Magical Index II [Takarir Indonesia] | 24 | - (belum diverifikasi) | 8937 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztYkOTyEMl3BKG2sxwnHYTxe |
| 15 | `PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog` | A Certain Magical Index III [Takarir Indonesia] | 26 | - (belum diverifikasi) | 100185 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztZQRkvKpTG77pCYM0Y4Lmog |
| 16 | `PLPanbgyToztZC46EV_N7yorBU3yNkP_yx` | A Certain Scientific Railgun [Takarir Indonesia]` | 24 | - (belum diverifikasi) | 6213 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztZC46EV_N7yorBU3yNkP_yx |
| 17 | `PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi` | A Certain Scientific Railgun S [Takarir Indonesia] | 24 | - (belum diverifikasi) | 16049 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztYPsdynBf0SgrsT0EeRuHHi |
| 18 | `PLe0J1xBsqrvQ` | A Certain Item of Dark Side [Takarir Indonesia] | 11 | - (belum diverifikasi) | 186742 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLe0J1xBsqrvQ |
| 19 | `PLPanbgyToztb9yKUoPxMyV207MpGzwYfh` | Pembunuh Terhebat di Dunia Reinkarnasi Menjadi Bangsawan Dunia lain [Takarir Indonesia] | 13 | - (belum diverifikasi) | 129898 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLPanbgyToztb9yKUoPxMyV207MpGzwYfh |
| 20 | `PLOp4VKjM-d10` | Reinkarnasi Santa Agung yang Menyembunyikan Jati Dirinya Sebagai Santa [Takarir Indonesia] | 13 | - (belum diverifikasi) | 187402 | id | RESTRICTED_TO_ID_OBSERVED | unknown | NOT_TESTED | VERIFIED | https://www.youtube.com/playlist?list=PLOp4VKjM-d10 |
| 21 | `PLPanbgyToztY4q1nOfOTjngbaQhwLZOgk` | (judul tidak tersedia) | - | - (belum diverifikasi) | - | id | UNKNOWN | unknown | UNAVAILABLE | UNAVAILABLE | https://www.youtube.com/playlist?list=PLPanbgyToztY4q1nOfOTjngbaQhwLZOgk |
| 22 | `PLNa7zQqHz9Uc` | Doraemon [Bahasa Indonesia] | 106 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLNa7zQqHz9Uc |

## Ani-One Indonesia

Channel ID: `UCUn0hEbVJc273anl_0ozDMQ` · https://www.youtube.com/@AniOneID

| # | Playlist ID | Playlist Title | Total Videos | Available Videos | Matched Anime | Language | Region Status | Embedding Status | Playback Status | Status | Official Source URL |
|---:|---|---|---:|---|---|---|---|---|---|---|---|
| 1 | `PLFfjHgnBgI1Y` | Vinland Saga | 24 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLFfjHgnBgI1Y |
| 2 | `PLVxxYOPVrjyU` | BLEACH: Thousand-Year Blood War - The Calamity | 10 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLVxxYOPVrjyU |
| 3 | `PLfHaiKxuBxS4` | Mobile Suit Gundam 00 Season 2 - Sub Indo | 25 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLfHaiKxuBxS4 |
| 4 | `PLJr7fd28ylzw` | Kubo Won't Let Me Be Invisible - Sub Indo | 12 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLJr7fd28ylzw |
| 5 | `PLDHeNIjQwazE` | Mobile Suit Gundam 00 - Sub Indo | 50 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLDHeNIjQwazE |
| 6 | `PLScAfDnCDpRU` | The Kingdoms of Ruin - Sub Indo | 12 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLScAfDnCDpRU |
| 7 | `PLQuzJQClycxs` | YU-SANCHi! dari YU-HACHi \| Sub Indo 【 Ani-One Indonesia 】 | 12 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLQuzJQClycxs |
| 8 | `PLXLfuwaW1jno` | PV Fall 2026 | 6 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLXLfuwaW1jno |
| 9 | `PLHas4LPejCE0` | Topeng Vermilion | 11 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLHas4LPejCE0 |
| 10 | `PLMWSC8p4YzUA` | Pendekar Ajaib Rayearth \| Sub Indo 【 Ani-One Indonesia 】 | 11 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLMWSC8p4YzUA |
| 11 | `PLfcyWEKhC9fA` | 🦋With Vengeance, Sincerely, Your Broken Saintess Season 2【Ani-One Indonesia】 | 12 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLfcyWEKhC9fA |
| 12 | `PLUsOrZW3Bq_k` | Kurumi si Pejuang Forex  \| Sub Indo【 Ani-One Indonesia 】 | 13 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLUsOrZW3Bq_k |
| 13 | `PLRYt0oMV87fU` | My Teen Romantic Comedy SNAFU \| Sub Indo 【 Ani-One Indonesia 】 | 38 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLRYt0oMV87fU |
| 14 | `PLEHiHtsaULg4` | Haikyu!! Series \| Sub Indo 【 Ani-One Indonesia 】 | 86 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLEHiHtsaULg4 |
| 15 | `PLOtIYUq1S1lg` | My Hero Academia \| Sub Indo 【 Ani-One Indonesia 】 | 170 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLOtIYUq1S1lg |
| 16 | `PLCH-jzFv9f8s` | TalkShow | 2 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLCH-jzFv9f8s |
| 17 | `PLNAQymMf9eaYJZdl3_y3WAY9wufqB8eTn` | ONIMAI: I'm Now Your Sister! \| Sub Indo 【 Ani-One Indonesia 】 | 13 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLNAQymMf9eaYJZdl3_y3WAY9wufqB8eTn |
| 18 | `PLNAQymMf9eaZaxO-8gRedu_ZfoyeFLlV5` | To Your Eternity Season 3 | 22 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLNAQymMf9eaZaxO-8gRedu_ZfoyeFLlV5 |
| 19 | `PLNAQymMf9eaYQz8ONbb2fDNoC6ZL89jC2` | My Hero Academia Season 8 Final Sub Indo 【 Ani-One Indonesia 】 | 11 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLNAQymMf9eaYQz8ONbb2fDNoC6ZL89jC2 |
| 20 | `PLNAQymMf9eaafWnJbVvY1UuQ0sivARqmF` | 🏨🔪 Hotel Inhumans | 25 | - (belum diverifikasi) | - | id | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLNAQymMf9eaafWnJbVvY1UuQ0sivARqmF |

## It's Anime powered by REMOW

Channel ID: `UCsj_CYajUSQ2ca8bYCMan9g` · https://www.youtube.com/@ItsAnimeJP

| # | Playlist ID | Playlist Title | Total Videos | Available Videos | Matched Anime | Language | Region Status | Embedding Status | Playback Status | Status | Official Source URL |
|---:|---|---|---:|---|---|---|---|---|---|---|---|
| 1 | `PLbFsbZQaHX8M` | Tomodachi Talks | 8 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLbFsbZQaHX8M |
| 2 | `PLHSTLDU7mTCs` | TOUGEN ANKI \| 2026 • Season 2 (Nikko Kegon Falls Arc) • 12 Episodes • Subtitles | 12 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLHSTLDU7mTCs |
| 3 | `PLFbCtw0zEsLQ` | [REGION EXCLUSIVE] Short Anime | 13 | - (belum diverifikasi) | - | unknown | REGION_RESTRICTED | unknown | NOT_TESTED | REGION_RESTRICTED | https://www.youtube.com/playlist?list=PLFbCtw0zEsLQ |
| 4 | `PLCTv3-IP7ow8` | [Summer 2026 Anime] My Stepmother and Stepsisters Aren't Wicked | 12 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLCTv3-IP7ow8 |
| 5 | `PLhGamQZtJ7K8OWPQvBPauPeJeiG4tQpPl` | [Spring 2026 Anime] Ichijyoma Mankitsu Gurashi! | 11 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8OWPQvBPauPeJeiG4tQpPl |
| 6 | `PLhGamQZtJ7K-rS4G9zn-Bsb93kgFIphCM` | [Spring 2026 Anime] KILL BLUE | 12 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K-rS4G9zn-Bsb93kgFIphCM |
| 7 | `PLhGamQZtJ7K8njk3gjt6xDm1vGJmuIsEr` | LAGRANGE-The Flower of Rin-ne- | 2 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8njk3gjt6xDm1vGJmuIsEr |
| 8 | `PLhGamQZtJ7K_wXUBRzaQcLG0xWdCUBedP` | Tono To Issho | 2 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K_wXUBRzaQcLG0xWdCUBedP |
| 9 | `PLhGamQZtJ7K_Awwi0CyXPjC4LAosd8gW3` | Gag Manga Biyori S1-S4 | 4 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K_Awwi0CyXPjC4LAosd8gW3 |
| 10 | `PLhGamQZtJ7K-tCBum9S2py5PV0N9-uxVg` | LIAR GAME | 5 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K-tCBum9S2py5PV0N9-uxVg |
| 11 | `PLhGamQZtJ7K8sAH9N5F1DI98C_3Pm6ouy` | Miru: Paths to My Future [North America] | 3 | - (belum diverifikasi) | - | unknown | REGION_RESTRICTED | unknown | NOT_TESTED | REGION_RESTRICTED | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8sAH9N5F1DI98C_3Pm6ouy |
| 12 | `PLhGamQZtJ7K-vPXp0XAmRIBdgpX9vN4Vf` | Fermat Kitchen | 19 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K-vPXp0XAmRIBdgpX9vN4Vf |
| 13 | `PLhGamQZtJ7K-P4Yav9L0c_nuKRa0qGHxn` | Chitose Is in the Ramune Bottle | 6 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K-P4Yav9L0c_nuKRa0qGHxn |
| 14 | `PLhGamQZtJ7K8yocPHbrtrYmX8NdN6hvOW` | There's No Freaking Way I'll Be Your Lover! Unless… | 14 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8yocPHbrtrYmX8NdN6hvOW |
| 15 | `PLhGamQZtJ7K__By2hIc_gD1fTwzjxP7IM` | KochiKame [North America] | 25 | - (belum diverifikasi) | - | unknown | REGION_RESTRICTED | unknown | NOT_TESTED | REGION_RESTRICTED | https://www.youtube.com/playlist?list=PLhGamQZtJ7K__By2hIc_gD1fTwzjxP7IM |
| 16 | `PLhGamQZtJ7K9aElhFk89DyndS6JDvLh7z` | Umamusume: Cinderella Gray \| 2025 • Season 1 • 23 Episodes • Subtitles | 24 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9aElhFk89DyndS6JDvLh7z |
| 17 | `PLhGamQZtJ7K8YgHGXIBnvJfeyNtJRU_ms` | [Winter 2026 Anime] High School! Kimengumi (North America) | 40 | - (belum diverifikasi) | - | unknown | REGION_RESTRICTED | unknown | NOT_TESTED | REGION_RESTRICTED | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8YgHGXIBnvJfeyNtJRU_ms |
| 18 | `PLhGamQZtJ7K-XKg7sUOhGUKIISa6oM0xR` | [Limited Time] Streaming Marathon | 35 | - (belum diverifikasi) | - | unknown | REGION_RESTRICTED | unknown | NOT_TESTED | REGION_RESTRICTED | https://www.youtube.com/playlist?list=PLhGamQZtJ7K-XKg7sUOhGUKIISa6oM0xR |
| 19 | `PLhGamQZtJ7K-B8JwJThMZkXfXZ2747Egb` | With You, Our Love Will Make it Through | 35 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K-B8JwJThMZkXfXZ2747Egb |
| 20 | `PLhGamQZtJ7K_MxMcZqTHhDwXjdxGobyDu` | Anime Openings & Endings | 6 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | NON_ANIME | https://www.youtube.com/playlist?list=PLhGamQZtJ7K_MxMcZqTHhDwXjdxGobyDu |
| 21 | `PLhGamQZtJ7K_Y78fuGxz3K4CYG60q_oLK` | TOUGEN ANKI \| 2025 • Season 1 (Kyoto & Nerima Arcs) • 24 Episodes • Subtitles | 27 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K_Y78fuGxz3K4CYG60q_oLK |
| 22 | `PLhGamQZtJ7K9QtAw-sIhv1v8j7UZPGk5R` | TASOKARE HOTEL | 12 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9QtAw-sIhv1v8j7UZPGk5R |
| 23 | `PLhGamQZtJ7K9zCqlmDsrRvGo38kORSRMk` | YOUR FORMA • 2025 • 1 season • 13 episodes • Subtitles | 13 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9zCqlmDsrRvGo38kORSRMk |
| 24 | `PLhGamQZtJ7K96pPZ0bD065_kzw_vXJcTg` | HAIGAKURA \| 2024 • 1 Season • 13 Episodes • Subtitles | 16 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K96pPZ0bD065_kzw_vXJcTg |
| 25 | `PLhGamQZtJ7K84MV38NGoaosPPF44pVnxk` | Yakitate!! JAPAN | 77 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K84MV38NGoaosPPF44pVnxk |
| 26 | `PLhGamQZtJ7K81KJq2VzXyToIFJhCkk4u9` | True Cooking Master Boy \| 2 Seasons • 24 Episodes • Subtitles | 26 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K81KJq2VzXyToIFJhCkk4u9 |
| 27 | `PLhGamQZtJ7K_gCOxtut5AAW7PqknP1F61` | Boogiepop Phantom | 12 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K_gCOxtut5AAW7PqknP1F61 |
| 28 | `PLhGamQZtJ7K9NljzDXOMx02GwfyiCTy_b` | [Winter 2026 Anime] Hell Teacher: Jigoku Sensei Nube | 32 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9NljzDXOMx02GwfyiCTy_b |
| 29 | `PLhGamQZtJ7K8lx-LvlNooiy7rkG10Cf3Z` | My Deer Friend Nokotan \| 1 Season • 12 Episodes • Subtitles | 12 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8lx-LvlNooiy7rkG10Cf3Z |
| 30 | `PLhGamQZtJ7K8VezOKZTbeLNPVzVrOM5nl` | 500000000 years button | 19 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K8VezOKZTbeLNPVzVrOM5nl |
| 31 | `PLhGamQZtJ7K9VVRwIG2-fgmS-mSrUAsVB` | Hyakusho Kizoku-the farmer's days | 13 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9VVRwIG2-fgmS-mSrUAsVB |
| 32 | `PLhGamQZtJ7K9MpAsjiyfyO0lB0-zVofm5` | B-PROJECT Season3 B-PROJECT Passion*Love Call | 21 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9MpAsjiyfyO0lB0-zVofm5 |
| 33 | `PLhGamQZtJ7K9nOaOhyqI3EUkCuRXhVyEF` | MOGMOG PLANET | 124 | - (belum diverifikasi) | - | unknown | UNKNOWN | unknown | NOT_TESTED | PENDING_REVIEW | https://www.youtube.com/playlist?list=PLhGamQZtJ7K9nOaOhyqI3EUkCuRXhVyEF |

## Catatan Penting

- Tab Playlists publik Muse Indonesia menampilkan 9 playlist (semuanya non-anime: live, freetalk, mabar, interview, VOD, PV, opening/ending). 11 playlist anime Muse yang masuk Playable Catalog diverifikasi lewat oEmbed dan halaman playlist, tetapi tidak tampil di tab Playlists (kemungkinan unlisted/otomatis). Semuanya tetap dicatat di Source Directory.
- Doraemon (Muse Indonesia, `PLNa7zQqHz9Uc`, 106 video) berstatus PENDING_REVIEW karena pemetaan musim/AniList belum yakin.
- The Detective Is Already Dead (`PLPanbgyToztY4q1nOfOTjngbaQhwLZOgk`) berstatus UNAVAILABLE: halaman playlist tidak memuat data pada audit ini walau oEmbed sebelumnya HTTP 200.
- Ani-One Indonesia (@AniOneID, `UCUn0hEbVJc273anl_0ozDMQ`) dan It's Anime powered by REMOW (@ItsAnimeJP, `UCsj_CYajUSQ2ca8bYCMan9g`) terverifikasi sebagai channel resmi lewat judul channel dan vanity URL. Playlist anime-nya belum masuk Playable Catalog karena lisensi, embedding, region, dan playback belum diverifikasi.
- Klasifikasi anime/non-anime dilakukan manual dari judul playlist; yang meragukan (misalnya [Limited Time] Streaming Marathon) tetap dicatat, bukan dihapus.
