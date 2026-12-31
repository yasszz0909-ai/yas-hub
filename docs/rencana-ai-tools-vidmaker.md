# AI Tools & VidMaker (status rilis)

Dua MiniApp baru Yas-Hub. Keduanya **tanpa biaya**: tidak ada server berbayar,
tidak ada GPU sewaan, tidak ada database berbayar.

## 1. AI Tools (v1.1.0) — online

**Tujuan:** pustaka prompt AI siap pakai dan alur kerja (skill), sepenuhnya
offline di sisi klien — tanpa API key dan tanpa pemanggilan penyedia AI.

| Bagian | Isi |
|---|---|
| **Pustaka Prompt** | 71 prompt siap pakai dalam 7 kategori (Menulis, Belajar, Coding, Bisnis & Marketing, Video & Animasi, Produktivitas, Data & Analisis). Tiap prompt punya **kegunaan**, teks lengkap, pencarian, filter kategori, favorit, dan tombol salin. |
| **Skills Library** | 23 alur kerja bertahap (debug sistematis, riset & verifikasi, pipeline artikel, storyboard, EDA, dsb.) dalam 8 kategori. Tiap skill menampilkan kegunaan, langkah bernomor, dan prompt siap salin. |

Prompt Builder dan pengaturan API key sudah dihapus pada v1.1.0.

Kode: `src/mini-apps/ai-tools/` (`index.tsx`, `prompts.ts`, `skills.ts`, `manifest.json`, `MiniAppWrapper.tsx`).

## 2. VidMaker (v1.3.0) — Kode → Video

**Tujuan:** mengubah kode animasi (HTML/Canvas, gaya artifact Claude) menjadi
video yang bisa diunduh — bukan mengedit video.

Cara kerja:
1. Pengguna menempel kode animasi. Kontrak: `var DURATION = detik;` dan
   `function render(ctx, t, w, h)` (atau artifact HTML lengkap yang punya `<canvas>` sendiri).
2. Kode dijalankan di iframe tersembunyi; `canvas.captureStream()` + `MediaRecorder`
   merekam kanvasnya menjadi WebM (atau MP4 bila didukung browser).
3. Hasil bisa diputar dan diunduh langsung dari browser.

Pilihan: rasio 9:16 / 16:9 / 1:1 dan FPS 24/30/60. Tersedia tombol **Salin prompt
untuk Claude/AI lain** agar kode yang dihasilkan langsung cocok.

Mode Naskah → Video (gambar Pollinations + TTS) dihapus pada v1.3.0 beserta route
`/api/vid-maker/image` dan `/api/vid-maker/tts`.

Kode: `src/mini-apps/vid-maker/` (`index.tsx`, `code-render.ts`, `manifest.json`, `MiniAppWrapper.tsx`).

## Batasan yang dipatuhi
- Tanpa biaya: render 100% di browser; tidak ada API berbayar.
- Tanpa gambar AI statis untuk aset UI; ikon hanya dari `lucide-react`/glyph SVG.
