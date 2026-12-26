# Selisih Jumlah Episode Katalog vs Sumber

Dibuat: 2026-12-26
Sumber data: `reports/anime-recheck/catalog.json`, `catalog-extra.json`,
dan `stage-*.json` (16 tahap).

Cara baca: `Katalog` = total episode di AniList. `Sumber` = jumlah episode di
daftar adapter sumber saat recheck. `episode` di laporan recheck selalu nomor
episode uji (1), jadi hanya jumlah daftar yang bisa dibandingkan.

Angka:
- Total judul di laporan: 15424
- Punya total episode katalog dan daftar episode sumber: 15202
- Selisih: 501
- Selisih >= 5 episode: 228
- Sumber lebih pendek: 283
- Sumber lebih panjang: 218
- Tidak punya daftar episode sumber: 0
- Tidak punya total episode katalog: 222

Kolom `Cek manual` masih kosong. Isi `cocok`, `sumber kurang`, atau
`katalog salah` setelah membuka tautan sumber. Jangan pakai angka ini untuk
mengubah peta sumber sebelum ada status manual.

## Sumber lebih pendek dari katalog (283)

| Anime ID | Judul | Format | Katalog | Sumber | Selisih | Sumber dipakai | Cek manual | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2471 | Doraemon (1979) | TV_SHORT | 1787 | 64 | -1723 | Internet Archive | [buka](https://archive.org/download/awi-doraemon-1979-s-01-e-01-576p-amzn-hevc-10bit-hindi-f-858-f-237_202509/%5BAWI%5D%20Dorae) |  |
| 4936 | Ninja Hattori-kun | TV_SHORT | 694 | 1 | -693 | Internet Archive | [buka](https://archive.org/download/ninja-hattori-kun-1966-tshs-episode-01-fec-2438-d/Ninja%20Hattori-kun%20(1966)%20%5BTSHS%5D) |  |
| 11595 | Perman (1983) | TV_SHORT | 526 | 4 | -522 | Internet Archive | [buka](https://archive.org/download/xtremex-perman-1983-1080p/Perman%20(1983)%20-%20003%20-%20Ganko%20is%20an%20Inept%20Detecti) |  |
| 6509 | Kiteretsu Daihyakka | TV | 331 | 7 | -324 | Internet Archive | [buka](https://archive.org/download/kiteretsu-daihyakka-001-1080p-arr/Kiteretsu%20Daihyakka%20-%20001%20%5B1080p%5D%5BARR%5D.mp) |  |
| 3006 | Atashinchi | TV | 330 | 36 | -294 | Internet Archive | [buka](https://archive.org/download/atashinchi-mak-makan-di-restoran-perancis_202506/ATASHINCHI%20-%20mak%20makan%20di%20restor) |  |
| 20075 | Obocchama-kun | TV | 164 | 1 | -163 | Internet Archive | [buka](https://archive.org/download/toonworld-4all-obocchama-kun-episode-001-mujhe-bhi-mil-gaya-ek-saccha-dost-480p-/%5BToonwor) |  |
| 3825 | Dokaben | TV | 163 | 3 | -160 | Internet Archive | [buka](https://archive.org/download/Dokaben/Volume%203.mp4) |  |
| 1550 | Attack No.1 | TV | 104 | 1 | -103 | Internet Archive | [buka](https://archive.org/download/attack-no.-1-cap-1/Attack%20no.1%20cap1.mp4) |  |
| 103297 | Larva | TV_SHORT | 104 | 2 | -102 | Internet Archive | [buka](https://archive.org/download/Flickr-4452174093/Larva-4452174093.mp4) |  |
| 18939 | Shimajirou Hesoka | TV_SHORT | 101 | 3 | -98 | Internet Archive | [buka](https://archive.org/download/shimajirou-hesoka-episode-01-2010-2025-10-13-21-45-0/Shimajirou%20Hesoka%20Episode%2001%202) |  |
| 4375 | Kyoro-chan | TV | 91 | 12 | -79 | Internet Archive | [buka](https://archive.org/download/kyoro-chan-episode-1-the-birth-of-kyoro-chan/Kyoro-chan%20Episode%201%20-%20The%20Birth%20o) |  |
| 2402 | Ashita no Joe | TV | 79 | 2 | -77 | Internet Archive | [buka](https://archive.org/download/episode-1_20250915/Episode%201.mp4) |  |
| 3437 | Mister Ajikko | TV | 99 | 40 | -59 | Internet Archive | [buka](https://archive.org/download/mister-ajikko-1987/%5B%E3%82%A2%E3%83%8B%E3%83%A1%20DVD%5D%20%E3%83%9F%E3%82%B9%E3%82%BF%E3) |  |
| 3975 | Uchi no 3 Shimai | TV | 102 | 43 | -59 | Internet Archive | [buka](https://archive.org/download/uchi-no-3-shimai-04-raw-tvo-x-264-aac-4-3-1440x-1080-zero-raws-3ac-23a-41_20260308/Uchi%20N) |  |
| 2686 | Tetsujin 28-gou | TV | 83 | 26 | -57 | Internet Archive | [buka](https://archive.org/download/tetsujin-28-gou-2004-22-the-end-of-the-rampage-mw-dd-38-e-902_202101/Tetsujin%2028-gou%20-2) |  |
| 5658 | Great Mazinger | TV | 56 | 1 | -55 | Internet Archive | [buka](https://archive.org/download/great-mazinger-episode-01-vostfr/Great%20Mazinger%20-%20Episode%201%20Vostfr.mp4) |  |
| 204269 | Odekake Kozame Season 2 | TV_SHORT | 72 | 19 | -53 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1185&episode=14479&quality=720&audio=sub&lang=id) |  |
| 3312 | Dr. Slump | TV | 74 | 22 | -52 | Internet Archive | [buka](https://archive.org/download/fansub_Dr._Slump/%5Bhaven-chikara%5DDr_Slump_-_01_%5BFD3A8FF0%5D.mp4) |  |
| 5071 | CROKET! | TV | 104 | 52 | -52 | Internet Archive | [buka](https://archive.org/download/croket-01-soy-el-banquero-croket/%C2%A1Croket!%2010%20%C2%A1Choque!%20%C2%A1Croket%20contra) |  |
| 2553 | Flanders no Inu | TV | 52 | 1 | -51 | Internet Archive | [buka](https://archive.org/download/flanders-no-inu-1997-2026-4-20-12-38-0/Flanders%20no%20Inu%201997%202026-4-20-12-38-0.mp4) |  |
| 3044 | Tetsuwan Atom (1980) | TV | 52 | 1 | -51 | Internet Archive | [buka](https://archive.org/download/tetsuwan-atom-1980-tshs-episode-01-betamax-rip-original-broadcast-with-subtitled/Tetsuwan%2) |  |
| 3907 | Ginga Sengoku Gunyuuden Rai | TV | 52 | 1 | -51 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=3440&episode=105433&quality=720&audio=sub&lang=id) |  |
| 110364 | Pac-World | TV | 52 | 1 | -51 | Internet Archive | [buka](https://archive.org/download/pac-world_episode_1_bandai_channel/pac-world_episode_1.mp4) |  |
| 181870 | Oraa Guzura Dado | TV | 52 | 1 | -51 | Internet Archive | [buka](https://archive.org/download/1_20240203_20240203_1706/%E3%81%8A%E3%82%89%E3%81%81%E3%82%B0%E3%82%BA%E3%83%A9%E3%81%A0%E3) |  |
| 99749 | FAIRY TAIL (2018) | TV | 51 | 1 | -50 | Internet Archive | [buka](https://archive.org/download/judas-fairy-tail-2018_202405/%5BJudas%5D%20Fairy%20Tail%20(2018)%20-%20S01E01.mkv) |  |
| 1683 | Di Gi Charat Nyo | TV_SHORT | 104 | 55 | -49 | Internet Archive | [buka](https://ani.pm/embed/ani/1683/1/sub) |  |
| 2574 | Kashi no Ki Mokku | TV | 52 | 3 | -49 | Internet Archive | [buka](https://archive.org/download/kashi-no-ki-mokku-ep-1-im-a-sad-wood-puppet/Kashi%20No%20Ki%20Mokku%20Ep%201%20(Im%20A%20Sa) |  |
| 2705 | Bakusou Kyoudai Let's & Go!! | TV | 51 | 2 | -49 | Internet Archive | [buka](https://ani.pm/embed/ani/2705/1/sub) |  |
| 15061 | Aikatsu! | TV | 50 | 1 | -49 | Internet Archive | [buka](https://archive.org/download/aikatsustage-1/Aikatsustage1.mp4) |  |
| 20905 | Tenkai Knights | TV | 52 | 3 | -49 | Internet Archive | [buka](https://archive.org/download/turner_video_135403/135403.ia.mp4) |  |
| 278 | Viewtiful Joe | TV | 51 | 3 | -48 | Internet Archive | [buka](https://archive.org/download/029968/029968_512kb.mp4) |  |
| 2283 | Red Baron | TV | 49 | 1 | -48 | Internet Archive | [buka](https://archive.org/download/henshin-man-super-robot-red-baron-01-bd-raw-1080p-h-264-10-bit-1/%5BHenshin-Man%5D%20Super%) |  |
| 8065 | Karakuri Kengou Den Musashi Lord | TV | 50 | 2 | -48 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=5163&episode=117925&quality=720&audio=sub&lang=id) |  |
| 20127 | Kariage-kun | TV | 59 | 11 | -48 | Internet Archive | [buka](https://archive.org/download/kariage-kun-2-vid-dl.net_202506/Kariage_Kun_(English_sub)_-_YouTube.ia.mp4) |  |
| 108852 | Bakugan Battle Planet | TV | 50 | 2 | -48 | Internet Archive | [buka](https://archive.org/download/bakugan-battle-planet-dub/Bakugan%20-%20Battle%20Planet%20-%20Epis%C3%B3dio%2001(720P_HD).i) |  |
| 171080 | Himitsu no AiPri | TV | 51 | 3 | -48 | Internet Archive | [buka](https://archive.org/download/himitsu-no-aipri-ep-1-en-fandub/1770365292639225.mp4) |  |
| 200 | Tenshi na Konamaiki | TV | 50 | 3 | -47 | Internet Archive | [buka](https://archive.org/download/fansub_Tenshi_na_Konamaiki/%5Ba-e%5D_Tenshi_na_Konamaiki_01.mp4) |  |
| 4286 | BONOBONO | TV | 48 | 1 | -47 | Internet Archive | [buka](https://ani.pm/embed/ani/4286/1/sub) |  |
| 8179 | Eagle Sam | TV | 51 | 4 | -47 | Internet Archive | [buka](https://archive.org/download/eagle-sam-tv-series/Eagle_Sam-49-Eagle_Sam_Dies_Twice-Spring_in_Love_with_Birdieland.mp4) |  |
| 427 | Kaleido Star | TV | 51 | 5 | -46 | Internet Archive | [buka](https://archive.org/download/turner_video_10892/10892.ia.mp4) |  |
| 2598 | Juusenki L-Gaim | TV | 54 | 8 | -46 | Internet Archive | [buka](https://archive.org/download/dbd-raws-juusenki-l-gaim-01-1080-p-bdrip-hevc-10bit-flac/%5BDBD-Raws%5D%5BJuusenki_L-Gaim%5) |  |
| 3325 | Yuusha Exkaiser | TV | 48 | 2 | -46 | Internet Archive | [buka](https://archive.org/download/yuusha-exkaiser-episode-01-c-m-pdsg-vhs-audio-cbf-7629-e/Yuusha%20Exkaiser%20-%20Episode%20) |  |
| 7681 | Kyouryuu Wakusei | TV | 60 | 14 | -46 | Internet Archive | [buka](https://archive.org/download/kyouryuuwakusei/Kyouryuu%20Wakusei/%5BhSa%5D%20Kyouryuu%20Wakusei%20%5B%E6%81%90%E7%AB%9C%E) |  |
| 1932 | Yes! Precure 5 | TV | 49 | 5 | -44 | Internet Archive | [buka](https://archive.org/download/yes-precure-5-ep-1_202603/Yes!%20Precure%205%20EP%201.mp4) |  |
| 2400 | Ghost Sweeper Mikami | TV | 45 | 2 | -43 | Internet Archive | [buka](https://archive.org/download/SNES_Longplay_103_Ghost_Sweeper_Mikami/GhostSweeperMikami.mp4) |  |
| 10210 | Bug tte Honey | TV | 51 | 8 | -43 | Internet Archive | [buka](https://archive.org/download/r-raws-bugtte-honey-01-web-dl-1080p-122-ba-36-c/%5BR-Raws%5D%20Bugtte%20Honey%20-%2001%20%5) |  |
| 10250 | Ultra B | TV | 119 | 76 | -43 | Internet Archive | [buka](https://archive.org/download/ultra-b-episode-samurai-b-ultra-b-hindi-cartoon_202506/Ultra%20b%20-%20episode%20samurai%20) |  |
| 1816 | Sonic X | TV | 52 | 10 | -42 | Internet Archive | [buka](https://archive.org/download/vidssave.com-sonic-x-ep-01-chaos-control-freaks-english-dub-full-episode-720-p/vidssave.com) |  |
| 2803 | Densetsu no Yuusha Da-Garn | TV | 46 | 4 | -42 | Internet Archive | [buka](https://archive.org/download/densetsu-no-yuusha-da-garn-ep-1/densetsu-no-yuusha-da-garn-ep-1.mp4) |  |
| 169096 | Heli-Tako Puu-chan | TV_SHORT | 42 | 1 | -41 | Internet Archive | [buka](https://archive.org/download/helitakopuuchan/%5BhSa%5D%20Heli-Tako%20Puu-chan%20%5B%E3%83%98%E3%83%AA%E3%82%BF%E3%82%B3%) |  |
| 106 | Hana Yori Dango | TV | 51 | 11 | -40 | Internet Archive | [buka](https://archive.org/download/hana-yori-dango-s-2-ep-01-turkce-altyazili-sowon-khan_202412/Hana%20Yori%20Dango%20S2%20EP0) |  |
| 18155 | Line Town | TV | 50 | 10 | -40 | Internet Archive | [buka](https://archive.org/download/linetownenglish/89%20and%2090%20-%20Switched%20and%20Hosting%20The%20King.ia.mp4) |  |
| 795 | Onii-sama e... | TV | 39 | 1 | -38 | Internet Archive | [buka](https://archive.org/download/mgs-onii-sama-e/%5BMGS%5D_-_Onii-Sama_E..._-_Episode_09_-_%5BC242BBEB%5D.mp4) |  |
| 4773 | Yamato Takeru | TV | 37 | 1 | -36 | Internet Archive | [buka](https://archive.org/download/Yamato_Takeru_1993/Yamato_Takeru_1993.mp4) |  |
| 20742 | PriPara | TV | 38 | 3 | -35 | Internet Archive | [buka](https://archive.org/download/pripara-ep-1/Pripara%20-%20Ep%201.ia.mp4) |  |
| 1021 | Kaikan Phrase | TV | 44 | 11 | -33 | Internet Archive | [buka](https://archive.org/download/kaikan-phrase_11/Kaikan_Phrase_02.mp4) |  |
| 3356 | Mahoutsukai Sally | TV | 109 | 76 | -33 | Internet Archive | [buka](https://archive.org/download/sally-1-20/sally%2080.mp4) |  |
| 386 | H2 | TV | 41 | 12 | -29 | Internet Archive | [buka](https://archive.org/download/h2_20230206/h2.mp4) |  |
| 153412 | Duel Masters WIN | TV | 29 | 1 | -28 | Internet Archive | [buka](https://archive.org/download/duel-masters-win-01/Duel%20Masters%20Win-01.ia.mp4) |  |
| 4470 | Gene Diver | TV | 56 | 29 | -27 | Internet Archive | [buka](https://archive.org/download/genediverraw/%5BRAW%5D%20Gene%20Diver/Gene%20Diver%20-%2028%20RAW.mp4) |  |
| 2836 | Chiisana Viking Vickie | TV | 78 | 52 | -26 | Internet Archive | [buka](https://archive.org/download/r-raws-chiisana-viking-vickie-21-web-dl-480p-1-d-5194-c-0/%5BR-Raws%5D%20Chiisana%20Viking%) |  |
| 6303 | Perman | TV | 54 | 28 | -26 | Internet Archive | [buka](https://archive.org/download/perman-iso/PERMAN1_2.mp4) |  |
| 17671 | Animal 1 | TV | 27 | 1 | -26 | Internet Archive | [buka](https://archive.org/download/Animal1_868/10.mp4) |  |
| 19157 | Youkai Watch | TV | 214 | 188 | -26 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=2702&episode=27363&quality=720&audio=sub&lang=id) |  |
| 3290 | Vampiyan Kids | TV | 26 | 1 | -25 | Internet Archive | [buka](https://archive.org/download/vampiyankids/Vampiyan%20Kids%20Episode%2001%20(12)%20(FM%20SD%20Fansub%5B1%5D.mp4) |  |
| 3327 | Giant Gorg | TV | 26 | 1 | -25 | Internet Archive | [buka](https://archive.org/download/turner_video_393944/393944.mp4) |  |
| 21050 | Momokuri | ONA | 26 | 1 | -25 | Internet Archive | [buka](https://archive.org/download/momokuri-episode-1-english-subtitle-full-screen/Ontiva.com_Momokuri%20Episode%201%20-%20Eng) |  |
| 185 | Initial D | TV | 26 | 2 | -24 | Internet Archive | [buka](https://archive.org/download/initial_D/jaychou_512kb.mp4) |  |
| 333 | Mama wa Shougaku 4 Nensei | TV | 51 | 27 | -24 | Internet Archive | [buka](https://archive.org/download/mama-wa-shougaku-4-nensei-dvd-iso/%5BDVDISO%5D%20Mama%20wa%20Shougaku%204%20Nensei/MAMA4_2_) |  |
| 417 | RAGNAROK THE ANIMATION | TV | 26 | 2 | -24 | Internet Archive | [buka](https://archive.org/download/turner_video_135177/135177.ia.mp4) |  |
| 1685 | Duel Masters | TV | 26 | 2 | -24 | Internet Archive | [buka](https://archive.org/download/duel-masters-2017-episode-1-english-subbed/Duel%20Masters%202017%20Episode%201%20English%20) |  |
| 2002 | Heroic Age | TV | 26 | 2 | -24 | Internet Archive | [buka](https://archive.org/download/turner_video_134296/134296.ia.mp4) |  |
| 3655 | Nabari no Ou | TV | 26 | 2 | -24 | Internet Archive | [buka](https://archive.org/download/turner_video_134768/134768.ia.mp4) |  |
| 4439 | Kurenai Sanshirou | TV | 26 | 2 | -24 | Internet Archive | [buka](https://archive.org/download/01-o-vento-vermelho/01%20-%20O%20Vento%20Vermelho.ia.mp4) |  |
| 7109 | Gyouten Ningen Batsealer | TV | 52 | 28 | -24 | Internet Archive | [buka](https://archive.org/download/gyouten-ningen-batsealer/Gyouten%20Ningen%20Batsealer%20Volume%2002.mp4) |  |
| 10709 | Manga Nihon Keizai Nyuumon | TV | 25 | 1 | -24 | Internet Archive | [buka](https://archive.org/download/manga-nihon-keizai-nyuumon-episodes-1-4-vhs-avc-flac/%5BWOWMDildo%5D%20Manga%20Nihon%20Keiz) |  |
| 12243 | Game Center Arashi | TV | 26 | 2 | -24 | Nimegami | [buka](https://archive.org/download/game-center-arashi-e.-01-japanime-ai-upscale-4-k-ultra-hd/Game%20Center%20Arashi%20E.01%20J) |  |
| 1690 | Bokurano | TV | 24 | 1 | -23 | Internet Archive | [buka](https://archive.org/download/turner_video_83000/83000.mp4) |  |
| 3470 | Special A | TV | 24 | 1 | -23 | Internet Archive | [buka](https://archive.org/download/special-a-ep-1/Special%20A%20Ep1.mp4) |  |
| 131009 | Chunqiu Feng Shen | ONA | 24 | 1 | -23 | Internet Archive | [buka](https://archive.org/download/chunqiu-feng-shen-ep-01/ChunqiuFengShenEP01.mp4) |  |
| 194207 | Pan Dorobou | TV_SHORT | 26 | 3 | -23 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1402&episode=15887&quality=720&audio=sub&lang=id) |  |
| 483 | Kurau Phantom Memory | TV | 24 | 2 | -22 | Internet Archive | [buka](https://archive.org/download/turner_video_134387/134387.ia.mp4) |  |
| 506 | Glass no Kamen | TV | 23 | 1 | -22 | Internet Archive | [buka](https://archive.org/download/GlassNoKamenS01Ep01/Glass_no_Kamen_-_S01_Ep01.mp4) |  |
| 20461 | Le Chevalier D'Eon | TV | 24 | 2 | -22 | Internet Archive | [buka](https://archive.org/download/turner_video_134758/134758.ia.mp4) |  |
| 21512 | Ensemble Stars! | TV | 24 | 2 | -22 | Internet Archive | [buka](https://archive.org/download/turner_video_10835/10835.ia.mp4) |  |
| 198117 | GANGLION | TV_SHORT | 24 | 2 | -22 | Internet Archive | [buka](https://archive.org/download/vaikunthanganglion/aspiration_ganglion_512kb.mp4) |  |
| 6636 | Chou Kousoku Galvion | TV | 22 | 1 | -21 | Internet Archive | [buka](https://archive.org/download/chou-kousoku-galvion-s-01-e-01-v-3-kimoi-tv.com_20250816/Chou_Kousoku_GALVION_S01E01V3_Kimo) |  |
| 616 | Nurse Angel Ririka SOS | TV | 35 | 15 | -20 | Internet Archive | [buka](https://archive.org/download/nurse-angel-ririka-sos-eng-sub-16-20/Nurse%20Angel%20Ririka%20SOS%20Eng%20Sub%2016-20.ia.mp) |  |
| 355 | Shakugan no Shana | TV | 24 | 5 | -19 | Internet Archive | [buka](https://archive.org/download/turner_video_134223/134223.ia.mp4) |  |
| 611 | Platonic Chain | TV_SHORT | 24 | 5 | -19 | Internet Archive | [buka](https://archive.org/download/Platonic2001/Platonic2001_edit.mp4) |  |
| 1826 | Deltora Quest | TV | 65 | 46 | -19 | Internet Archive | [buka](https://archive.org/download/deltora-quest-episode-14-english-subbed_202306/deltora%20quest%20jap%20part1/Deltora%20Ques) |  |
| 3185 | Fortune Quest L | TV | 26 | 7 | -19 | Internet Archive | [buka](https://archive.org/download/vts-01-1_20221009/VTS_01_1.mp4) |  |
| 958 | HeatGuy J | TV | 25 | 7 | -18 | Internet Archive | [buka](https://archive.org/download/fansub_Heatguy_J/Heatguy%20J%20-%2001%20%5BSolar%5D.mp4) |  |
| 14333 | Tanken Driland | TV | 37 | 19 | -18 | Internet Archive | [buka](https://archive.org/download/linguistic-tanken-driland-episode-06-multiple-subtitles/%5BLinguistic%5D%20Tanken%20Driland) |  |
| 14989 | Chousoku Henkei Gyrozetter | TV | 51 | 33 | -18 | Internet Archive | [buka](https://archive.org/download/chousoku-henkei-gyrozetter-sub/Chousoku%20Henkei%20Gyrozetter%2033.mp4) |  |
| 129246 | Bu Mie Shen Wang | ONA | 19 | 1 | -18 | Internet Archive | [buka](https://archive.org/download/bu-mie-shen-wang-ep-01/BuMieShenWangEP01.mp4) |  |
| 212799 | Marronnier Oukoku no Shichinin no Kishi | TV | 20 | 2 | -18 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1482&episode=17530&quality=720&audio=sub&lang=id) |  |
| 3023 | Esper Mami | TV | 119 | 102 | -17 | Internet Archive | [buka](https://archive.org/download/esper-mami-hoshizora-no-dancing-doll_202506/Esper%20Mami%20Hoshizora%20no%20Dancing%20Doll.) |  |
| 150654 | MOONRISE | ONA | 18 | 2 | -16 | Internet Archive | [buka](https://archive.org/download/moonrise_201510/moonrise-no-audio.mp4) |  |
| 188050 | Spookiz | ONA | 26 | 10 | -16 | Internet Archive | [buka](https://archive.org/download/Spookiz_201905/Spookiz%20-%20Zombies%20go%20crazy!%20-%20%EC%8A%A4%ED%91%B8%ED%82%A4%EC%A6%) |  |
| 1136 | Betterman | TV | 26 | 11 | -15 | Internet Archive | [buka](https://archive.org/download/betterman_201405/closer%20edit1.mp4) |  |
| 5091 | Manga Sarutobi Sasuke | TV | 24 | 9 | -15 | Internet Archive | [buka](https://archive.org/download/20_20260812/7.ia.mp4) |  |
| 6094 | a piece of PHANTASMAGORIA | OVA | 15 | 1 | -14 | Internet Archive | [buka](https://archive.org/download/kn-f-a-piece-of-phantasmagoria-dvd-rip-352p-sub-espanol-caa-5-c-3-f-8/%5BKnF%5D%20A%20Piece) |  |
| 8853 | Chouriki Robo Galatt | TV | 25 | 12 | -13 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=577&episode=5871&quality=720&audio=sub&lang=id) |  |
| 206949 | Kyouran Reijou Nia Liston | TV | 25 | 12 | -13 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.baLkiDEV9PRhQoB84B_m4KnCcZaZf3DS7G1PJXk-RqR6htKI1uDuNXMj) |  |
| 633 | Legend of Basara | TV | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/Legend_of_Basara/Legend_of_Basara.mp4) |  |
| 721 | Princess Tutu | TV | 38 | 26 | -12 | Internet Archive | [buka](https://archive.org/download/tutu26/tutu1.mp4) |  |
| 919 | RAY THE ANIMATION | TV | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/ray-the-animation_202511/Episode%2013.mkv) |  |
| 1138 | Medarot | TV | 52 | 40 | -12 | Internet Archive | [buka](https://archive.org/download/square-subs-medarot-01-bbcf-352-b.mkv/%5BSquareSubs%5D_Medarot_-_01_%5BBBCF352B%5D.mkv.mp4) |  |
| 1623 | G-on Riders | TV | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/fansub_G-On_Riders/%5Bm-a%5D_G-On_Riders_09.mp4) |  |
| 17681 | Zettai Bouei Leviathan | TV | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/OKanime.comZettaiBoueiLeviathan/%5BOKanime.com%5D%20Zettai%20Bouei%20Leviathan.mp4) |  |
| 109946 | Super Crooks | ONA | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/super-crooks/Super%20Crooks/SuperCrooks-OP1.mp4) |  |
| 125640 | Getter Robo Arc | TV | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/getter-robo-arc_202605/Getter%20Robo%20Arc%20-%2001.mkv) |  |
| 136668 | BeyWheelz | TV | 13 | 1 | -12 | Internet Archive | [buka](https://archive.org/download/beywheelz-season-1-episode-1-full-in-hindi-dubbed/BeyWheelz%20S1%20part%201.ia.mp4) |  |
| 169930 | T・P Bon | ONA | 24 | 12 | -12 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.xvgJUnDrSn4Q2gXkunBtS0vsfzYXgDE-yDnUhXRIfMlVoWtuhL6W-V1A) |  |
| 576 | Magikano | TV | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/turner_video_134623/134623.ia.mp4) |  |
| 1126 | Figure 17: Tsubasa & Hikaru | TV | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/turner_video_134691/134691.ia.mp4) |  |
| 1139 | Monkey Magic | TV | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/20250131-021503/20250131_021503.mp4) |  |
| 1704 | EAT-MAN | TV | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/eat-man/Eat-Man/EatMan-OP1.mp4) |  |
| 3535 | Neko Ramen | ONA | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/neko-ramen-taisho-2008/Neko%20Ramen%20Taisho%20(2008).ia.mp4) |  |
| 9737 | Appleseed XIII | OVA | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/turner_video_135171/135171.ia.mp4) |  |
| 11809 | gdgd Fairies | TV_SHORT | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/gdgdep1/gdgd%E5%A6%96%E7%B2%BEs%E3%81%90%E3%81%A0%E3%81%90%E3%81%A0%E3%81%B5%E3%81%87%E3%81) |  |
| 18919 | The Midnight★Animal | ONA | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/TheMidnightAnimal/%E3%82%B6%E3%83%BB%E3%83%9F%E3%83%83%E3%83%89%E3%83%8A%E3%82%A4%E3%83%88%) |  |
| 20649 | Bakumatsu Rock | TV | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/bakumatsu-rock-ep.-1-anime-hype-train/Bakumatsu%20Rock%20Ep.%201%20-%20ANIME%20HYPE%20TRAIN) |  |
| 20677 | DRAMAtical Murder | TV | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/dramatical-murder-ep.-1-anime-hype-train/DRAMAtical%20Murder%20Ep.%201%20-%20ANIME%20HYPE%2) |  |
| 21422 | Mahou Shoujo Nante Mou Ii desu kara. | TV_SHORT | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/rh-mahou-shoujo-nante-mouiidesukara-1080p/%5BRH%5D%20Mahou%20Shoujo%20Nante%20Mou%20Ii%20De) |  |
| 21558 | D.Gray-man HALLOW | TV | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/turner_video_5845/5845.mp4) |  |
| 21782 | Fudanshi Koukou Seikatsu | TV_SHORT | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/FudanshiKoukouSeikatsukrossSub/fudanshi%20koukou%20seikatsu%5Bkross-sub%5D.mp4) |  |
| 97663 | Knight's & Magic | TV | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/turner_video_83030/83030.ia.mp4) |  |
| 114263 | Rail Romanesque | TV_SHORT | 12 | 1 | -11 | Internet Archive | [buka](https://archive.org/download/turner_video_82786/82786.mp4) |  |
| 119837 | Larva Island | ONA | 13 | 2 | -11 | Internet Archive | [buka](https://archive.org/download/larva-island-s-1-e-1-720-p/Larva%20Island-S1E1-720P.mp4) |  |
| 138882 | Kumichou Musume to Sewagakari | TV | 12 | 1 | -11 | Nimegami | [buka](https://hxfile.co/415iqcfaba5z) |  |
| 145968 | Cap Kakumei Bottleman DX | TV_SHORT | 51 | 40 | -11 | Internet Archive | [buka](https://archive.org/download/cap-kakumei-bottleman-dx-sub/Cap%20Kakumei%20Bottleman%20DX%20-%2009.mp4) |  |
| 174654 | NEET Kunoichi to Naze ka Dousei Hajimemashita | ONA | 24 | 13 | -11 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.ddhdW6KJ-zopbeOObmrFqkDEK5-J-9NNtWFvTIJfM4FNQ2ge64DkBa2C) |  |
| 187316 | Gensou Suikoden | TV | 23 | 12 | -11 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.OnTSaqk_K6T8OzTHts2UyoqVdpypPJ2o1A3EYQyRR7ltC-_q9njvqxhe) |  |
| 180 | Vandread | TV | 13 | 3 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_133584/133584.ia.mp4) |  |
| 274 | Kiddy Grade | TV | 24 | 14 | -10 | Internet Archive | [buka](https://archive.org/download/fansub_Kiddy_Grade/Kiddy%20Grade%20-%2014.mp4) |  |
| 1349 | A.D. Police | TV | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_134364/134364.ia.mp4) |  |
| 1607 | Venus Versus Virus | TV | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_136079/136079.ia.mp4) |  |
| 2605 | Sayonara Zetsubou Sensei | TV | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/celery-sayonara-zetsubou-sensei-s-01-e-01/%5Bcelery%5DSayonara%20Zetsubou%20Sensei%20-%20S0) |  |
| 3081 | Attacker YOU! | TV | 58 | 48 | -10 | Internet Archive | [buka](https://archive.org/download/johnny-englishsubs-attacker-you-35-a-32-de-272/Attacker%20You!/%5BJohnny-englishsubs%5D_Att) |  |
| 3457 | Vampire Knight | TV | 13 | 3 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_5680/5680.ia.mp4) |  |
| 4618 | RideBack | TV | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_134361/134361.ia.mp4) |  |
| 6701 | Jim Button | TV | 26 | 16 | -10 | Internet Archive | [buka](https://archive.org/download/jim-button/4.mp4) |  |
| 6747 | Dance in the Vampire Bund | TV | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_134749/134749.ia.mp4) |  |
| 19315 | Pupa | TV_SHORT | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/GraceWadholmPupa/Pupa2007_12_17_13_06_06.avi) |  |
| 98577 | Musashino! | TV_SHORT | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/musashino-sub/Musashino!%2002.mp4) |  |
| 104009 | Rinshi!! Ekoda-chan | TV | 12 | 2 | -10 | Internet Archive | [buka](https://archive.org/download/turner_video_10942/10942.ia.mp4) |  |
| 130052 | Hazedon | TV | 26 | 16 | -10 | Internet Archive | [buka](https://archive.org/download/hazedon/Hazedon%2010.mp4) |  |
| 553 | Yami no Matsuei | TV | 13 | 4 | -9 | Internet Archive | [buka](https://archive.org/download/yami-no-matsuei-1/yami%20no%20matsuei%201.mp4) |  |
| 1769 | OH! Super Milk-Chan | TV | 12 | 3 | -9 | Internet Archive | [buka](https://archive.org/download/fansub_Oh_Super_Milk_Chan/OH!_Super_Milk-chan_-_01_%5Bh-b%5D.mp4) |  |
| 5628 | 21 Emon | TV | 39 | 30 | -9 | Internet Archive | [buka](https://archive.org/download/21-emon-ep-21_202506/21_emon_ep_1.ia.mp4) |  |
| 6895 | Hakuouki | TV | 12 | 3 | -9 | Internet Archive | [buka](https://archive.org/download/hakuouki_638/Hakuouki-ep5HdSqwghlsTeam.mp4) |  |
| 12951 | AWOL | TV | 12 | 3 | -9 | Internet Archive | [buka](https://archive.org/download/awol.-2016.1080p.-webrip.x-264-rarbg/AWOL.2016.1080p.WEBRip.x264-RARBG.ia.mp4) |  |
| 21756 | Infini-T Force | TV | 12 | 3 | -9 | Internet Archive | [buka](https://archive.org/download/turner_video_6298/6298.ia.mp4) |  |
| 141350 | Kunoichi Tsubaki no Mune no Uchi | TV | 13 | 4 | -9 | Nimegami | [buka](https://hxfile.co/f9g3ejevivt4) |  |
| 561 | Sakura Taisen | TV | 25 | 17 | -8 | Internet Archive | [buka](https://archive.org/download/sakura-taisen-e-01/Sakura%20Taisen%20E01.mp4) |  |
| 1303 | Animatrix | OVA | 9 | 1 | -8 | Internet Archive | [buka](https://archive.org/download/animatrix_202610/animatrix.mp4) |  |
| 1486 | Kodomo no Omocha | TV | 102 | 94 | -8 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=4084&episode=43029&quality=720&audio=sub&lang=id) |  |
| 2182 | Robot Carnival | OVA | 9 | 1 | -8 | Internet Archive | [buka](https://archive.org/download/robot-carnival/Robot%20Carnival.mp4) |  |
| 4054 | BuBu ChaCha | TV | 26 | 18 | -8 | Internet Archive | [buka](https://archive.org/download/BubuChachaEnglishDub/BBCC%2344_EN.mp4) |  |
| 9181 | Motto To LOVE-Ru | TV | 12 | 4 | -8 | Internet Archive | [buka](https://archive.org/download/to-love-ru-cap-4-fandub-latino-parte-1/To%20love%20ru%20cap%204%20Fandub%20latino%20parte%2) |  |
| 16099 | Sword Art Offline | SPECIAL | 9 | 1 | -8 | Internet Archive | [buka](https://archive.org/download/20170128-sword-art-offline/20170128_Sword%20Art%20Offline.mp4) |  |
| 112323 | Arifureta Shokugyou de Sekai Saikyou 2nd season | TV | 12 | 4 | -8 | Internet Archive | [buka](https://archive.org/download/arifureta-shokugyou-de-sekai-saikyou-2nd-season-episode-1/Arifureta%20Shokugyou%20de%20Seka) |  |
| 188034 | Girls und Panzer: Motto Love Love Sakusen desu! | TV | 12 | 4 | -8 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.ig8IdXE4mlAiU2xV1WNn_6Obife85_F_sWQwxj67vS3DSsRFxiR6qnJc) |  |
| 231 | Asagiri no Miko | TV_SHORT | 26 | 19 | -7 | Internet Archive | [buka](https://archive.org/download/fansub_Asagiri_No_Miko/%5BIshin%5D%20Asagiri%20no%20Miko%20-%2006.mp4) |  |
| 411 | Gun × Sword | TV | 26 | 19 | -7 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=3740&episode=107161&quality=720&audio=sub&lang=id) |  |
| 952 | Magical Nyan Nyan Taruto | TV | 12 | 5 | -7 | Internet Archive | [buka](https://archive.org/download/fansub_Magical_Nyan_Nyan_Taruto/Magical%20Nyan%20Nyan%20Taruto%20-%2001%20%5BE-F%5D.mp4) |  |
| 1498 | BLACK BLOOD BROTHERS | TV | 12 | 5 | -7 | Internet Archive | [buka](https://archive.org/download/Wowcowmold-BlackBloodBrothersEp1Part1Dubbed173-3/Wowcowmold-BlackBloodBrothersEp1Part1Dubbe) |  |
| 2040 | Mahou no Angel Sweet Mint | TV | 47 | 40 | -7 | Internet Archive | [buka](https://archive.org/download/mahou-no-angel-sweet-mint-episode-19/Mahou%20no%20Angel%20Sweet%20Mint%20Episode%201.mp4) |  |
| 20493 | Joshikousei Nobunaga-chan!! | ONA | 10 | 3 | -7 | Internet Archive | [buka](https://archive.org/download/joshikousei-nobunaga-chan/Joshikousei%20Nobunaga-chan!!%2000.mp4) |  |
| 111323 | Gal to Kyouryuu | TV | 12 | 5 | -7 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.KZdPGLI2ikzRM4kcfwe_5LjekyoCJV9X3KBWG9ak8DIvSrNeFmqHU-iJ) |  |
| 177271 | Kakuriyo no Yadomeshi 2nd Season | TV | 12 | 5 | -7 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.5M1S52mItVchWg--DeJnp_XfFqc3xPtUio9d9VeD2GXW2sY9ZJXBsT2e) |  |
| 198709 | Tefuda ga Oome no Victoria | TV | 9 | 2 | -7 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1217&episode=14600&quality=720&audio=sub&lang=id) |  |
| 634 | Koi Kaze | TV | 13 | 7 | -6 | Internet Archive | [buka](https://archive.org/download/at-koi-kaze.-dv-d-rip-05-crc-bd-166956/%5BAT%5D_Koi_Kaze.DvD-Rip_05_-_CRC(BD166956).avi) |  |
| 750 | Binchou-tan | TV_SHORT | 12 | 6 | -6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.sZaAT9BMcgEDIL6BkvJJLQ_njeLaE-QXazOUukwpI-YY5DAYRMEKaIqK) |  |
| 3176 | Nessa no Haou Gandalla | TV | 26 | 20 | -6 | Internet Archive | [buka](https://archive.org/download/nadja-nessa-no-haou-gandalla/%5BNadja%20Applefield%20Fansub%5D%20Nessa%20no%20Haou%20Gandal) |  |
| 3615 | Neo Angelique Abyss | TV | 13 | 7 | -6 | Internet Archive | [buka](https://archive.org/download/animeoutneoangeliqueabyss01480pbluelobsterrapidbot/%5BAnimeOut%5D%20Neo%20Angelique%20Abyss) |  |
| 4419 | Catman | ONA | 7 | 1 | -6 | Internet Archive | [buka](https://archive.org/download/horaelpinchegato/horaelpinchegato.mp4) |  |
| 8194 | Akuma-kun | TV | 42 | 36 | -6 | Internet Archive | [buka](https://archive.org/download/cd-a-fuckill-akuma-kun-1989-09-v-2-480p-28551866/%5BCdA-FUCKILL%5D%20Akuma-kun%20(1989)%20-) |  |
| 102352 | Super Dragon Ball Heroes | ONA | 56 | 50 | -6 | Samehadaku | [buka](https://ani.pm/embed/ani/102352/1/sub) |  |
| 168537 | Haigakura | TV | 13 | 7 | -6 | Samehadaku | [buka](https://s0.wibufile.com/video01/Hgkr-1-FULLHD-SAMEHADAKU.CARE.mp4) |  |
| 177634 | Diamond no Ace act II: Second Season | TV | 13 | 7 | -6 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1154&episode=14114&quality=720&audio=sub&lang=id) |  |
| 210375 | Daikenja Riddle no Jikan Gyakko | TV_SHORT | 12 | 6 | -6 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1116&episode=13832&quality=720&audio=sub&lang=id) |  |
| 824 | Guardian Hearts | OVA | 6 | 1 | -5 | Internet Archive | [buka](https://archive.org/download/fansub_Guardian_Hearts/%5BMiyuki-Fansubs%5D%20Guardian%20Hearts%2001-02%20%5BXviD%5D%20%5BE) |  |
| 968 | Fighting Beauty Wulong REBIRTH | TV | 25 | 20 | -5 | Internet Archive | [buka](https://archive.org/download/dvdiso-fighting-beauty-wulong-rebirth/WULONG_REBIRTH_013.mp4) |  |
| 1219 | Chocotto Sister | TV | 24 | 19 | -5 | Internet Archive | [buka](https://archive.org/download/hinata-sou-chocotto-sister-01-8-ecd-2-c-89/Chocotto%20Sister%2018%20-%20DVD%20720p%20%5BLyr) |  |
| 1460 | Uchuu no Kishi Tekkaman Blade II | OVA | 6 | 1 | -5 | Internet Archive | [buka](https://archive.org/download/uchuu-no-kishi-tekkaman-blade-ii-06-end-bdrip-1440x-1080p-x-265-hevc-flac-dual-audiosxales/) |  |
| 6979 | Shukufuku no Campanella | TV | 12 | 7 | -5 | Internet Archive | [buka](https://ani.pm/embed/ani/6979/1/sub) |  |
| 9526 | Wolf Guy | OVA | 6 | 1 | -5 | Internet Archive | [buka](https://archive.org/download/wolf-guy/Wolf%20Guy.mp4) |  |
| 11697 | Area no Kishi | TV | 37 | 32 | -5 | Internet Archive | [buka](https://archive.org/download/360ank01/%5B360%5DArea%20no%20Kishi%20-%2001.ia.mp4) |  |
| 99088 | PLUTO | ONA | 8 | 3 | -5 | Internet Archive | [buka](https://archive.org/download/20251002_Pluto-S01E01-mp4/Pluto-S01E01.mp4) |  |
| 200294 | Choujun! Choujou Senpai | TV | 12 | 7 | -5 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=103&episode=2465&quality=720&audio=sub&lang=id) |  |
| 206273 | Yi Zhan Cangqiong | ONA | 26 | 21 | -5 | Nimegami | [buka](https://mega.nz/embed/LDwVgYyA#E4Y7v8nXFTtyFPjMNBroDaS0I1oKjQBxFkOJnATLIoU) |  |
| 913 | Fighting Beauty Wulong | TV | 25 | 21 | -4 | Internet Archive | [buka](https://archive.org/download/dvdiso-fighting-beauty-wulong/WULONG_012.mp4) |  |
| 6795 | Genius Party Beyond | MOVIE | 5 | 1 | -4 | Internet Archive | [buka](https://archive.org/download/turner_video_392389/392389.mp4) |  |
| 7081 | Danball Senki | TV | 44 | 40 | -4 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=8118&episode=7998388&quality=720&audio=sub&lang=id) |  |
| 9117 | Amagami SS OVA | OVA | 6 | 2 | -4 | Nimegami | [buka](/api/anime/media?url=https%3A%2F%2Fhianime-play.halahgan.com%2Fmedia%2FHi%2FAmagami_SS_OVA%2FEp_0001%2F720p%2FAmagami_SS) |  |
| 10711 | Plastic Nee-san | ONA | 12 | 8 | -4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.aHY0Py8vOSKXaBTLe7caLGnPq5edJuthlA5GHAHJtjq_ZpfkglPRPRqp) |  |
| 164875 | BASTIONS | ONA | 5 | 1 | -4 | Internet Archive | [buka](https://archive.org/download/youtube-Cu_rrAJ53p4/Cu_rrAJ53p4.mp4) |  |
| 203473 | Kyoufu Collector | TV | 12 | 8 | -4 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=1487&episode=17546&quality=720&audio=sub&lang=id) |  |
| 209504 | Suterare Seijo no Isekai Gohantabi: Kakure Skill de Camping Car wo Shoukan Shimashita | TV | 12 | 8 | -4 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=138&episode=2999&quality=720&audio=sub&lang=id) |  |
| 213068 | Juuou Mujin Dandivine | TV | 12 | 8 | -4 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=142&episode=3024&quality=720&audio=sub&lang=id) |  |
| 1597 | Panyo Panyo Di Gi Charat | TV_SHORT | 48 | 45 | -3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.f58EpLCkJ1XWylNo-MX4wLNlwAEQ9H48hRnbdYurbJYwu7QvAUy9thT7) |  |
| 2287 | Kakutou Ryouri Densetsu Bistro Recipe | TV | 26 | 23 | -3 | Internet Archive | [buka](https://archive.org/download/bistro-recipe/Deinterlaced%20Rips/Bistro%20Recipe%20Volume%203%20Water%20Chapter.mp4) |  |
| 4810 | Shinzou Ningen Casshern | TV | 35 | 32 | -3 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=6022&episode=60151&quality=720&audio=sub&lang=id) |  |
| 97645 | Tales of Zestiria the Cross 2 | TV | 13 | 10 | -3 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=3203&episode=34408&quality=720&audio=sub&lang=id) |  |
| 59 | Chobits | TV | 26 | 24 | -2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.syvFotZqqqxf6bgvLAlTfV0cv0n0sf21_GqSYaO2ayLZtzBzNRmG-EqN) |  |
| 1350 | Parasite Dolls | OVA | 3 | 1 | -2 | Internet Archive | [buka](https://archive.org/download/parasite-dolls-s-01-e-03/Parasite%20Dolls%20-%20S01E03.ia.mp4) |  |
| 2422 | Kenritsu Chikyuu Boueigun | OVA | 3 | 1 | -2 | Internet Archive | [buka](https://archive.org/download/kenritsu-chikyuu-boueigun-nadja-applefield/%5BNadja%20Applefield%20Fansub%5D%20Kenritsu%20C) |  |
| 3086 | Strait Jacket | OVA | 3 | 1 | -2 | Internet Archive | [buka](https://archive.org/download/StraitJacket_201805/Strait%20Jacket.mp4) |  |
| 4085 | Yonimo Osoroshii Grimm Douwa | OVA | 3 | 1 | -2 | Internet Archive | [buka](https://archive.org/download/20260328_20260328_1937/Yonimo%20Osoroshii%20Grimm%20Douwa%20%5BCC%E2%A7%B8%20ENG%20SUBS%5D%) |  |
| 12447 | Ben-To Picture Drama | SPECIAL | 6 | 4 | -2 | Internet Archive | [buka](https://archive.org/download/ben-to-picture-drama/Ben-To%20Picture%20Drama%206.mp4) |  |
| 15407 | Magical Suite Prism Nana | OVA | 4 | 2 | -2 | Internet Archive | [buka](https://archive.org/download/prism-nana-ova-1/Prism%20Nana%20OVA%201.mp4) |  |
| 17637 | Miyakawa-ke no Kuufuku | ONA | 10 | 8 | -2 | Internet Archive | [buka](https://archive.org/download/scriptum-miyakawa-ke-no-kuufuku-1080p/%5BScriptum%5D%20Miyakawa-ke%20no%20Kuufuku%20(1080p)) |  |
| 20610 | Momo Kyun Sword | TV | 12 | 10 | -2 | Internet Archive | [buka](https://archive.org/download/momo-kyun-sword_/Momo%20Kyun%20Sword/1437_1_W2BZ.mp4) |  |
| 21379 | Fate/kaleid liner Prisma☆Illya 3rei!! | TV | 12 | 10 | -2 | Nimegami | [buka](https://letsupload.co/3zi5e/Otakudesu_KaleidS3--01_720p.mp4) |  |
| 87494 | Hitorijime My Hero | TV | 12 | 10 | -2 | Internet Archive | [buka](https://archive.org/download/team-hoshitsuki-hitorijime-my-hero-01-vostfr-hd/%5BTeam%20Hoshitsuki%5D%20Hitorijime%20My%2) |  |
| 99055 | Musekinin Galaxy☆Tylor | TV_SHORT | 12 | 10 | -2 | Internet Archive | [buka](https://archive.org/download/00001_20260819/%5BBDMV%5D%20Musekinin%20Galaxy%E2%98%86Tylor%20%5B171117%5D/BDMV/STREAM/000) |  |
| 101231 | Shikioriori | MOVIE | 3 | 1 | -2 | Nimegami | [buka](https://nimegami.id/shikioriori-sub-indo/streaming/movie_2018/720p/544f46cea5603c98bc7e/) |  |
| 115 | Ijigen no Sekai El Hazard | TV | 13 | 12 | -1 | Internet Archive | [buka](https://archive.org/download/B44sIjigenNoSekaiElHazard/%5BB44s%5D%20Ijigen%20no%20Sekai%20El%20Hazard%2001%20%5BDVD%20x2) |  |
| 129 | Gensou Maden Saiyuuki | TV | 50 | 49 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=3172&episode=34156&quality=720&audio=sub&lang=id) |  |
| 535 | Slayers NEXT | TV | 26 | 25 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=4081&episode=42990&quality=720&audio=sub&lang=id) |  |
| 817 | Tactical Roar | TV | 13 | 12 | -1 | Internet Archive | [buka](https://archive.org/download/anime-nsk-tactical-roar-ptbr-dvd-/%5BANSK%5D%20Tactical%20Roar%20%5BDVD%5D/%5BAnimeNSK%5D_T) |  |
| 962 | ARIA The NATURAL | TV | 26 | 25 | -1 | Internet Archive | [buka](https://archive.org/download/aria-the-natural-dub/Aria%20the%20Natural%20Dublado%2001%20%5B720p%5D.mp4) |  |
| 1016 | GUNNM | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/gunnm-episode-1-emerald-weapon-topaz-hdr/GUNNM%20Episode%201%20%D0%BE%D0%B7%D0%B2%D1%83%D1%) |  |
| 1554 | Asatte no Houkou | TV | 12 | 11 | -1 | Internet Archive | [buka](https://archive.org/download/480anoh01/%5B480%5DAsatte%20no%20Houkou%20-%2001.ia.mp4) |  |
| 1594 | Jigoku Shoujo: Futakomori | TV | 26 | 25 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=3994&episode=42271&quality=720&audio=sub&lang=id) |  |
| 1643 | Sailor Victory | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/sailor-victory-dub/Sailor%20Victory%20(Dub).mp4) |  |
| 1668 | Bakuten Shoot Beyblade G Revolution | TV | 52 | 51 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.KO00IOmOdAy--erwrjXrX3dvVr0ZMbRriciXtkUUzfxjoqZqR-jUcGTw) |  |
| 1985 | UFO Robo Grendizer | TV | 74 | 73 | -1 | Internet Archive | [buka](https://archive.org/download/ufo-robot-grendizer-s-01-e-68-the-great-pain.-1080_20260125/UFO%20Robot%20Grendizer%20S01E0) |  |
| 2078 | Landlock | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/landlock-1995-480p-dual-audio/Landlock%20(1995%20-%20480p%20DUAL%20Audio).mp4) |  |
| 2095 | Salamander | OVA | 3 | 2 | -1 | Internet Archive | [buka](https://archive.org/download/isdar003_1/isdar003_1.mp4) |  |
| 2102 | Tattoon Master | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/tattoon-master-02-end-dvdrip-720x-480p-x-265-hevc-ac-3x-2-2.0x-2-dual-audiosxales_202311/Ta) |  |
| 2524 | Jungle DE Ikou! | OVA | 3 | 2 | -1 | Internet Archive | [buka](https://archive.org/download/turner_video_136517/136517.ia.mp4) |  |
| 2785 | OZ | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/OZS1Ep1WeAreDoingWizardOfOZTheOrientation4k/OZ%20S1Ep1%20We%20Are%20Doing%20Wizard%20of%20O) |  |
| 2892 | Hakushon Daimaou | TV | 52 | 51 | -1 | Internet Archive | [buka](https://archive.org/download/HakushonDaimaou/%5BR-Raws%5D%20Hakushon%20Daimaou%20-%2001%20%5BWEB-DL%5D%5B1080p%5D%5BC151) |  |
| 3218 | Saiyuuki | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/ottofansub.-saiyuuki/ottofansub.%20Saiyuuki.mp4) |  |
| 4087 | Michiko to Hatchin | TV | 22 | 21 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=3863&episode=41122&quality=720&audio=sub&lang=id) |  |
| 4720 | WHITE ALBUM | TV | 13 | 12 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=6280&episode=62309&quality=720&audio=sub&lang=id) |  |
| 4725 | Ga-Rei-Zero | TV | 12 | 11 | -1 | Internet Archive | [buka](https://archive.org/download/480grz01/%5B480%5DGa-Rei%20Zero%20-%2001.ia.mp4) |  |
| 4927 | Tomoe ga Yuku! | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/tomoe-ga-yuku-ep.-1/Tomoe%20ga%20Yuku!%20-%20ep.%201.mp4) |  |
| 7152 | Anyamal Tantei Kiruminzoo | TV | 50 | 49 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=570&episode=79526&quality=720&audio=sub&lang=id) |  |
| 7626 | Umi no Triton (Movie) | MOVIE | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/getvid2_20220609/getvid2.mp4) |  |
| 8624 | Digimon Xros Wars | TV | 30 | 29 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.b58HhT4PqSEolwWLnulO3NLWAzsKN1xAkJOcxQbJ6RM-3zpb0y4SJqtN) |  |
| 8644 | Sylvanian Families | OVA | 3 | 2 | -1 | Internet Archive | [buka](https://archive.org/download/20230903-090345_202309/Opening%20to%20Sylvaninan%20Families%20%20%20The%20Big%20Advetnure%2) |  |
| 10447 | Aquarion EVOL | TV | 26 | 25 | -1 | Nimegami | [buka](https://hxfile.co/slogmt52ltfl) |  |
| 11547 | Sengoku☆Paradise Kiwami | TV_SHORT | 26 | 25 | -1 | Internet Archive | [buka](https://archive.org/download/sengoku-paradise-kiwami-raw/%5BYES%5D%20Sengoku%20Paradise%20Kiwami%20-%2001%20(AniTV%20128) |  |
| 14355 | Yama no Susume | TV_SHORT | 12 | 11 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=5640&episode=57518&quality=720&audio=sub&lang=id) |  |
| 15125 | Teekyuu | TV_SHORT | 12 | 11 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=6361&episode=62922&quality=720&audio=sub&lang=id) |  |
| 19367 | Galilei Donna | TV | 11 | 10 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.OaUVCLfxcqgen0pKn9kMTLZMngtXTHSLRNNZjgSE-w65fk2W4dQJTVRR) |  |
| 19383 | Yami Shibai | TV_SHORT | 13 | 12 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=7619&episode=72898&quality=720&audio=sub&lang=id) |  |
| 19603 | Fate/stay night: Unlimited Blade Works | TV | 13 | 12 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.VNXYwcgwuSyllr81vEKI0AQ8THQskaPiVQ2yR9PtNBnAjE8qnIF_8EUE) |  |
| 19783 | Nanbo no Monjai! Yankee Gurentai | OVA | 3 | 2 | -1 | Internet Archive | [buka](https://archive.org/download/nanbo-no-monjai-yankee-gurentai-ep-1/Nanbo%20no%20monjai%20yankee%20gurentai%20ep1.mp4) |  |
| 20538 | Minna Atsumare! Falcom Gakuen | TV_SHORT | 13 | 12 | -1 | Internet Archive | [buka](https://archive.org/download/migoto-minna-atsumare-falcom-gakuen-13v-2-1280x-720-hi-10-p-aac-dbc-070-ca/%5BOrphan-Migoto) |  |
| 20645 | Glasslip | TV | 13 | 12 | -1 | Internet Archive | [buka](https://archive.org/download/480glsslp01/%5B480%5DGlasslip%20-%2001.ia.mp4) |  |
| 20818 | Kaitou Joker | TV | 13 | 12 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=7770&episode=1878586&quality=720&audio=sub&lang=id) |  |
| 21260 | Uta no☆Prince-sama♪ Maji LOVE Legend Star | TV | 13 | 12 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=2556&episode=26058&quality=720&audio=sub&lang=id) |  |
| 21394 | Magi: Sinbad no Bouken | TV | 13 | 12 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.5A_SmyICeZj-wxBfyba0jU6cQPoEKYKTDAKoTdkazx7dMvmaMGWRVA0w) |  |
| 87480 | BIKINI WARRIORS OVA | OVA | 6 | 5 | -1 | Nimegami | [buka](https://usersdrive.com/d3is85g8l6pv.html) |  |
| 98479 | Gurazeni | TV | 12 | 11 | -1 | Internet Archive | [buka](https://archive.org/download/240grzn01/%5B240%5DGurazeni%20-%2001.ia.mp4) |  |
| 98515 | Hatena☆Illusion | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.lLhSjEYQzVue_xkStLYkx4rwPEh9sD2oFJLlfcjRBe_soGhMpbr-CmAo) |  |
| 98642 | Super Lovers OVA | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/20251005_Super-Lovers-OVA-mp4/Super-Lovers-OVA.mp4) |  |
| 98772 | Sagaken wo Meguru Animation (2017) | MOVIE | 2 | 1 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.aKSH0NmYVaHLQKzLc_rxrLqCXVTJ1JbZrA33k6u81uSDlGpjXDGZPglw) |  |
| 100256 | Mahoyome | ONA | 25 | 24 | -1 | Internet Archive | [buka](https://archive.org/download/M4h0Y0m3/MahoYome%2005.mp4) |  |
| 101228 | Zoids Wild | TV | 50 | 49 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=7784&episode=1461667&quality=720&audio=sub&lang=id) |  |
| 107226 | Dumbbell Nan Kilo Moteru? | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.dd9D4fJX4ce0MRVn3fpAQm2HO0vBLhFTFS3_SV6h4eyDyw11-t8AB5EZ) |  |
| 120265 | TWO ON THE ROAD: Itsumo Futari de | OVA | 2 | 1 | -1 | Internet Archive | [buka](https://archive.org/download/totr_ifd/totr_ifd.mp4) |  |
| 125367 | Kaguya-sama wa Kokurasetai: Ultra Romantic | TV | 13 | 12 | -1 | Samehadaku | [buka](https://www.blogger.com/video.g?token=AD6v5dyh5sHkMARtiWA0rjoyu0e8Tiea5VzwzxI02rPpHXajpqM0Z0Fo3M8h9ulpHJUl2ocGNEGXxn9PYs) |  |
| 146065 | Mushoku Tensei II: Isekai Ittara Honki Dasu | TV | 13 | 12 | -1 | Samehadaku | [buka](https://www.blogger.com/video.g?token=ttps://www.blogger.com/video.g?token=AD6v5dzBmGJJde7cnD13HWdThgb0_D4gK9gDmOSyuM7BW) |  |
| 152677 | Tantei wa Mou, Shindeiru. Season 2 | TV | 13 | 12 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.cNIvImKUEfaYy_pB9vPFDtcsveapc8v6He2dNqpl-2reXIv3pWG3uQ1v) |  |
| 160803 | Mahou Shoujo Ikusei Keikaku: restart | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.ncUXXV1Mi0njz48sMbBpuJ9RxBCtmVpCwcwEBdlEyKTrTnHoogF2nqQQ) |  |
| 178421 | Maarui Kanojo to Zannen na Kareshi | TV_SHORT | 6 | 5 | -1 | Nimegami | [buka](https://hianime-play.halahgan.com/?anime=7863&episode=2204124&quality=720&audio=sub&lang=id) |  |
| 179876 | DARK MACHINE: The Animation | TV | 11 | 10 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.revJlQN5DoJ-pFBGl8wGvyhtBJu5Mf1k_GniPYNdLVDBA1K65dCU6E54) |  |
| 186541 | Mezametara Saikyou Soubi to Uchuusen-mochi datta node, Ikkodate Mezashite Youhei to shite Jiyuu ni Ikitai | TV | 13 | 12 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.2--e2iG3Am3eIPUmW35MBYOw4yyJqs33h5l3nkFTwflKAyhYHQx43Eu-) |  |
| 186742 | Toaru Anbu no ITEM | TV | 11 | 10 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.zdoBhPfLA-7HQXwcRwbEuNfuY4RpOPfHS5owkYujPgatl_MNR_O0ovq6) |  |
| 189123 | Ao no Hako Season 2 | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.VyvxIJER23v-Mi1N1sKKFmZYY5E2B-KbV2k6vfRe52vZoTpVUNvRyS9x) |  |
| 191656 | Seitokai ni mo Ana wa Aru! | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.VVS9NcxoScsw8bADhyFou8bssumDapv1VLrCbnnqpL3I4FcaQzPbeT5Z) |  |
| 195604 | Black Clover 2nd Season | TV | 13 | 12 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.EWPbOerNOeQqfAZ5q1ksF-oSNhHkkSb6fFUa1Rh32VhayGtlSJJfcUDS) |  |
| 199007 | #Zombie Sagashitemasu | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.09t5FwTFCAO6EXBjoR5lZ3_2Or8hCoUSrJVPDhxbp2xw7guAOkAAkei5) |  |
| 204011 | PSYЯEN | TV | 10 | 9 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.GANy14TuNAO08VGU6LPQFzDX7Pu8LMS4KbBVJzZyp1jmPxcvYLrTNo-3) |  |
| 205909 | Hotaru no Yomeiri | TV | 12 | 11 | -1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.4t8H98ccnpCRm8zKb0nfWQhWSW5NHvuXz6hVi_4f9iK_DCvTPl62axSU) |  |
| 213657 | Yozakura-san Chi no Daisakusen 2nd Season Part 2 | TV | 12 | 11 | -1 | Samehadaku | [buka](https://www.blogger.com/video.g?token=AD6v5dzmVNnBeWqt3RntUERHaXYgrmcQiCZ5VUF8QZ8a2JjGXfxlh6SxD6J5ITT9Zje0fXZ7wqsVm7MfBq) |  |

## Sumber lebih panjang dari katalog (218)

| Anime ID | Judul | Format | Katalog | Sumber | Selisih | Sumber dipakai | Cek manual | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 9539 | Cardfight!! Vanguard | TV | 65 | 91 | +26 | Internet Archive | [buka](https://archive.org/download/cardfight-vanguard-sub/Cardfight!!%20Vanguard%2001.mp4) |  |
| 3809 | Shirayuki Hime no Densetsu | TV | 52 | 70 | +18 | Internet Archive | [buka](https://archive.org/download/shirayuki-hime-no-densetsu-36_202412/Shirayuki%20Hime%20no%20Densetsu%2036.ia.mp4) |  |
| 967 | Hokuto no Ken | TV | 109 | 125 | +16 | Internet Archive | [buka](https://archive.org/download/hnk-001/Hnk_001.mp4) |  |
| 998 | BLUE SEED | TV | 26 | 39 | +13 | Internet Archive | [buka](https://archive.org/download/turner_video_140319/140319.mp4) |  |
| 1470 | City Hunter | TV | 51 | 63 | +12 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.usrVpFmvgi3_w_3iTgHCodD4N7nVFuKwj9aYZEJaM3wCpbMfum7CD7t5) |  |
| 21288 | Monster Strike | ONA | 51 | 63 | +12 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.6n6uyyUlBLzMFL4v7eXuBsxfX6uBfS1eyGBOdOyI2hGykTyTBAH19GMj) |  |
| 4981 | Casshern Sins | TV | 24 | 35 | +11 | Internet Archive | [buka](https://archive.org/download/turner_video_134407/134407.ia.mp4) |  |
| 8425 | GOSICK | TV | 24 | 35 | +11 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.CLIVrpoae77U4XvDjGw6aBGUUJQi_da-xHebdxjSdj71pZarc_jpp1n-) |  |
| 105333 | Dr. STONE | TV | 24 | 35 | +11 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.YuHEDCnCmiYTP4fufCponRK1hEWId3ThsPLcVKwwmSMgPflR4hKn72Oq) |  |
| 20726 | Ai Tenchi Muyou! | TV_SHORT | 50 | 60 | +10 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.-0ijdkUKv9xyfHsMQDThASbYGVrfAKtx3u67wBXXhPKB_P_bxiLH147k) |  |
| 1050 | Bobobo-bo Bo-bobo | TV | 76 | 85 | +9 | Internet Archive | [buka](https://archive.org/download/bobobo-bo-bo-bobo-episode-02-japanese-k-3-sap-track/Bobobo-bo%20Bo-bobo%20Episode%2002%20(J) |  |
| 1672 | Bomberman B-Daman Bakugaiden | TV | 48 | 57 | +9 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.siAdE7sFYF0dPFuy-bmXVO7IDzRw2kaNGHbeH_ryiLAm6OLp5DYHWLRY) |  |
| 1251 | Fushigi no Umi no Nadia | TV | 39 | 46 | +7 | Internet Archive | [buka](https://archive.org/download/fushigi-no-umi-no-nadia-heijin-aenianos/Fushigi%20no%20Umi%20no%20Nadia%20%5B1.%20Temporada) |  |
| 3736 | PaRappa The Rapper | TV | 30 | 37 | +7 | Internet Archive | [buka](https://archive.org/download/parappa-anime-1/ParappaAnime1.mp4) |  |
| 248 | Ichigo 100% | TV | 12 | 18 | +6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.GCNlb2Kq1xIBCDcsS6g2sZkO_dk2a5lEA7ysqhIIGKwMuKJCzrNuxjm2) |  |
| 440 | Shoujo Kakumei Utena | TV | 39 | 45 | +6 | Nimegami | [buka](https://archive.org/download/shoujo-kakumei-utena-1997-ep-01/Shoujo%20Kakumei%20Utena%201997%20-%20EP01.mp4) |  |
| 2403 | Kodomo no Jikan | TV | 12 | 18 | +6 | Internet Archive | [buka](https://archive.org/download/kodomo-no-jikan-sub/Kodomo%20no%20Jikan%2006.mp4) |  |
| 6707 | Kuroshitsuji II | TV | 12 | 18 | +6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.ypyy4GY3pqyaKKRVZsCNhPtQhjRzRxum5LCO5QXYzkJcpb2okOgMIMSE) |  |
| 8086 | Densetsu no Yuusha no Densetsu | TV | 24 | 30 | +6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.A1AxTdBLuzqiC0qUyy10_f1VFdmsPVvQs6H05lReFAJu1MLFBC4w2Ita) |  |
| 8277 | Hyakka Ryouran: Samurai Girls | TV | 12 | 18 | +6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.1JwQeR5DEyhH_BhJ2gOSgi6BuY9cQVrXD8A3cUjLlXjaE1RkBfooHH4q) |  |
| 11227 | Rinne no Lagrange | TV | 12 | 18 | +6 | Internet Archive | [buka](https://archive.org/download/rinne-no-lagrange-sub/Rinne%20no%20Lagrange%2007.ia.mp4) |  |
| 13161 | Hagure Yuusha no Estetica | TV | 12 | 18 | +6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.MIRSi9DU4NHbJdTPk87OFwoJ4IhL71qFBz2x3Q2PPxjjqnOH82HJiwg-) |  |
| 14199 | Onii-chan Dakedo Ai Sae Areba Kankeinai yo ne! | TV | 12 | 18 | +6 | Internet Archive | [buka](https://archive.org/download/onii-chan-dakedo-ai-sae-areba-kankeinai-yo-ne/07.mp4) |  |
| 17729 | Grisaia no Kajitsu | TV | 13 | 19 | +6 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.DCgTokKWAK9qBNL9_QRJsr2QPxGiDuHsfNhl--xLvmlVn4JGHXRQRApl) |  |
| 189 | Love Hina | TV | 24 | 29 | +5 | Internet Archive | [buka](https://archive.org/download/love-hina_202610/Love%20Hina/LoveHina-OP1.mp4) |  |
| 276 | Mahoromatic | TV | 12 | 17 | +5 | Internet Archive | [buka](https://archive.org/download/animax-keiken-mahoromatic-01-9-bf-8699-c/%5BAnimax%20%26%20Keiken%5D%20Mahoromatic%20-%20Au) |  |
| 975 | Yokohama Kaidashi Kikou | OVA | 2 | 7 | +5 | Internet Archive | [buka](https://archive.org/download/fansub_Yokohama_Kaidashi_Kikou/%5BAC-NLA%5D_Yokohama_Kaidashi_Kikou_-_Quiet_Country_Cafe_OA) |  |
| 3322 | Wagaya no Oinari-sama. | TV | 24 | 29 | +5 | Nimegami | [buka](https://hxfile.co/qjbd0tvyz6gi) |  |
| 4224 | Toradora! | TV | 25 | 30 | +5 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.x7e28GUR2yeGhBZ2lAUeSUEVX2IQP47FZcop9o5hZIbGW34hvDqfskqO) |  |
| 4901 | BLACK LAGOON: Roberta's Blood Trail | OVA | 5 | 10 | +5 | Internet Archive | [buka](https://ani.pm/embed/ani/4901/1/sub) |  |
| 5081 | Bakemonogatari | TV | 15 | 20 | +5 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.MrtbiTFs1__ytvUvh_VMG1uJ3q_IsS7OCcfgB4GhYY65eA6bEQx4jPYO) |  |
| 9863 | SKET DANCE | TV | 77 | 82 | +5 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.5BDAwpve5Jdws6nalSLq6iiiIjV1GMShCcW2KOcPegIpw1_s9uEiE3G2) |  |
| 11695 | Ultraman Graffiti | OVA | 6 | 11 | +5 | Internet Archive | [buka](https://archive.org/download/ultraman-graffiti-raw/Ultraman%20Graffiti%20-%2001.mp4) |  |
| 21006 | Grisaia no Rakuen | TV | 10 | 15 | +5 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.PrDomLVJZ9Esn0VeujCpLm4cVQj1TLAQMn-Oa5l2lfsMwR2p_SR5UrYq) |  |
| 133 | Green Green | TV | 12 | 16 | +4 | Nimegami | [buka](https://archive.org/download/fansub_Green_Green/%5BAJ%5DGreenGreen%5BC23D1D02%5D.mp4) |  |
| 289 | Comic Party | TV | 13 | 17 | +4 | Nimegami | [buka](https://archive.org/download/comic-party-castellano/%5BKonaSubs%5D%20Comic%20Party%2008%20-%20En%20la%20playa.mp4) |  |
| 299 | .hack//Liminality | OVA | 4 | 8 | +4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.zo3g8HgGb6kKqk1h9FfVmQ6i3kwedUWZJEnv2FTRSTUtusWWkgAz6-VX) |  |
| 1600 | Galaxy Angel Rune | TV | 13 | 17 | +4 | Internet Archive | [buka](https://archive.org/download/07-batalla-el-alcalde-es-un-enemigo-rune./07%20Batalla!%20El%20Alcalde%20es%20un%20Enemigo-) |  |
| 2038 | Mahou no Star Magical Emi | TV | 38 | 42 | +4 | Internet Archive | [buka](https://archive.org/download/mahou-no-star-magical-emi-16/Mahou%20no%20Star%20Magical%20Emi%20Semishigure%20OVA2/Mahou%2) |  |
| 3417 | Yawaraka Sangokushi Tsukisase!! Ryofuko-chan | OVA | 4 | 8 | +4 | Internet Archive | [buka](https://archive.org/download/yawaraka-sangokushi-tsukisase-ryofuko-chan-latino/Yawaraka%20Sangokushi%20Tsukisase!!%20Ryo) |  |
| 10845 | Manyuu Hikenchou Specials | SPECIAL | 4 | 8 | +4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.BpBWu5aM6rrLNCX2gfe8xCKGTCcBagxfyP9skaey2arcg8GCmbmeWHO2) |  |
| 15689 | Nekomonogatari (Kuro) | TV | 4 | 8 | +4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.4Eixdjg9Zj_BU7vbGwPZBZXkdouYXo1xPl8rBGeTYoP4ZWL5IsuVGyJK) |  |
| 16890 | Makai Ouji: devils and realist | TV | 12 | 16 | +4 | Internet Archive | [buka](https://archive.org/download/devils-and-realist/devils%20and%20realist-ep01.ia.mp4) |  |
| 20520 | LOVE STAGE!! | TV | 10 | 14 | +4 | Internet Archive | [buka](https://archive.org/download/love-stage-ep.-1-some-shows-i-dropped-anime-hype-train/Love%20Stage!!%20ep.%201%20%2B%20Som) |  |
| 20746 | Isuca | TV | 10 | 14 | +4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.-w2fkmuPcyo42klM9zXi2hno_FtZi4ubJDIfysP_Iip7SZ7GPcDTNmzQ) |  |
| 99629 | Satsuriku no Tenshi | TV | 12 | 16 | +4 | Otakudesu | [buka](https://archive.org/download/AnimeKageSatsurikuNoTenshi51080p/%5BAnimeKage%5D%20Satsuriku%20no%20Tenshi%20-%201%20%5B108) |  |
| 99807 | 22/7 | TV | 12 | 16 | +4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.U1clqoRnSDivfCegrK2WbWCUQgzVbh5Uu3scLoJNS2lF2AazIRXZ9n52) |  |
| 177159 | Momentary Lily | TV | 13 | 17 | +4 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.9v-ruEmzdDc1TDNgDUKSxVw8KCRCYemPoxPbqytPUAFBojagWWBk2Onu) |  |
| 103 | Akazukin Chacha | TV | 74 | 77 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.MwxPkfJeYmz9hKEzjm6zjMty1LsvXNlvdtRe2F-cCoFGLwy4JaSlz2Zj) |  |
| 489 | Kamichu! | TV | 12 | 15 | +3 | Internet Archive | [buka](https://archive.org/download/anime-nsk-kamichu-16-final-blu-ray-1920x-1080-hevc-10-bit-e-8-badf-2-b/%5B%23AnimeNSK%5D_Ka) |  |
| 603 | Futari wa Precure | TV | 49 | 52 | +3 | Internet Archive | [buka](https://archive.org/download/futari-wa-precure-latino-/Futari%20wa%20Precure%20Latino%2002.ia.mp4) |  |
| 858 | Gunparade Orchestra | TV | 24 | 27 | +3 | Internet Archive | [buka](https://archive.org/download/gunparade-orchestra/%5BDVD%5D%E3%82%AC%E3%83%B3%E3%83%91%E3%83%AC%E3%83%BC%E3%83%89%C2%B7%E) |  |
| 1040 | Mizuiro Jidai | TV | 47 | 50 | +3 | Internet Archive | [buka](https://archive.org/download/mizuiro.-jidai.-1996.-e-28.960p.-dvdrip.x-265.-ac-3-cool-fans-sub/Mizuiro.Jidai.1996.E01.96) |  |
| 2012 | Jigoku Sensei Nube | TV | 49 | 52 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.U4KpWV9Nn4TJCtD2AonrJull7EVqE0JuUfRcoL6EhfBh1X74f9OH5_TT) |  |
| 2508 | Genshiken 2 | TV | 12 | 15 | +3 | Nimegami | [buka](https://mega4upload.com/far9epeujaa5) |  |
| 2543 | Robin Hood no Daibouken | TV | 52 | 55 | +3 | Internet Archive | [buka](https://archive.org/download/robin-hood-ep-03-en_202412/Robin%20Hood%20ep%2001%20EN.ia.mp4) |  |
| 3819 | Sasurai no Taiyou | TV | 26 | 29 | +3 | Internet Archive | [buka](https://archive.org/download/raw-sasurai-no-taiyou/%E3%81%95%E3%81%99%E3%82%89%E3%81%84%E3%81%AE%E5%A4%AA%E9%99%BD%20%E7) |  |
| 8023 | Toaru Kagaku no Railgun: Motto Marutto Railgun | SPECIAL | 2 | 5 | +3 | Internet Archive | [buka](https://archive.org/download/toaru-kagaku-no-railgun-motto-marutto-railgun/a32546bacb4b3b10ca8858116eb2225e%20mp4.mp4) |  |
| 8311 | Tegami Bachi REVERSE | TV | 25 | 28 | +3 | Nimegami | [buka](https://archive.org/download/tegami-bachi-reverse-chap/%5BRaws-4U%5D%20Tegami%20Bachi%20REVERSE%20-%2001%20(TX%201280x72) |  |
| 9332 | .hack//Quantum | OVA | 3 | 6 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.ZTURMOK2-Az1oRdPjPpdZq9dHBuilS10bHAmzNeW7u19Y3HmGxiyPSS2) |  |
| 11499 | Sankarea | TV | 12 | 15 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.zoe8uPr1Fdw4vwHbAH9GC203zjInkmehh5nPPaSjpYYg9J2pSFLWipNh) |  |
| 17082 | Aiura | TV_SHORT | 12 | 15 | +3 | Internet Archive | [buka](https://ani.pm/embed/ani/17082/1/sub) |  |
| 18671 | Chuunibyou demo Koi ga Shitai! Ren | TV | 12 | 15 | +3 | Internet Archive | [buka](https://archive.org/download/ChuunibyouDemoKoiGaShitaiRen/%5BMites%5D%20One%20Punch%20Man%20-%2001%20%5B1080p%5D%5BHEVC%) |  |
| 18689 | Diamond no Ace | TV | 75 | 78 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.o14H3XqEu5uEDDgjuKCR5LHdIJwlqUUztB_Fd-dgjkal1VF1bKvBuNCq) |  |
| 18767 | BlazBlue: Alter Memory | TV | 12 | 15 | +3 | Internet Archive | [buka](https://archive.org/download/blazblue-alter-memory/07-%20The%20Wings%20of%20Judgement.mp4) |  |
| 20485 | Yama no Susume: Second Season | TV_SHORT | 24 | 27 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.43WartRs4UCCWqE3DBdtpzn8Jl5rmLSlc-58QUL7QKLtau9jeaI5JFvO) |  |
| 98861 | Quanzhi Gaoshou | ONA | 12 | 15 | +3 | Nimegami | [buka](https://www.up-4ever.net/kwbx7fj2q8vx) |  |
| 101001 | Asobi Asobase | TV | 12 | 15 | +3 | Otakudesu | [buka](https://archive.org/download/asobi-asobase-episode-01-1080p/Asobi-Asobase-Episode-01-1080p.ia.mp4) |  |
| 102939 | Mayonaka no Occult Koumuin | TV | 12 | 15 | +3 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.rqGz1FsmteVCgfGyjxgymTQ3CTd7cocY1rRRFZSqZN-u6wyuVtwuClZH) |  |
| 170083 | Dragon Ball DAIMA | TV | 20 | 23 | +3 | Samehadaku | [buka](https://s0.wibufile.com/video01/DBD-1-FULLHD-SAMEHADAKU.CARE.mp4) |  |
| 24 | School Rumble | TV | 26 | 28 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.tjPyg94Pa3WPexugNcaDc5ZfyehR-dtNf3i6Ba1UFgj5fBm2embYM-OI) |  |
| 48 | .hack//SIGN | TV | 26 | 28 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.4IcQNqtZA0U0mbRABUPkmo7vKuEDyqF2RS5zxBfZ-VRd0FFvnwWPuwHo) |  |
| 50 | Aa! Megami-sama! (TV) | TV | 24 | 26 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.tFyKTRN7CR7xtF6J0CSoIZMDFr5IB1a6glP7mPcF8tTbQDjYcOAzNehl) |  |
| 174 | Tenjou Tenge | TV | 24 | 26 | +2 | Nimegami | [buka](https://archive.org/download/tenjou-tenge-op-1/Tenjou%20Tenge/TenjouTenge-OP1.mp4) |  |
| 285 | Argento Soma | TV | 25 | 27 | +2 | Internet Archive | [buka](https://archive.org/download/argento1/Argento%20Soma%20-%2001.mp4) |  |
| 357 | Bokusatsu Tenshi Dokuro-chan | OVA | 4 | 6 | +2 | Nimegami | [buka](https://archive.org/download/bokusatsu-tenshi-dokuro-chan/1%C2%BA%20Temporada/Bokusatsu%20tenshi%20T1%20-%20Descargas%20) |  |
| 375 | Bannou Bunka Neko-Musume (1998) | TV | 12 | 14 | +2 | Nimegami | [buka](https://hxfile.co/fazlrvjcrq13) |  |
| 394 | Ai Yori Aoshi: Enishi | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.bGUzB8ODhRfxWNND4Ayhs7TDxY6Yr_hsHI0seQnj-uu5FZBl379j0TIV) |  |
| 1007 | Ranma 1/2 (OVA) | OVA | 6 | 8 | +2 | Internet Archive | [buka](https://archive.org/download/ranhshsma-12-ova/Ranma%20%C2%BD%20Ova/Ranma%2012%20OVA%20Episode%201%20English%20Dubbed%20W) |  |
| 1150 | Legend of Crystania | OVA | 3 | 5 | +2 | Internet Archive | [buka](https://archive.org/download/legend-of-crystania/LEGEND_OF_CRYSTANIA.mp4) |  |
| 1231 | Saber Marionette J to X | TV | 26 | 28 | +2 | Internet Archive | [buka](https://archive.org/download/saber-marionette-j-to-x-locomotiontv-rip/Saber%20Marionette%20J%20To%20X%20-%2006%20-%20%C2) |  |
| 1858 | Gakuen Utopia Manabi Straight! | TV | 12 | 14 | +2 | Internet Archive | [buka](https://archive.org/download/00003_20260404/%5BBDMV%5D%20Gakuen%20Utopia%20Manabi%20Straight!%20%5B190430%5D/BDMV/STREAM) |  |
| 1919 | Urusei Yatsura OVA | OVA | 11 | 13 | +2 | Internet Archive | [buka](https://ani.pm/embed/ani/1919/1/sub) |  |
| 2039 | Mahou no Yousei Persia | TV | 48 | 50 | +2 | Internet Archive | [buka](https://archive.org/download/mahou-no-yousei-persia-dvdrip-576p-x265-10bit-ac3/Mahou%20no%20Yousei%20Persia%20Volume%201) |  |
| 2261 | Malice@doll | OVA | 3 | 5 | +2 | Internet Archive | [buka](https://archive.org/download/youtube-FMnilvFrbaM/FMnilvFrbaM.mp4) |  |
| 2367 | Moetan | TV | 11 | 13 | +2 | Internet Archive | [buka](https://archive.org/download/ag_moetan/%5Banimegrimoire%5D%20Moetan%20-%2001%20%5BBD720p%5D%5BC0C86B39%5D.mp4) |  |
| 2404 | Zombie-Loan | TV | 11 | 13 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.E-zCV1Fi6p7HmIoqHArtlc6m1aB9dWlzjbBZiJ4_dJKr5Kn7rRaldPvD) |  |
| 2730 | 1+2=Paradise | OVA | 2 | 4 | +2 | Internet Archive | [buka](https://archive.org/download/anime-nsk-1-2-paradise-ova-02-final-vhs-480x-360-lq-h-264-aac-009-f-64-ed/%5BAnitsu-%23Anim) |  |
| 2744 | Potemayo | TV | 12 | 14 | +2 | Internet Archive | [buka](https://archive.org/download/potemayobd/Potemayo/Potemayo%20S01E01%20Potemayo%20Invasion!%20Mysterious%20Creature!!.mp4) |  |
| 3060 | Dallos | OVA | 4 | 6 | +2 | Internet Archive | [buka](https://archive.org/download/turner_video_11088/11088.ia.mp4) |  |
| 3503 | Kanokon | TV | 12 | 14 | +2 | Nimegami | [buka](https://ani.pm/embed/ani/3503/1/sub) |  |
| 4003 | Dream Hunter REM | OVA | 3 | 5 | +2 | Internet Archive | [buka](https://archive.org/download/videoplayback_20240703_1224/videoplayback.mp4) |  |
| 4651 | Yume no Crayon Oukoku | TV | 70 | 72 | +2 | Nimegami | [buka](https://archive.org/download/01dvd640x480wmv9/%E5%A4%A2%E3%81%AE%E3%82%AF%E3%83%AC%E3%83%A8%E3%83%B3%E7%8E%8B%E5%9B%BD%2) |  |
| 6093 | Anmitsu-hime | TV | 51 | 53 | +2 | Internet Archive | [buka](https://archive.org/download/dvd-21-640x-480-wmv-9/%5B%E3%82%A2%E3%83%8B%E3%83%A1%20DVD%5D%20%E3%81%82%E3%82%93%E3%81%BF) |  |
| 6201 | Princess Lover! | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.w2dfLMVm-yLXPhae3AUGdUEDLXMCgkrZwKm1m9XKXJwyd9qm5xUkK_W8) |  |
| 6347 | Baka to Test to Shoukanjuu | TV | 13 | 15 | +2 | Otakudesu | [buka](https://archive.org/download/RhythmDarkKnightBakaToTestToShoukanjuuMatsuri02BD1080pFLACE57B38EC/%5BRhythm%20%26%20Dark_K) |  |
| 7724 | Shiki | TV | 22 | 24 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.qYxCuKXTod2sRiVT8oPiVg8KpNOvg72ERM3kFycCuQfp1ykFSCbW_9ju) |  |
| 9884 | Osomatsu-kun | TV | 56 | 58 | +2 | Internet Archive | [buka](https://archive.org/download/osomatsu-kun-01-kingmenu.mp-4/Osomatsu-kun%20-%2001%20%5BKingmenu%5D.ia.mp4) |  |
| 10465 | Manyuu Hikenchou | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.7_UM8gse1wUFS8cG3VRkhTJbxmz1TGWxF8J4UWKtP8OP64tg67DDOjQP) |  |
| 12091 | X Bomber | TV | 25 | 27 | +2 | Internet Archive | [buka](https://archive.org/download/XBomberEpisode1Subbed/X%20bomber%20episode%201%20subbed.mp4) |  |
| 12471 | Eureka Seven AO | TV | 24 | 26 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.W14dUMyV1hCkqpEVsmWMi6DZHDlbnYpdE0_lbv3u97KR-uc_X9Xqgcqh) |  |
| 12809 | Wonder Bebil-kun | TV | 30 | 32 | +2 | Internet Archive | [buka](https://archive.org/download/wonder-bebil-kun/WB.%2030.mp4) |  |
| 14693 | Yurumates 3D PLUS | TV_SHORT | 13 | 15 | +2 | Nimegami | [buka](https://hxfile.co/hkshxex2nla7) |  |
| 15699 | Haiyore! Nyaruko-san W | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.zF79R8Q6Qs_htnVd2BJ_pMStAUJAuB7y04R7v_AS15hzNJhUa0175KSI) |  |
| 16524 | Suisei no Gargantia | TV | 13 | 15 | +2 | Nimegami | [buka](https://hxfile.co/zac5xvsf119o) |  |
| 18277 | Strike the Blood | TV | 24 | 26 | +2 | Otakudesu | [buka](https://archive.org/download/strike-the-blood/%5BUF%2B%5DStrike%20the%20Blood%20%5BBDrip%20720p%5D/%5BUF%2B%5DStrike%20t) |  |
| 20447 | Noragami | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.fKMiT4aGzAHOQiyfDNxfbFK6xo_RcKbOnB9hzqtgkdrx2-a9BJshGhie) |  |
| 20533 | Buddy Complex | TV | 13 | 15 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.TU62DsW3oM1tdrJasmaSosJ5k_WmoPyGagezRkxe8dQNT98UVl4RhLlj) |  |
| 20789 | Nanatsu no Taizai | TV | 24 | 26 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.plVX7cGA1aJPHF_MGGkC0v_ZT1NWeb1S9KRWoi7SsNpDkirPz_3glmaQ) |  |
| 21123 | DRIFTERS | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.CMo8fsntnYHw0F_yEF4szgzElugM_REWU61IIAZKT6DiGRVFD0yk5wHA) |  |
| 21256 | Dimension W | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.NOJU0EBIwyeXsGFozWLw_7FiNHita0moQDvBZluBSzxE9mV0TOd-iNdI) |  |
| 21423 | Kuma Miko | TV | 12 | 14 | +2 | Nimegami | [buka](https://ani.pm/embed/ani/21423/1/sub) |  |
| 21685 | Eromanga Sensei | TV | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.rPU_c6eJLA5Dx0StF4uMklMdluy0tcXIlOpeZv2AfiaX0ifIOqui2nF3) |  |
| 100133 | One Room: Second Season | TV_SHORT | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.H4hB9HgWRNs1C8piwAIK6szF6S8j7ilFkP0cHl03WgCYP76k8HiEOF5W) |  |
| 102604 | Kira Kira Happy ★ Hirake! Cocotama | TV | 55 | 57 | +2 | Internet Archive | [buka](https://archive.org/download/kira-kira-happy-hirake-cocotama-series/047%20-%20Training!%20Combination%20Magic%20%26%20Sh) |  |
| 105074 | Tejina Senpai | TV_SHORT | 12 | 14 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.QpluEWap8cLTMGZUBxskesIX80BMW4sryGpo95cSkA0fybFsoO-eX5pq) |  |
| 111965 | Peter Grill to Kenja no Jikan | TV_SHORT | 12 | 14 | +2 | Internet Archive | [buka](https://archive.org/download/peter-grill-to-kenja-no-jikan-s1/Peter%20Grill%20to%20Kenja%20no%20Jikan%20-%2004.mp4) |  |
| 113415 | Jujutsu Kaisen | TV | 24 | 26 | +2 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.1zLYNoYaZTMUTCq5dOZXpZ04KzzW0V93ORLoZxloDlQw0SwNJ_-YwteV) |  |
| 119683 | EDENS ZERO | TV | 25 | 27 | +2 | Otakudesu | [buka](https://www.mediafire.com/file/yjfkv2onnc6sqj2/EZ-1-FULLHD-SAMEHADAKU.VIP.mp4) |  |
| 136804 | Kono Subarashii Sekai ni Shukufuku wo! 3 | TV | 11 | 13 | +2 | Samehadaku | [buka](https://s0.wibufile.com/video01/KSSnSw3-01-FULLHD-v2-SAMEHADAKU.CARE.mp4) |  |
| 22 | Tennis no Ouji-sama | TV | 178 | 179 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.CoyikEliwxKRwzfGacpch0OoADoltm2nMJbQ-ufkfBFanAyihKu0ynqi) |  |
| 45 | Rurouni Kenshin: Meiji Kenkaku Romantan | TV | 94 | 95 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1._8Vly4O7pkk9bnskw7cMPh0QhohAT8MJrQU7A5VnRR4VbUTenrSv26by) |  |
| 63 | DearS | TV | 12 | 13 | +1 | Nimegami | [buka](https://archive.org/download/DearS/13%20DearS.mp4) |  |
| 195 | Onegai☆Teacher | TV | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/kashikoi-subs-onegai-teacher-09-bd-1080p-sub-espanol-07-b-6-d-5-ba/%5BKashikoi%20Subs%5D%20) |  |
| 202 | Wolf's Rain | TV | 26 | 27 | +1 | Nimegami | [buka](/api/anime/animedoc?url=https%3A%2F%2Ffetch1.nexabloom.top%2Fanime%2Feefc9e10ebdc4a2333b42b2dbb8f27b6%2F665b1ca5a9f17770) |  |
| 215 | Pia Carrot e Youkoso!! 2 DX | OVA | 6 | 7 | +1 | Internet Archive | [buka](https://archive.org/download/pia-carrot-e-youkoso-2-dx-ep-01/Pia%20Carrot%20e%20Youkoso%202%20DX%20EP01.mp4) |  |
| 237 | Koukyoushihen Eureka Seven | TV | 50 | 51 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.fbE-jMdANYwXeswiRnnBgxVxe4IX0UVYBTUkrAHAOEHksjGvKRilVP44) |  |
| 238 | Rekka no Honoo | TV | 42 | 43 | +1 | Nimegami | [buka](https://hxfile.co/3zknx0il92gv) |  |
| 240 | Genshiken | TV | 12 | 13 | +1 | Nimegami | [buka](https://mega4upload.com/vtglgko29rzt) |  |
| 650 | Gunsmith Cats | OVA | 3 | 4 | +1 | Internet Archive | [buka](https://archive.org/download/gunsmith-cats-hd-latino/Gunsmith%20Cats-01.mp4) |  |
| 710 | Rec | TV_SHORT | 9 | 10 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.wVR6oo-G1WAl_1v6LBO1A1cGVmBPB8fRcPw7Ca1ZFgoiFEFXNteN7OBf) |  |
| 776 | Nanaka 6/17 | TV | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/nanaka-617-engdub-episodes/Nanaka%20617%20(Eng%20Dub)/Nanaka%20617%20(Dub)%20Episode%2001.m) |  |
| 1072 | Sweat Punch | OVA | 5 | 6 | +1 | Internet Archive | [buka](https://archive.org/download/eur-deep-imagination-02-a-7fa-8eba/%5BEur%5D%20Deep%20Imagination%20-%2001%20%5B2A40700e%5D) |  |
| 1281 | Gakkou no Kaidan | TV | 19 | 20 | +1 | Nimegami | [buka](https://archive.org/download/stnl-e-markubex-gakkou-no-kaidan-tv-01-dvd-960p-trial-audio-c-4561-fd-8/%5BSTNL%20e%20marku) |  |
| 1617 | Massugu ni Ikou | TV | 4 | 5 | +1 | Internet Archive | [buka](https://archive.org/download/massugu-ni-ikou/Massugu%20ni%20Ikou/%5BC1%5DMassugu_ni_Ikou_(2004)_-_1%5BX264%5D%5BOGG%5D%5) |  |
| 1698 | Nodame Cantabile | TV | 23 | 24 | +1 | Nimegami | [buka](https://hxfile.co/fk68fg1oq818) |  |
| 1820 | Power Dolls | OVA | 2 | 3 | +1 | Internet Archive | [buka](https://archive.org/download/eur-power-do-lls-01v-2-dc-7971-d-0/Po_Wer_Dolls_01%20%5Bby%20mjasx%5D.mp4) |  |
| 1964 | Sakura Taisen: Ecole de Paris | OVA | 3 | 4 | +1 | Internet Archive | [buka](https://archive.org/download/sakura-taisen-ecole-de-paris/54KUR4%2074153N_%203C013%20D3%209%2001%20%5B256482%5D.mp4) |  |
| 2164 | Dennou Coil | TV | 26 | 27 | +1 | Internet Archive | [buka](https://archive.org/download/tmpdennoucoil2652649443/%5BTMP%5D_Dennou_Coil_-_01_%5BCC3A4D90%5D.mp4) |  |
| 2903 | Sakigake!! Otokojuku | TV | 34 | 35 | +1 | Internet Archive | [buka](https://ani.pm/embed/ani/2903/1/sub) |  |
| 2971 | Kyou kara Maou! R | OVA | 5 | 6 | +1 | Miruro | [buka](/api/anime/animedoc?url=https%3A%2F%2Ffetch1.nexabloom.top%2Fanime%2F3c1e4bd67169b8153e0047536c9f541e%2F64bc3f1a7ad341af) |  |
| 3000 | Taiho Shichauzo: Full Throttle | TV | 23 | 24 | +1 | Miruro | [buka](/api/anime/animedoc?url=https%3A%2F%2Ffetch1.nexabloom.top%2Fanime%2F2e7ceec8361275c4e31fee5fe422740b%2Fff0d8cecf640338b) |  |
| 3053 | Ganbare! Kickers | TV | 26 | 27 | +1 | Internet Archive | [buka](https://archive.org/download/ganbare-kickers-jap/Ganbare!%20Kickers%20Bokutachi%20no%20Densetsu%20v2%201987%201080p%20Bl) |  |
| 3549 | Allison to Lillia | TV | 26 | 27 | +1 | Internet Archive | [buka](https://archive.org/download/movie-object_20241223/%5BBDMV%5D%20Allison%20to%20Lillia%20%5B200626%5D/BD_VIDEO/BDMV/STREA) |  |
| 3667 | Strike Witches | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.ogfhun0hvTqFCVlUGfdYohwvpyft68x1v5eMy6GVcTcE-bKrVWPl69TD) |  |
| 4744 | Akane-iro ni Somaru Saka | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.TedCErqh5-9oSsgEVtNPVYliQ50VMUcwyVEYMeKcmYCpusC6HBW_1Anr) |  |
| 5034 | Shikabane Hime: Kuro | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.w9vIeI40hmgVsEjCncrRRPFny20SC2KImgX2olM54OykRTuE5nqGLzYk) |  |
| 5112 | Akikan! | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.gyA0yC2A2D_LCLxKoYjEYwqy6_AX8UAqtFo00O6r9u1a845DxKBkpBQf) |  |
| 5277 | Sekirei: Pure Engagement | TV | 13 | 14 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.78lgp5nSOQOjn8nVOGjGISHcQrQcNitKjcZAvUBpsepgc5bWaunVMj6k) |  |
| 5473 | Tsuri Baka Nisshi | TV | 36 | 37 | +1 | Internet Archive | [buka](https://archive.org/download/tsuri-baka-nisshi/Tsuri%20Baka%20Nisshi%20EP%2001.mp4) |  |
| 5690 | Nodame Cantabile Finale | TV | 11 | 12 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.2I4_hYDc39dyJJMBWX9jpl8l8DOUHd9mTOpkA_e7eApOmbtq0cV4z2Qy) |  |
| 6293 | Koukou Butouden Crows | OVA | 2 | 3 | +1 | Internet Archive | [buka](https://archive.org/download/koukou-butouden-crows-deliquent/Koukou%20Butouden%20Crows-02.mp4) |  |
| 6311 | Sarutobi Ecchan | TV | 26 | 27 | +1 | Internet Archive | [buka](https://archive.org/download/raw-sarutobi-ecchan/%5BRAW%5D%20Sarutobi%20Ecchan/%5B%E3%82%A2%E3%83%8B%E3%83%A1%20DVD%5D%2) |  |
| 6973 | Senkou no Night Raid | TV | 13 | 14 | +1 | Internet Archive | [buka](https://archive.org/download/senkou-no-night-raid-sub/Senkou%20no%20Night%20Raid%2007.mp4) |  |
| 7768 | Tantei Opera Milky Holmes | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.3iirv5o08q5CIuDLt340loCyAoy6AkOdodf90ETVu5UaQrCJs5RfESrC) |  |
| 8215 | Genji Tsuushin Agedama | TV | 51 | 52 | +1 | Internet Archive | [buka](https://archive.org/download/agedamaraw_202212/Genji%20Tsuushin%20Agedama/%E3%82%B2%E3%83%B3%E3%82%B8%E9%80%9A%E4%BF%A1%) |  |
| 8630 | Hidan no Aria | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.7xm0-FhEUfdMbc7z2d8kdwNswx2p51DBoWSAnIgQCllxvJxf6OMBjdxY) |  |
| 8841 | Kore wa Zombie desu ka? | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.SFru-bL9iRoF2ht2830pgZABkqf-RChjFk5avnH1q0cZ4bBN0jd5UoUZ) |  |
| 9379 | Denpa Onna to Seishun Otoko | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.kgGzLg40CqF-n5qOfuwqvrwv_sAIC8EZy5Lg4qW4MuXZ3BKf_kjVxPOa) |  |
| 9587 | Onii-chan no Koto nanka Zenzen Suki Janain Dakara ne!! | TV | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/i-dont-like-my-big-brother-at-all/getvid%20(13).mp4) |  |
| 9750 | Itsuka Tenma no Kuro Usagi | TV | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/itsuka-tenma-no-kuro-usagi-wub/Itsuka%20Tenma%20no%20Kuro-Usagi%2012.mp4) |  |
| 10165 | Nichijou | TV | 26 | 27 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.FsBrJDr41mAnpzTTiGRzcL6vIJP8S7UPyhCSsIn2aRbUdljl3CCOtlKr) |  |
| 10278 | THE IDOLM@STER | TV | 25 | 26 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.hNJC_kjSpBZGG3XkK0ZFfCVDnxIiiVcLYSfoCYdBcTiG6z-Jen7-NHKC) |  |
| 10578 | C³ | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.WT_41UqsZnJ10VBM_l-U-UQa9VTD1uYyXb5Kv56A-uNkb1bOeQOSxvEa) |  |
| 10588 | Persona 4 the Animation | TV | 25 | 26 | +1 | Internet Archive | [buka](https://ani.pm/embed/ani/10588/1/sub) |  |
| 10620 | Mirai Nikki | TV | 26 | 27 | +1 | Nimegami | [buka](https://archive.org/download/anime-time-mirai-nikki-01/%5BAnime%20Time%5D%20Mirai%20Nikki%20-%2001.mp4) |  |
| 11021 | Muv-Luv Alternative: Total Eclipse | TV | 24 | 25 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.43fc-a2q-DMVuAveDu37qI_Pn8KLOjRGlsHGY3wytCQYCiQVQqATgwZD) |  |
| 11285 | Black★Rock Shooter (TV) | TV | 8 | 9 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.bnYBVTN8a64kzR1KrbxBc2XLzDH3em-jVetgH1rnTXLme-3vGN6XCsB6) |  |
| 11597 | Nisemonogatari | TV | 11 | 12 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.n6rdUmpB2S2c6Smi4jfRXEoVruU5FrprfDDoXgns0HkiPigtuKEiiTnM) |  |
| 12549 | Dakara Boku wa, H ga Dekinai. | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.hK7tLEg1kV8pl0bBO1EskikIApcaoDtB8oXCy4wjKmjix-rrEZdIK2pO) |  |
| 14237 | Busou Shinki | TV | 12 | 13 | +1 | Nimegami | [buka](https://archive.org/download/busou-shinki-sub/Busou%20Shinki%2013.mp4) |  |
| 14397 | Chihayafuru 2 | TV | 25 | 26 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.sPsuBAl-OsK5YGrD-9hwCyTpb7ajNgyLnrwkh8WqJ-iyp5Si-HPwVpjN) |  |
| 14741 | Chuunibyou demo Koi ga Shitai! | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.PZm405EhSUxlvi2NqPZbokqPd-acRL2SeAc3yoYGYSOGTichSLv4QvHU) |  |
| 15225 | Hentai Ouji to Warawanai Neko. | TV | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/ag_hentai-ouji/%5Banimegrimoire%5D%20Hentai%20Ouji%20to%20Warawanai%20Neko%20-%2001%20%5BBD) |  |
| 17513 | DIABOLIK LOVERS | TV | 12 | 13 | +1 | Nimegami | [buka](https://letsupload.co/2dv6f/Otakudesu_Dblk.Lovers--01_720p.mp4) |  |
| 17549 | Non Non Biyori | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.tHGmYaq22mBfaXEs_QZdEmM-5fYHYv9eTcLKmucGN2sEnpXqtEeIQn8v) |  |
| 17969 | Tanken Driland: 1000-nen no Mahou | TV | 51 | 52 | +1 | Internet Archive | [buka](https://archive.org/download/kingtqi-raws-tanken-driland-1000-nen-no-mahou-ch-27-tvo-1280x-720-x-264-aac/%5Bkingtqi-Raws) |  |
| 18153 | Kyoukai no Kanata | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.y5Yy0L8MdSUxIPMget_DoUh4ATIWDNNv7BYf9qI0WxBOcNKTI1Jp4Q5z) |  |
| 18229 | Gatchaman Crowds | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1._x-vooMryOATkLmRgcAHLVEcn5ASVlJGy6PxSTGgQ_bHxd-jsrZpjNgc) |  |
| 19163 | Date A Live II | TV | 10 | 11 | +1 | Internet Archive | [buka](https://archive.org/download/animekayo-date-a-live-ii-720p-bd-dual-audio-ep-10-darklord/Date%20A%20Live%20II/%5BAnimekay) |  |
| 19429 | Akuma no Riddle | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.nAkbSy9kCZ8f-J488Vu_tKEsbsRZ_lmNUcMxVtZbiZAwSa8k1TW0xxex) |  |
| 20353 | Gakkou no Yuurei | OVA | 6 | 7 | +1 | Internet Archive | [buka](https://archive.org/download/kpmp-gakkou-no-yuurei-4-dvd-x-265-10bit-ac-3e-48d-5e-3f_202603/%5BKPMP%5D%20Gakkou%20no%20Y) |  |
| 20483 | Mikakunin de Shinkoukei | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.E0N-_oNR6ndRK-T7E0pmHBaQx60tv2_q1ErqiXCEvUl_k-lLdUeM3TJc) |  |
| 20566 | Nagato Yuki-chan no Shoushitsu | TV | 16 | 17 | +1 | Internet Archive | [buka](https://archive.org/download/AUNagatoYukiChanNoShoushitsuBD720pAAC/%5BAU%5D%20Nagato%20Yuki-chan%20no%20Shoushitsu%2001%) |  |
| 20912 | Hibike! Euphonium | TV | 13 | 14 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.E1u79h6tTQFgiexwXiULIu5AdcZaD9BsbWb1PfEsJxtn-VWFAwWyuGZ9) |  |
| 20920 | Dungeon ni Deai wo Motomeru no wa Machigatteiru Darou ka | TV | 13 | 14 | +1 | Internet Archive | [buka](https://archive.org/download/danmachiindo480p/DANMACHI_2015_S1_480P_ID_OVA.mp4) |  |
| 20931 | Death Parade | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.Fm6CMFudYOS4lBxE8rZzenskov2YsQT6u-1VPrKgLh-tTGuG_vLNOhpI) |  |
| 20949 | Urawa no Usagi-chan | TV_SHORT | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.PqssWdmc256c911XT-Kw647yf3epmYi0iIJ1zy63RLVadzcW0e8Sab28) |  |
| 20984 | Okusama ga Seitokaichou! | TV_SHORT | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.h2_o8KHYr9vGwRHGyTk4VSgP6N56gBlvn0RnCmGBo55KRm-ybM7veh-3) |  |
| 21058 | Akagami no Shirayuki-hime | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.4HxlXczj5iYqGPQaUnSYlQ97afFkYQCiPfdXd9eNL03wztCKoBOqmeQ4) |  |
| 21262 | Owarimonogatari | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.ZjM2WbLPF6WHKXBZz7p8c1eINAcZBr2O1347aIm4xCENSbNWV-Z48jll) |  |
| 21277 | GARO: Guren no Tsuki | TV | 23 | 24 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.xQM0rrxLdMST3-BuZCVeO5Vw9rsw5Cnp0s5VviK5tjyzgIGMjVy6RxNW) |  |
| 21679 | Bungou Stray Dogs 2nd Season | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.sCWet6pSCg2iJZe9FEoPqq6UcFVWt2jWY1rwDFeLCUDs4nLN_1KGKj_e) |  |
| 21731 | Hand Shakers | TV | 12 | 13 | +1 | Nimegami | [buka](https://archive.org/download/hand-shakers-sub/Hand%20Shakers%2010.mp4) |  |
| 87435 | BanG Dream! | TV | 13 | 14 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.28t4fy6RdC2gLhipVwwq_iGl62zLaVKSVfZLr_Nd7Oi1S2H6izoIBf6d) |  |
| 97592 | Demi-chan wa Kataritai | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.5UVCQQ5VDY-3whPQ_qcWQvxFunmJKQSLTcrLtwKmVXUrnBoOmPwcsaRc) |  |
| 97625 | Tsugumomo | TV | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/turner_video_11004/11004.ia.mp4) |  |
| 97634 | Pocket Monsters Sun & Moon | TV | 146 | 147 | +1 | Internet Archive | [buka](https://ani.pm/embed/ani/97634/1/sub) |  |
| 97643 | Berserk 2 | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.WDZsg_L9Up9JBn2Wn01jAqBTZ2QgseuGy6rh_jViRtM3ZV-4axRaNFMU) |  |
| 97863 | Hajimete no Gal | TV | 10 | 11 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.oeDlsSzp3ViAU9rJcdaXPcvl_T8JrvWwQoXA2czM1U2IKMBkJq0sjDA8) |  |
| 98320 | Koi to Uso | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.IaYRESJbr-z6hP1K8IS6uB_slSuM_ELEadsMaaZXcm1VSI1rPdx6J0ug) |  |
| 98436 | Mahoutsukai no Yome | TV | 24 | 25 | +1 | Otakudesu | [buka](https://archive.org/download/mundo-shoujo-mahoutsukai-no-yome/Mahoutsukai%20no%20Yome%20%5BMundo%20do%20Shoujo%5D/Mahout) |  |
| 98658 | Shoujo☆Kageki Revue Starlight | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.Wt7LBRU_gcQuS1Ov_3_dkyq6z3rxHcSFsQ7EtNH9H7AWsYpdWAn9_EEE) |  |
| 99748 | Hakumei to Mikochi | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.YgIAKagJnNf2SFWrIvges6aCBxI3lR5HGReg6QluUy4kRgNGPvQKecKb) |  |
| 100339 | MILPOM★ | ONA | 6 | 7 | +1 | Internet Archive | [buka](https://archive.org/download/milpom/MILPOM%E2%98%85%20episode1%20%E3%83%8F%E3%82%9A%E3%83%B3%E3%83%95%E3%82%9A%E3%82%AD%) |  |
| 101280 | Tensei Shitara Slime Datta Ken | TV | 24 | 25 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.0pvNOLnPUB8dSHK9rmznziedXc-vrbSPqAvggWYnUemhorNJKTaHWCey) |  |
| 101547 | Isekai Cheat Magician | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.dxU7Pwmcfes7KVSfjCW_oSwGLWfOA-gmHhtR5yceW9Hk-I415bKaj-EO) |  |
| 102680 | Watashi ni Tenshi ga Maiorita! | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.EVHJULT5taEnHFikwIzGDzPfpM70fAWDYOwIQyYtbFXmdCZS1gUuEnlt) |  |
| 104679 | Rifle Is Beautiful | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.G61UhY3BO1shn3U_utGHY8IceLP_UuHg7DB7m4KGhx709y_oTuhfzPt1) |  |
| 110789 | Null Peta | ONA | 12 | 13 | +1 | Nimegami | [buka](https://mega4upload.com/xod02q3745bv) |  |
| 116589 | 86: Eighty Six | TV | 11 | 12 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.Gozpa5S-JEcO0SzLEqeqsRJg5RC9ULjVCVbYDe4FKJAKjWftpKRi7bRb) |  |
| 122137 | Dogeza de Tanondemita | TV_SHORT | 12 | 13 | +1 | Nimegami | [buka](https://archive.org/download/dogeza-de-tanondemita/Dogeza%203.mp4) |  |
| 126403 | Shiguang Dailiren | ONA | 11 | 12 | +1 | Internet Archive | [buka](https://archive.org/download/shiguang-dailiren/Link%20Click%202/Link%20Click%202%20Ep%201.mp4) |  |
| 137877 | Ganbare, Douki-chan | ONA | 12 | 13 | +1 | Internet Archive | [buka](https://archive.org/download/iriza-raws-ganbare-douki-chan-01-bdrip-1920x-1080-x-264-10bit-flac/%5BIrizaRaws%5D%20Ganbar) |  |
| 145604 | Shinobi no Ittoki | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.TaQXT3Rg1-Gd5cXKy0LEgZHs_df8-B3ko3IQmjqpBYp8TNvZSMry1bvk) |  |
| 155907 | Buddy Daddies | TV | 12 | 13 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F2251.moldocloud.com%2Fv%2Fv1.wGbN0VGU36G2DseD3kmzoz0L51GVMVYQg10Xx3WU0XPCG57uGmOEdUI_) |  |
| 168631 | Pyramid Game | ONA | 9 | 10 | +1 | Internet Archive | [buka](https://archive.org/download/pyramid.-game-ep-1/Pyramid.Game%20EP-1.mp4) |  |
| 174703 | Bai Lian Cheng Shen 2 | ONA | 52 | 53 | +1 | Otakudesu | [buka](/api/anime/media?url=https%3A%2F%2F6929.moldocloud.com%2Fv%2Fv1.dyfYDXrqTWwE3bzlXR6hlV1Waa4ZosuPa5X394q5Cd5ikbQ9CZNuphLy) |  |
