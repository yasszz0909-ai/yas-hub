# Cakupan Sumber AnimeHub

Dibuat: 2026-12-26
Sumber data: `reports/anime-recheck/stage-*.json` (15424 judul).

## Angka utama

| Ukuran | Jumlah | Porsi |
| --- | --- | --- |
| Judul dengan stream nyata (mp4/hls/archive/proxy) | 1494 | 9.7% |
| Judul hanya embed | 13930 | 90.3% |
| Judul tanpa stream | 0 | 0.0% |
| Sumber utama berbeda dari AniPm | 3266 | 21.2% |

Target rencana: minimal 30% judul punya dua sumber atau lebih. Angka itu belum
bisa dihitung dari laporan recheck, karena laporan hanya menyimpan sumber utama.
Butuh satu kali probe semua sumber per judul (bisa dari jaringan pengguna atau
dari CI), atau kolom `sourceCount` di laporan recheck berikutnya.

## Porsi sumber utama

| Sumber | Judul | Porsi | Stream nyata | Hanya embed |
| --- | --- | --- | --- | --- |
| AniPm | 12158 | 78.8% | 0 | 12158 |
| Otakudesu | 2092 | 13.6% | 603 | 1489 |
| Internet Archive | 752 | 4.9% | 722 | 30 |
| Nimegami | 300 | 1.9% | 83 | 217 |
| Samehadaku | 74 | 0.5% | 38 | 36 |
| Miruro | 48 | 0.3% | 48 | 0 |

## Jenis stream

| Jenis | Kemunculan | Porsi |
| --- | --- | --- |
| embed | 14641 | 94.9% |
| mp4 | 1438 | 9.3% |
| hls | 68 | 0.4% |

## Kandidat cadangan: hanya embed, 12 episode atau lebih (6238)

Judul ini paling rugi bila embed gagal. Urut dari episode terbanyak.

| Anime ID | Judul | Episode | Format | Sumber |
| --- | --- | --- | --- | --- |
| 12393 | Oyako Club | 1818 | TV_SHORT | AniPm |
| 97861 | Gudetama | 1717 | TV_SHORT | AniPm |
| 8213 | Hoka Hoka Kazoku | 1428 | TV_SHORT | AniPm |
| 10241 | Sekai Monoshiri Ryouko | 1006 | TV_SHORT | AniPm |
| 6277 | Manga Nippon Mukashibanashi (1976) | 936 | TV | AniPm |
| 20117 | Kotowaza House | 773 | TV_SHORT | AniPm |
| 121718 | Asa da yo! Kaishain | 744 | TV_SHORT | AniPm |
| 9768 | Shima Shima Tora no Shimajirou | 726 | TV | AniPm |
| 134107 | Wu Shang Shen Di 2 | 620 | ONA | AniPm |
| 136862 | Ni Tian Zhizun | 580 | ONA | AniPm |
| 120272 | Ling Jian Zun 4 | 560 | ONA | AniPm |
| 107070 | Xi Yangyang Yu Hui Tailang | 530 | TV_SHORT | AniPm |
| 7981 | Obake no Q-tarou (1985) | 510 | TV_SHORT | AniPm |
| 162691 | Ningyougeki | 510 | TV | AniPm |
| 155723 | Wushen Zhuzai: Da Wei Pian | 506 | ONA | AniPm |
| 1735 | NARUTO: Shippuuden | 500 | TV | AniPm |
| 119927 | Dubu Xiaoyao | 480 | ONA | AniPm |
| 121714 | Ohayou Ninja-tai Gatchaman | 475 | TV_SHORT | AniPm |
| 122521 | Jueshi Wu Hun | 440 | ONA | AniPm |
| 10797 | Kayoe! Chuugaku | 431 | TV_SHORT | AniPm |
| 13463 | Panda no Taputapu | 431 | TV_SHORT | AniPm |
| 9947 | Lan Mao | 424 | TV_SHORT | AniPm |
| 165524 | Lian Qi Shiwan Nian | 420 | ONA | AniPm |
| 101424 | PazuDora | 406 | TV | AniPm |
| 13457 | Tomodachi 8-nin | 398 | TV_SHORT | AniPm |
| 6131 | Charady no Joke na Mainichi | 365 | TV_SHORT | AniPm |
| 3545 | Kochira Katsushikaku Kameari Kouenmae Hashutsujo (TV) | 344 | TV | AniPm |
| 14211 | Instant History | 312 | TV_SHORT | AniPm |
| 6119 | Cookin' Idol Ai! Mai! Main! | 305 | TV_SHORT | AniPm |
| 10135 | Manga Hajimete Monogatari | 305 | TV | AniPm |
| 3683 | Kabatotto | 300 | TV_SHORT | AniPm |
| 4935 | Ikkyuu-san | 296 | TV | AniPm |
| 97938 | BORUTO: NARUTO NEXT GENERATIONS | 293 | TV | Otakudesu |
| 813 | Dragon Ball Z | 291 | TV | AniPm |
| 20077 | Dotanba no Manners | 283 | TV_SHORT | AniPm |
| 153418 | Wangu Shenhua | 280 | ONA | AniPm |
| 527 | Pocket Monsters | 276 | TV | AniPm |
| 117168 | Wushen Zhuzai | 272 | ONA | AniPm |
| 130741 | Otoppe | 265 | TV_SHORT | AniPm |
| 17601 | Nontan to Issho | 263 | TV_SHORT | AniPm |
| 11213 | Hoshi no Ko Poron | 260 | TV_SHORT | AniPm |
| 139939 | Gan to Gon | 260 | TV_SHORT | AniPm |
| 13163 | Furusato Saisei: Nippon no Mukashi Banashi | 258 | TV | AniPm |
| 185725 | Dushi Gu Xian Yi | 250 | ONA | AniPm |
| 181868 | Digital Tokoro-san | 245 | TV_SHORT | AniPm |
| 2222 | Dr. Slump: Arale-chan | 243 | TV | AniPm |
| 187215 | Good Morning!!! Doronjo | 243 | TV_SHORT | AniPm |
| 20025 | Itazura Tenshi Chippo-chan | 240 | TV_SHORT | AniPm |
| 177411 | Wan Jie Xian Zong 6 | 240 | ONA | AniPm |
| 18365 | Mazinger ZIP! | 237 | TV_SHORT | AniPm |
| 121717 | Ohayou Hakushon Daimaou | 237 | TV_SHORT | AniPm |
| 21727 | Aware! Meisaku-kun | 230 | TV_SHORT | AniPm |
| 174706 | Dan Dao Zhizun | 230 | ONA | AniPm |
| 142730 | Shen Wu Tianzun 2 | 227 | ONA | AniPm |
| 5374 | Miracle! Mimika | 225 | TV_SHORT | AniPm |
| 481 | Yu☆Gi☆Oh! Duel Monsters | 224 | TV | AniPm |
| 153777 | Wan Jie Duzun 2 | 224 | ONA | AniPm |
| 5821 | Zenmai Zamurai | 215 | TV_SHORT | AniPm |
| 122690 | Wan Jie Shenzhu 3 | 208 | ONA | AniPm |
| 129465 | Yincha's Gongfu Xueyuan | 208 | TV_SHORT | AniPm |
| 137671 | Zhe Tian | 208 | ONA | AniPm |
| 1604 | Katekyou Hitman REBORN! | 203 | TV | Otakudesu |
| 137683 | Douluo Dalu 2: Jueshi Tangmen | 202 | ONA | AniPm |
| 918 | Gintama | 201 | TV | AniPm |
| 7605 | Henbe | 200 | TV | AniPm |
| 9015 | Obake no... Holly | 200 | TV_SHORT | AniPm |
| 20243 | Gatapishi | 199 | TV_SHORT | AniPm |
| 1293 | Urusei Yatsura | 195 | TV | AniPm |
| 19087 | Kaiketsu Tamagon | 195 | TV_SHORT | AniPm |
| 508 | Tottoko Hamtarou | 193 | TV | AniPm |
| 2747 | Tetsuwan Atom | 193 | TV | AniPm |
| 1564 | Pocket Monsters Advanced Generation | 192 | TV | AniPm |
| 1565 | Pocket Monsters Diamond & Pearl | 191 | TV | AniPm |
| 138064 | Wo Qi Ku Le Baiwan Xiulianzhe | 190 | ONA | AniPm |
| 19157 | Youkai Watch | 188 | TV | Nimegami |
| 5834 | Kyojin no Hoshi | 182 | TV | AniPm |
| 482 | Yu☆Gi☆Oh! Duel Monsters GX | 180 | TV | AniPm |
| 9868 | Chinese Idiom Anime | 180 | TV_SHORT | AniPm |
| 137653 | Xian Ni | 180 | ONA | AniPm |
| 166410 | Wan Jie Zhizun 2 | 180 | ONA | AniPm |
| 179807 | Jueshi Zhan Hun | 180 | ONA | AniPm |
| 6702 | FAIRY TAIL | 175 | TV | Otakudesu |
| 166219 | Tunshi Xingkong 4 | 175 | ONA | AniPm |
| 2806 | Yadamon | 170 | TV_SHORT | AniPm |
| 5202 | Chirorin Mura Monogatari | 170 | TV_SHORT | AniPm |
| 6779 | Pokonyan! | 170 | TV_SHORT | AniPm |
| 97940 | Black Clover | 170 | TV | Otakudesu |
| 249 | Inuyasha | 167 | TV | Nimegami |
| 5534 | Hai! Akko Desu | 164 | TV | AniPm |
| 19999 | Sobakasu Pucchi | 162 | TV_SHORT | AniPm |
| 158871 | Pocket Monsters (2023) | 162 | TV | AniPm |
| 4598 | Urikupen Kyuujotai | 156 | TV_SHORT | AniPm |
| 5189 | Chou Tokkyuu Hikarian | 156 | TV_SHORT | AniPm |
| 8182 | Bouken Shounen Shadar | 156 | TV_SHORT | AniPm |
| 9070 | Oden-kun | 156 | TV_SHORT | AniPm |
| 12765 | Yuuyake Banchou | 156 | TV_SHORT | AniPm |
| 17467 | Otoko Ippiki Gaki Daishou | 156 | TV_SHORT | AniPm |
| 20005 | Pinch to Punch | 156 | TV_SHORT | AniPm |
| 102156 | Xia Lan | 156 | TV | AniPm |
| 130974 | Xiuluo Jian Zun | 156 | ONA | AniPm |
