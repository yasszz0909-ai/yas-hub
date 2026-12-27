# YASHUB_OPEN_SOURCE_CATALOG.md

# Katalog Kandidat Source Code Open Source — Yas-Hub

**Diperbarui:** 2026-12-26
**Referensi kebijakan:** `YASHUB_OPEN_SOURCE_POLICY.md`
**Target biaya:** Rp0

---

## 1. Ringkasan status

| MiniApp | Kandidat / Implementasi | URL | Lisensi | Status |
|---------|-------------------------|-----|---------|--------|
| Kalkulator | react-calculator | https://github.com/fellipeutaka/react-calculator | MIT (terverifikasi) | REJECTED (roadmap) |
| Catatan | ownlyst | https://github.com/narainkarthikv/ownlyst | MIT (terverifikasi) | REJECTED (roadmap) |
| Cuaca | Open-Meteo / MET Norway | https://open-meteo.com / https://api.met.no | CC BY 4.0 (lihat detail) | **DEFERRED** |
| JSON Formatter | Implementasi in-house (terinspirasi m-a-c-m/JsonFormatter) | https://github.com/m-a-c-m/JsonFormatter | MIT (inspirasi) | **INTEGRATED (in-house)** |
| Regex Tester | Implementasi in-house (terinspirasi Dianaekaaa/finch) | https://github.com/Dianaekaaa/finch | MIT (inspirasi) | **INTEGRATED (in-house)** |
| QR Generator | Paket npm `qrcode` (in-house wrapper) | https://github.com/soldair/node-qrcode | MIT (terverifikasi) | **INTEGRATED** |
| File Converter (existing) | in-house (Yas-Hub sendiri) | — | — | **INTEGRATED (in-house)** |
| AnimeHub | otakudesu-fe (referensi UI, adaptasi) | https://github.com/rizkyhaksono/otakudesu-fe | MIT (terverifikasi) | **APPROVED (UI/MIT, adaptasi terbatas)** |

---

## 2. Detail kandidat

### 2.1 Kalkulator — react-calculator (REJECTED — roadmap)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | Kalkulator |
| Nama repositori | react-calculator |
| URL repositori | https://github.com/fellipeutaka/react-calculator |
| Lisensi | MIT (terverifikasi berkas `LICENSE.md`, copyright 2023 Fellipe Utaka) |
| Teknologi | React ^19.1.1, TypeScript ^5.9.2, Vite, Tailwind CSS ^4.1.13, Vitest |
| Kebutuhan layanan eksternal | Tidak ada |
| Biaya operasional | Rp0 |
| **Status** | **REJECTED (roadmap)** |
| **Alasan** | **Dikeluarkan dari roadmap oleh pengguna.** Tidak dimasukkan kembali ke prioritas pengembangan. Keputusan ini bukan karena masalah teknis atau lisensi (MIT terverifikasi, stack sebagian besar cocok), melainkan keputusan produk pengguna. Entri registry dihapus dari `src/mini-apps/registry.ts` pada Tahap 4E.1 (read-only, tidak ada dependensi). Source code tetap dipertahankan (tidak ada file yang dihapus). |

---

### 2.2 Catatan — ownlyst (REJECTED — roadmap)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | Catatan |
| Nama repositori | ownlyst |
| URL repositori | https://github.com/narainkarthikv/ownlyst |
| Lisensi | MIT (terverifikasi berkas `MIT-LICENSE.txt`, branch `develop`, copyright 2024) |
| Teknologi | React ^18.3.1, TypeScript ^5.5.3, Vite, Tailwind CSS ^3.4.1 |
| Kebutuhan layanan eksternal | Tidak ada |
| Biaya operasional | Rp0 |
| **Status** | **REJECTED (roadmap)** |
| **Alasan** | **Dikeluarkan dari roadmap oleh pengguna.** Tidak dimasukkan kembali ke prioritas pengembangan. Keputusan ini bukan karena masalah teknis atau lisensi (MIT terverifikasi, privacy-first), melainkan keputusan produk pengguna. Entri registry dihapus dari `src/mini-apps/registry.ts` pada Tahap 4E.1 (read-only, tidak ada dependensi). Source code tetap dipertahankan (tidak ada file yang dihapus). |

---

### 2.3 Cuaca — DEFERRED

| Field | Nilai |
|-------|-------|
| Nama MiniApp | Cuaca |
| Kandidat alternatif | halil-yesilyurt/weatherly, riseansmal/weather-lite, ayam04/weather |
| Lisensi alternatif | MIT (semua terverifikasi) |
| Stack alternatif | Next.js 15/16, React 19/19.3, Tailwind v3/v4 |
| Sumber data | Open-Meteo (non-komersial saja) / MET Norway (komersial diizinkan dengan atribusi + `User-Agent`) |
| API key | Tidak perlu (keduanya) |
| Biaya operasional | Rp0 untuk non-komersial / fair-use caching |
| **Hasil verifikasi resmi (2026-12-18)** | **Open-Meteo**: API publik gratis *hanya untuk penggunaan non-komersial* (CC BY 4.0, wajib atribusi `Weather data by Open-Meteo.com`, rate limit 600/menit, 5K/jam, 10K/hari); penggunaan komersial memerlukan langganan berbayar atau self-hosting. **MET Norway WeatherAPI**: penggunaan komersial *diizinkan* (CC BY 4.0, wajib atribusi dan tidak boleh menyiratkan dukungan Yr/NRK/MET Norway), tanpa API key tetapi *wajib* mengirim header `User-Agent` unik dengan kontak email/URL, direkomendasikan caching fair-use, tanpa SLA. |
| **Status** | **DEFERRED** |
| **Alasan** | Tetap berstatus `planned` / `coming-soon` sampai keputusan produk menetapkan penyedia data dan implementasi server proxy ber-`User-Agent` + caching. Kandidat lama `CrankyHippo/react-weather-app` tetap REJECTED. |

---

### 2.4 JSON Formatter — m-a-c-m/JsonFormatter (RECOMMENDED)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | JSON Formatter |
| Nama repositori | JsonFormatter |
| URL repositori | https://github.com/m-a-c-m/JsonFormatter |
| Lisensi | MIT (terverifikasi berkas `LICENSE`, copyright 2026 Miguel Ángel Colorado Marin) |
| Teknologi | Next.js 16 (App Router, SSG), TypeScript 5, Tailwind CSS 4 |
| Dependensi tambahan | `react-icons` v5 |
| Kebutuhan layanan eksternal | Tidak ada (100% client-side, JSON tidak pernah meninggalkan perangkat) |
| Risiko keamanan dan privasi | Rendah — zero server, validasi dan formatting lokal di browser |
| Aktivitas | Repositori aktif, demo live di miguelacm.es |
| Kompatibilitas MiniApp Shell / registry | Tinggi — Next.js 16, React, Tailwind v4 cocok persis dengan stack Yas-Hub |
| Biaya operasional | Rp0 |
| **Status** | **RECOMMENDED** |
| **Alasan** | Lisensi MIT terverifikasi, stack cocok persis (Next.js 16 + React + Tailwind v4), 100% client-side tanpa backend/API key, dependensi tambahan minimal (`react-icons`), fitur berguna untuk Developer Tools / File & Document Tools. Status RECOMMENDED berarti layak evaluasi lebih lanjut, bukan persetujuan integrasi. |

---

### 2.5 Regex Tester — Dianaekaaa/finch (RECOMMENDED)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | Regex Tester (finch) |
| Nama repositori | finch |
| URL repositori | https://github.com/Dianaekaaa/finch |
| Lisensi | MIT (terverifikasi berkas `LICENSE`, copyright 2025 finch contributors) |
| Teknologi | Next.js 16 (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS 4 |
| Dependensi tambahan | `lucide-react` |
| Kebutuhan layanan eksternal | Tidak ada (no backend, no API routes, no third-party analytics, 100% browser-local) |
| Risiko keamanan dan privasi | Rendah — tidak ada pengiriman data ke mana pun, tidak ada telemetry, bekerja offline |
| Aktivitas | Strict TypeScript, ESLint clean, production build clean |
| Kompatibilitas MiniApp Shell / registry | Tinggi — Next.js 16, React 19, Tailwind v4 cocok persis dengan stack Yas-Hub |
| Biaya operasional | Rp0 |
| **Status** | **RECOMMENDED** |
| **Alasan** | Lisensi MIT terverifikasi, stack cocok persis (Next.js 16 + React 19 + Tailwind v4), tanpa backend/API key, dependensi tambahan minimal (`lucide-react`), fitur berguna untuk Developer Tools / Utilities. Status RECOMMENDED berarti layak evaluasi lebih lanjut, bukan persetujuan integrasi. |

---

### 2.6 QR Generator — rfoel/react-quick-response (NEEDS REVIEW)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | QR Generator |
| Nama repositori | react-quick-response |
| URL repositori | https://github.com/rfoel/react-quick-response |
| Lisensi | MIT (terverifikasi berkas `LICENSE`, copyright 2025 Rafael Franco) |
| Teknologi | TypeScript, React, Vite (bukan Next.js App Router) |
| Dependensi tambahan | Zero third-party dependencies |
| Kebutuhan layanan eksternal | Tidak ada |
| Risiko keamanan dan privasi | Rendah — zero dependencies, pemrosesan lokal di browser |
| Aktivitas | 32 commit, semantic-release, demo live |
| Kompatibilitas MiniApp Shell / registry | Belum terverifikasi — berbasis Vite bukan Next.js App Router; perlu disesuaikan untuk dikompos sebagai komponen MiniApp |
| Biaya operasional | Rp0 |
| **Status** | **NEEDS REVIEW** |
| **Alasan** | Lisensi MIT terverifikasi, zero dependencies, cocok untuk Utilities. Namun berbasis Vite (bukan Next.js App Router), perlu evaluasi adaptasi ke `MiniAppWrapper` + `entry-points.tsx` tanpa cloning (dilarang). Alternatif serupa: `ttsalpha/qrcode` (MIT, React 18+, zero deps). |

---

### 2.7 File Converter (existing) — in-house Yas-Hub (IN-HOUSE)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | File Converter |
| Nama repositori | (in-house, Yas-Hub sendiri) |
| URL repositori | — |
| Lisensi | — (kode bawaan proyek Yas-Hub, tidak ada lisensi eksternal) |
| Teknologi | React, TypeScript, Tailwind CSS, Next.js App Router |
| Aktivitas pemeliharaan | Sudah terintegrasi di `src/mini-apps/file-converter/` (`MiniAppWrapper.tsx`, `index.tsx`, `converter.ts`) |
| Dependensi | Tidak menambah dependency eksternal |
| Kebutuhan layanan eksternal | Tidak ada (pemrosesan file lokal di browser, tidak ada transmisi ke server eksternal) |
| Risiko keamanan dan privasi | Rendah — sudah teraudit sebagai bagian dari proyek Yas-Hub |
| Kompatibilitas MiniApp Shell / registry | Sudah kompatibel (sudah menggunakan `MiniAppWrapper` + `entry-points.tsx`) |
| Biaya operasional | Rp0 |
| **Status** | **IN-HOUSE** |
| **Alasan** | Implementasi internal Yas-Hub, bukan source pihak ketiga. Tidak perlu evaluasi lisensi eksternal. Tidak diubah pada tahap ini. |

---

### 2.8 AnimeHub — otakudesu-fe (APPROVED — adaptasi UI terbatas)

| Field | Nilai |
|-------|-------|
| Nama MiniApp | AnimeHub |
| Nama repositori | otakudesu-fe (versi 3.0.0) |
| URL repositori | https://github.com/rizkyhaksono/otakudesu-fe |
| Lisensi | MIT (terverifikasi berkas `LICENSE`, copyright 2023 Rizky Haksono) |
| Teknologi | Next.js 16.5.3, React 19.3.1, Tailwind CSS v4, TypeScript, Bun |
| Aktivitas pemeliharaan | Aktif — push terakhir 2026-12-23, 23 bintang, 10 fork |
| Dependensi otakudesu-fe | radix-ui, sonner, vaul, cmdk, embla-carousel, hls.js, disqus-react, @vercel/analytics, class-variance-authority, tailwind-merge, server-only, lucide-react, next-themes |
| Dependensi yang ditambahkan ke Yas-Hub | Tidak ada — hanya adaptasi komponen dengan React, Tailwind v4, dan `lucide-react` yang sudah ada |
| Kebutuhan layanan eksternal | Tidak ada layanan baru. Tidak memakai backend `otakudesu-be` dan tidak memakai server otakudesu-fe. Semua data tetap dari arsitektur AnimeHub (Jikan/AniList/Shikimori, YouTube resmi, sumber cadangan) dan Supabase |
| Risiko keamanan dan privasi | Sedang — kode sumber memakai `API_BASE_URL` server-only dan token internal ke backend terpisah; bagian itu **tidak** diambil. Tidak ada analytics, komentar, atau data pengguna yang dikirim ke pihak ketiga. Atribusi sumber tidak ditampilkan di UI sesuai `YASHUB_ANIMEHUB_POLICY.md` |
| Aktivitas | — |
| Kompatibilitas MiniApp Shell / registry | Sedang — struktur halaman otakudesu-fe (home, katalog, jadwal, detail, episode) diadaptasi ke route `/apps/anime-hub/...` dan `MiniAppShell` Yas-Hub |
| Biaya operasional | Rp0 |
| **Status** | **APPROVED (UI/MIT, adaptasi terbatas)** |
| **Alasan** | Lisensi MIT terverifikasi dan cocok untuk diadaptasi. Persetujuan dibatasi pada pola UI/UX dan logika sisi klien: daftar anime, filter, jadwal, detail, pemilih episode, pemutar, riwayat/bookmark lokal. **Dikecualikan:** tabel unduhan (MP4/MKV/batch), backend `otakudesu-be`, Bun, dan seluruh dependensi baru. AnimeHub tetap ada dan dibangun ulang di tempat yang sama (`/apps/anime-hub`) |

---

## 3. Tabel prioritas rekomendasi

| Prioritas | MiniApp | Kandidat | Status | Alasan singkat |
|-----------|---------|----------|--------|----------------|
| 1 | JSON Formatter | m-a-c-m/JsonFormatter | RECOMMENDED | MIT, Next.js 16/React/Tailwind v4 cocok, client-side, dependensi minimal |
| 2 | Regex Tester | Dianaekaaa/finch | RECOMMENDED | MIT, Next.js 16/React 19/Tailwind v4 cocok, no backend, dependensi minimal |
| 3 | QR Generator | rfoel/react-quick-response | NEEDS REVIEW | MIT, zero deps, tapi Vite (bukan App Router), perlu evaluasi adaptasi |
| — | Weather | (alternatif ditemukan) | DEFERRED | Syarat komersial data sumber belum diverifikasi |
| — | Calculator | fellipeutaka/react-calculator | REJECTED (roadmap) | Dikeluarkan dari roadmap oleh pengguna |
| — | Notes | narainkarthikv/ownlyst | REJECTED (roadmap) | Dikeluarkan dari roadmap oleh pengguna |
| — | File Converter | in-house | IN-HOUSE | Sudah terintegrasi, tidak perlu tindakan |

Catatan: Status **RECOMMENDED** berarti layak untuk evaluasi lebih lanjut, **bukan** persetujuan integrasi. Integrasi MiniApp baru membutuhkan keputusan dan persetujuan pengguna terpisah.

---

## 4. Rekomendasi tahap selanjutnya

- Evaluasi lebih lanjut JSON Formatter dan Regex Tester untuk adaptasi ke `MiniAppShell` + `entry-points.tsx` (inspeksi dokumen publik saja, tanpa cloning).
- Evaluasi dependensi tambahan (`react-icons`, `lucide-react`) dengan persetujuan terpisah.
- Verifikasi syarat penggunaan komersial data cuaca untuk Weather (DEFERRED).
- Jangan memulai implementasi MiniApp baru tanpa instruksi pengguna.
