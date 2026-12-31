# AI Tools & VidMaker (status rilis)

Dua MiniApp baru Yas-Hub. Keduanya **tanpa biaya**: tidak ada server berbayar,
tidak ada GPU sewaan, tidak ada database berbayar.

## 1. AI Tools (v1.0.0) — online

**Tujuan:** pustaka prompt AI siap pakai + penyusun prompt, dengan API key
milik pengguna sendiri.

| Bagian | Isi |
|---|---|
| **Pustaka Prompt** | 32 prompt siap pakai dalam 7 kategori (Menulis, Belajar, Coding, Bisnis & Marketing, Video & Animasi, Produktivitas, Data & Analisis). Tiap prompt punya **kegunaan**, teks lengkap, pencarian, filter kategori, favorit, dan tombol salin. |
| **Prompt Builder** | Isi Peran AI, Tugas, Konteks, Format keluaran, Nada, Batasan → prompt tersusun otomatis. Tombol **Sempurnakan dengan AI** memanggil penyedia pilihan pengguna. |
| **Setelan API** | Preset OpenAI, Groq, OpenRouter, Google Gemini (OpenAI-compatible), atau custom base URL. API key disimpan di `localStorage` browser dan dikirim langsung ke penyedia — tidak lewat server yas-hub. Tanpa key, pustaka tetap bisa dipakai. |

Kode: `src/mini-apps/ai-tools/` (`index.tsx`, `prompts.ts`, `manifest.json`, `MiniAppWrapper.tsx`).

## 2. VidMaker (v1.0.0) — generasi video

**Tujuan:** membuat video pendek dari naskah/prompt (satu baris = satu adegan),
bukan mengedit video.

Cara kerja:
1. Tiap adegan dibangkitkan menjadi gambar oleh **Pollinations** (gratis, tanpa API key) lewat proxy `/api/vid-maker/image`.
2. Gambar dirangkai di `<canvas>`: zoom Ken Burns, transisi pudar, takarir.
3. `canvas.captureStream()` + `MediaRecorder` merekam → WebM (atau MP4 bila didukung browser).
4. Hasil bisa diputar dan diunduh langsung dari browser.

Pilihan: rasio 9:16 / 16:9 / 1:1, gaya visual (cinematic, anime, 3d render, realistic, watercolor, cyberpunk), durasi per adegan 1–10 detik, FPS 24/30/60, maksimal 8 adegan.

Acuan repo (sudah diverifikasi): `LingyiChen-AI/AIComicBuilder` (alur cerita → adegan),
`nexu-io/openmotion` (UX studio), `gyoridavid/short-video-maker` (TTS/subtitle untuk tahap berikut).

### Tahap berikutnya (belum dibuat)
- Narasi suara (Web Speech API / Kokoro) dan subtitle.
- Pilihan model gambar & seed.
- Mode "JS to Video" (skrip `draw(frame)`).
- Integrasi BYOK untuk memecah prompt panjang menjadi adegan.

Kode: `src/mini-apps/vid-maker/` + `src/app/api/vid-maker/image/route.ts`.

## Batasan yang dipatuhi
- Tanpa biaya: gambar gratis dari Pollinations; render di browser; API key hanya milik pengguna.
- Tanpa gambar AI statis untuk aset UI; ikon hanya dari `lucide-react`/glyph SVG.
