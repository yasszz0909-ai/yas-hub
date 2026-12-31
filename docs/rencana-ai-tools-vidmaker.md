# Rencana: MiniApp AI Tools & VidMaker

Dua MiniApp baru untuk Yas-Hub, keduanya **tanpa biaya** (tanpa server berbayar,
tanpa API berbayar) dan memakai open source atau fitur bawaan browser.

---

## 1. AI Tools

**Tujuan:** satu tempat untuk kebutuhan AI sehari-hari — pustaka prompt, pembuat
prompt, "skill" siap pakai, dan alat teks — semua tersimpan di browser.

### Fitur (MVP)
| Panel | Isi |
|---|---|
| **Prompt Library** | Koleksi prompt siap pakai per kategori (Menulis, Coding, Belajar, Bisnis, Desain, Anime/Skenario). Cari, filter, favorit, salin, tambah/edit/hapus prompt sendiri. Semua di `localStorage`. |
| **Prompt Builder** | Susun prompt dari blok: peran, tugas, konteks, format keluaran, batasan. Variabel `{{topik}}` bisa diisi lalu disalin atau dijadikan template. |
| **Skill Hub** | Panduan singkat "skill" AI (mis. ringkas → olah → tulis ulang; research → outline → draft). Tiap skill berisi langkah + contoh prompt. |
| **Text Tools (opsional online)** | Ringkas, perbaiki tata bahasa, ubah gaya, terjemah — memakai API gratis dengan **kunci milik pengguna sendiri (BYOK)** yang disimpan di `localStorage`; tanpa kunci tetap bisa memakai Prompt Library. |
| **Penghitung token** | Perkiraan jumlah token (≈ 4 karakter/token) untuk GPT-style models agar prompt tidak kepanjangan. |

### Gratis tanpa biaya — pilihan backend
- **Prompt-only / template** (100% lokal, tanpa jaringan) menjadi inti fitur.
- **Pollinations.ai** (free, tanpa API key) untuk text/image — rollout bertahap, ditandai "gratis".
- **BYOK gratis**: Google AI Studio (Gemini), Groq, OpenRouter free-tier. Kunci disimpan hanya di browser, tidak pernah dikirim ke server Yas-Hub.
- Tidak ada database berbayar.

### Open source yang dipakai
- `lucide-react` (ikon, sudah ada), Tailwind v4 (sudah ada).
- `nanoid` atau `crypto.randomUUID()` untuk id.
- `gpt-tokenizer` (MIT) bila ingin hitung token akurat.
- Tidak butuh library berat lain.

### Struktur
- `src/mini-apps/ai-tools/index.tsx` (komponen utama, tab).
- `src/mini-apps/ai-tools/prompts.ts` (seed prompt per kategori).
- `src/lib/ai-tools/storage.ts` (localStorage: prompts, favorites, history, settings).
- Daftarkan di registry MiniApp + kartu beranda.

---

## 2. VidMaker

**Tujuan:** membuat video pendek (animasi, teks, slide gambar) langsung di
browser — "JS to Video" — tanpa render server dan tanpa biaya.

### Pendekatan inti
1. **Aturan "JS to Video"** — pengguna menulis skrip animasi (atau memilih
   template) pada `<canvas>`; VidMaker mengeksekusi skrip tiap frame.
2. **Render** — `canvas.captureStream()` + `MediaRecorder` (WebM) di semua
   browser; **WebCodecs + mp4-muxer** untuk MP4 di Chromium.
3. **Tanpa server** — semua proses lokal di browser, hasil diunduh langsung.

### Fitur (MVP)
| Bagian | Isi |
|---|---|
| **Editor scene** | Kanvas 16:9 / 9:16 / 1:1. Layar scane: teks, bentuk, gambar, emoji/ikon, latar warna/gradien. |
| **Timeline** | Urutan scene, durasi tiap scene, transisi (fade, slide, zoom, pop, typewriter). |
| **Preset animasi** | Countdown, teks muncul per huruf, slide foto Ken Burns, kode mengetik (code reveal), progress bar. |
| **Template viral** | Kerangka siap pakai (sapaan, tips, hitung mundur, showcase kode) yang bisa diedit. |
| **JS Script mode** | Editor kode kecil `draw(frame)` dengan contoh; untuk pengguna yang mau "js to video". |
| **Preview & ekspor** | Putar pratinjau, ekspor WebM (semua browser) atau MP4 (WebCodecs). Pengaturan fps & resolusi. |

### Open source yang dipakai
- `canvas` + `MediaRecorder` — bawaan browser.
- `mp4-muxer` (MIT) dan/atau `webm-muxer` untuk ekspor cepat.
- `@ffmpeg/ffmpeg` (WASM) — opsional untuk konversi ekstra, "offline", dimuat saat dibutuhkan.
- `animejs` (MIT) atau `gsap` (core gratis) untuk preset animasi.
- Referensi arsitektur: `Remotion` dan `Motion Canvas` (keduanya open source) untuk ide "kode menjadi video", tetapi VidMaker berjalan penuh di browser.

### Struktur
- `src/mini-apps/vid-maker/index.tsx` (editor + tab).
- `src/lib/vid-maker/scenes.ts` (tipe scene, serialize ke localStorage).
- `src/lib/vid-maker/render.ts` (render loop, recorder, ekspor).
- `src/lib/vid-maker/templates.ts` (template siap pakai).
- Daftarkan di registry MiniApp + kartu beranda.

---

## Tahapan pengerjaan (keduanya)
1. **Fase 1 — AI Tools (lokal dulu)**: Prompt Library + Prompt Builder + Skill Hub + token counter. Tanpa jaringan. (1–2 commit)
2. **Fase 2 — AI Tools online (opsional)**: Pollinations / BYOK gratis, dengan penanda "gratis".
3. **Fase 3 — VidMaker MVP**: kanvas + scene teks/gambar + 5 preset animasi + ekspor WebM.
4. **Fase 4 — VidMaker lanjutan**: timeline multi-scene, template, WebCodecs MP4, mode JS Script.

## Batasan yang dipatuhi
- Tanpa biaya: tidak ada DB/server berbayar; semua data pengguna di browser.
- Tanpa gambar AI untuk aset — ikon hanya dari `lucide-react`, tanpa emoji sebagai ikon UI.
- Kunci API (bila dipakai) hanya milik pengguna dan disimpan lokal.
