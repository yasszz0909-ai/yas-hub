# Live2D Mascot Assets — Credits & Licenses

Folder ini berisi aset untuk maskot Live2D Yas-Hub. Semua suara adalah rekaman
manusia asli (bukan AI/TTS). Sumber tiap klip tercatat di `voices/manifest.json`
(`sourceUrl`).

## 1. Live2D Cubism Core

- File: `core/live2dcubismcore.min.js`
- Versi: Cubism SDK for Web 5-r.5 Core (228 KB)
- Lisensi: Live2D Proprietary Software License Agreement
  (https://www.live2d.com/eula/live2d-proprietary-software-license-agreement_en.html)
- Tidak boleh didistribusikan ulang sebagai library berdiri sendiri; dipakai
  sebagai bagian dari aplikasi.

## 2. Model

- `models/haru/` — Sample model Haru PRO (Live2D Inc.). Lisensi: Live2D Free
  Material License (Live2D Original Character). Lihat `models/haru/ReadMe.txt`.
- `models/izumi/` — Sample model Izumi PRO, varian ilustrasi
  (`izumi_illust`). Lisensi: Live2D Free Material License (Live2D Original
  Character). Lihat `models/izumi/ReadMe.txt`.
- `models/nito/` — Sample model Nito (varian `nito` saja, 2-kepala chibi).
  Lisensi: Live2D Free Material License (Live2D Original Character). Syarat
  khusus: tetap berbentuk kepala sebesar badan. Sumber suara: Amitaro.
- `models/shizuku/` — Sample model Shizuku. Lisensi: Live2D Free Material
  License (Live2D Original Character). Syarat khusus: nama & setting tidak
  boleh diubah. Sumber suara: Hinanogimaya.
- `models/koharu/` — Sample model Koharu (SD chibi). Lisensi: Live2D Free
  Material License (Live2D Original Character). Sumber suara: Hinanogimaya.
- Data suara resmi sampel Live2D (`sounds/*.wav`) dan referensi `"Sound"` di
  `*.model3.json` sudah dihapus, sesuai §2.1.3 lisensi Free Material License.
- Info lisensi: https://www.live2d.com/download/sample-data/

## 3. Suara

### Haru — あみたろの声素材工房 (Amitaro)

- Sumber: https://amitaro.net/voice/voice_dl/
- Lisensi: https://amitaro.net/voice/voice_rule/
- **Kredit wajib** di aplikasi: `あみたろの声素材工房（https://amitaro.net/）`
- Boleh dipakai komersial dan di-embed ke aplikasi. Dilarang menjual atau
  mendistribusikan ulang file audio sebagai produk berdiri sendiri.
- Pemakaian secara default adalah suara karakter lain (Haru), yang
  diperbolehkan oleh aturan Amitaro.

### Izumi — 雛乃木まや (Hinanogimaya Maya)

- Sumber: https://hinanogimaya.com/download/
- Lisensi: https://hinanogimaya.com/download/ (bebas komersial & non-komersial)
- Kredit tidak wajib, tetapi dicantumkan di manifest.

## 4. Format suara

- Semua klip dikonversi dari WAV asli (44,1 kHz, 16-bit) menjadi MP3 128 kbps,
  mono, 44,1 kHz dengan LAME.
- Daftar klip, teks Jepang, mood, durasi, dan URL sumber ada di
  `voices/manifest.json`.
- Mood yang dipakai: `greeting`, `thanks`, `happy`, `praise`, `apology`,
  `night`, `work`, `cheer`, `comfort`, `goodbye`, `refuse`, `angry`, `pout`,
  `sad`.
