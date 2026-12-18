# Yas-Hub Product Specification

## 1. Visi Produk
**Yas-Hub** — *Satu Hub, Banyak Dunia*. Platform MultiApp & MiniApp modern, ringan, dan terpusat yang memprioritaskan pemrosesan lokal di browser, keamanan ketat berbasis Supabase RLS, dan pengalaman antarmuka yang dapat dikustomisasi.

## 2. Arsitektur & Prinsip Autentikasi
- **Framework**: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4.
- **Autentikasi**: **Google OAuth only** melalui Supabase Auth SSR. Email/password, OTP, forgot password, dan reset password secara tegas dilarang.
- **Role Authority**: Hak akses Admin hanya berasal dari tabel `public.profiles` melalui RPC `public.is_admin()` — tidak pernah mempercayai `user_metadata` atau input klien.
- **Fallback Aman**: Ketika Supabase belum dikonfigurasi atau skema belum tersedia, katalog publik tetap berfungsi menggunakan registry statis tanpa membocorkan error sensitif.

## 3. MiniApps Inti
| MiniApp | Slug | Status | Pemrosesan | Catatan Lisensi |
|---|---|---|---|---|
| File Converter | `file-converter` | `implemented` / `active` | 100% lokal browser | In-house |
| JSON Formatter | `json-formatter` | `implemented` / `active` | 100% lokal browser | In-house (terinspirasi MIT) |
| Regex Tester | `regex-tester` | `implemented` / `active` | 100% lokal browser + Web Worker ReDoS guard | In-house (terinspirasi MIT) |
| QR Generator | `qr-generator` | `implemented` / `active` | 100% lokal browser (`qrcode`) | MIT |
| Cuaca | `weather` | `planned` / `coming-soon` | **DEFERRED** | Open-Meteo non-commercial only; MET Norway CC BY 4.0 memerlukan `User-Agent` |

**Ditolak (Out of Scope)**: Calculator dan Notes tidak diimplementasikan.

## 4. Sistem Platform
- **Appearance Studio**: 5 gaya UI independen (`modern`, `glass`, `minimal`, `bento`, `gradient`) terpisah dari mode warna (`light`/`dark`/`system`), aksen (`teal`/`violet`/`blue`/`rose`/`green`), kepadatan (`compact`/`comfortable`/`spacious`), dan mode animasi (`on`/`reduced`/`off`). Mendukung migrasi otomatis `aurora → gradient` dan `solid → modern`.
- **Favorit**: Penyimpanan bookmark privat per pengguna pada `/favorit`.
- **Pengumuman**: Banner dashboard dengan jadwal tayang, target role, severity, dan penanda sudah dibaca.
- **Instalasi & Izin**: Pengguna dapat memasang/mengaktifkan/mencopot MiniApp serta memberikan atau mencabut izin kapabilitas secara eksplisit (tidak pernah auto-grant).
- **Versioning & Changelog**: Validasi semver, riwayat rilis, indikator breaking change, dan notice pembaruan.
- **Admin Center**: Overview (dengan analitik agregat real tanpa data tiruan), MiniApp Management, Announcements, Users (server-only service role dengan self-action & last-admin safeguard), dan Audit Logs (filter lanjutan, ekspor CSV/JSON, helper retensi 1 tahun).
- **About**: Tetap berada di dalam halaman `/akun`.
