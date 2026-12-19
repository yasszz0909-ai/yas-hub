# ANIMEHUB PLAYBACK VERIFICATION

Tanggal: 2026-12-19
Status keseluruhan: **NOT TESTED** untuk pemutaran nyata; **BLOCKED** untuk pengujian dari sandbox.

## 1. Sumber yang Diverifikasi

11 playlist resmi Muse Indonesia (`https://www.youtube.com/@MuseIndonesia`, channel ID `UCxxnxya_32jcKj4yN1_kD7A`):

- oEmbed HTTP 200, `author_name: "Muse Indonesia"`, `author_url: "/@MuseIndonesia"`; playlist palsu HTTP 400.
- Judul playlist dan jumlah video asli diambil dari halaman playlist (lihat `ANIMEHUB_PLAYLIST_INVENTORY.md`).
- Playlist juga ditautkan dari deskripsi video resmi Muse Indonesia.

## 2. Status Verifikasi Terpisah (bukan satu boolean)

Untuk setiap entri Playable Catalog (`getVerificationStatusesForEntry`):

| Status | Nilai | Dasar |
|---|---|---|
| CHANNEL_VERIFIED | verified | Channel resmi Muse Indonesia (judul channel, vanity URL, oEmbed) |
| PLAYLIST_VERIFIED | verified | oEmbed HTTP 200 + judul playlist cocok |
| METADATA_VERIFIED | verified | AniList GraphQL mengembalikan data asli untuk ID terpetakan |
| VIDEO_LIST_VERIFIED | verified | Jumlah video playlist asli terbaca di halaman playlist |
| LICENSE_VERIFIED | verified | Playlist berada di channel resmi pemegang lisensi (Muse Indonesia) |
| REGION_VERIFIED | **not_tested** | Pembatasan wilayah teramati dari luar Indonesia, belum diuji di Indonesia |
| EMBEDDING_VERIFIED | **not_tested** | Belum diuji lewat IFrame Player di situs Yas-Hub |
| PLAYBACK_VERIFIED | **not_tested** | Belum ada pemutaran nyata lewat IFrame Player |

**Catatan:** oEmbed HTTP 200 dan YouTube Data API/halaman HTTP 200 bukan bukti lisensi atau playback. `LICENSE_VERIFIED` di sini hanya didasarkan pada fakta playlist berasal dari channel resmi pemegang lisensi (Muse Indonesia), bukan perjanjian lisensi terpisah yang diverifikasi.

## 3. Hasil Uji Playback

| Uji | Hasil |
|---|---|
| Innertube player (`youtubei/v1/player`, WEB, `gl: ID`) dari sandbox | `playabilityStatus.status: UNPLAYABLE`, pesan "Uploader belum membuat video ini tersedia di negara Anda" |
| Halaman playlist dari sandbox | Video tidak tersedia disembunyikan |
| IFrame Player di browser dari jaringan Indonesia | **NOT TESTED** — sandbox berada di luar Indonesia |
| Embedding check (IFrame di origin Yas-Hub) | **NOT TESTED** |
| Player error handling (kode 2/5/100/101/150) | Ada di kode + unit test helper; bukan uji runtime |

Kesimpulan: keberadaan playlist dan metadata sudah diverifikasi dengan request asli, tetapi **pemutaran di Indonesia belum dibuktikan**. Karena itu status laporan tetap PARTIAL dan `PLAYBACK_VERIFIED` tetap `not_tested`.

## 4. Player yang Ada

- `providers/video/youtube-player.ts`: loader lazy `https://www.youtube.com/iframe_api`, sekali muat, timeout 15 detik.
- `components/AnimePlayer.tsx`: YouTube IFrame Player API, playlist dan video tunggal, rasio 16:9, play/pause, volume/mute, fullscreen, next/previous, `playVideoAt`, error message, loading, cleanup `destroy()`, `origin: window.location.origin`, batas auto-next.
- Tidak ada bypass batasan wilayah/usia/embedding, tidak ada unduhan atau hosting ulang video.

## 5. Cara Verifikasi Manual di Indonesia

1. Buka Explore → pilih judul (misalnya playlist `PLPanbgyToztbWhdmVP8yU_0qG27x6iX43`).
2. Klik Tonton. Pastikan video pertama bisa diputar di wilayah Indonesia.
3. Cek next/previous, error state untuk video diblokir, dan cleanup saat halaman ditutup.
4. Jika berhasil, ubah `REGION_VERIFIED`, `EMBEDDING_VERIFIED`, `PLAYBACK_VERIFIED` untuk entri tersebut menjadi `verified` hanya untuk bukti yang benar-benar teramati.

**STATUS: NOT TESTED / BLOCKED dari sandbox.**
