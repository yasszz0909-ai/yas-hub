# Changelog

Semua perubahan penting pada Yas-Hub dicatat dalam file ini. Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.0.0/) dan [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- **Pemutar AnimeHub v2**: video diputar langsung lewat proxy media (URL hasil resolve server) alih-alih iframe lebih dulu, sehingga pemblokir pop-up situs embed tidak lagi menggagalkan pemutaran; iframe hanya jadi cadangan dan sandbox-nya kini mengizinkan `allow-popups`. Bila satu stream gagal, pemutar otomatis mencoba stream berikutnya, dan HLS didukung (`hls.js` di Chromium, native di Safari) dengan playlist m3u8 ditulis ulang ke URL absolut.
- **Layar penuh & pintasan episode**: tombol layar penuh di pemutar (Fullscreen API) dan tombol panah kiri/kanan untuk pindah episode tanpa meninggalkan halaman.
- **Tab Favorit di AnimeHub**: judul favorit kini tampil langsung di dalam aplikasi (`?view=favorit`) dengan tombol hapus, melengkapi halaman `/favorit`.
- **SEO halaman tonton**: metadata memakai judul, sinopsis, dan poster asli dari snapshot AnimeData (termasuk `og:image`).
- **AnimeData snapshot & status**: stream di snapshot diurutkan dari kualitas tertinggi; laporan status memuat statistik stream (aktif/stale, embed/direct, cakupan episode, campuran server); auto-repair punya kategori baru `verified_without_stream` yang mengantrekan ulang verifikasi episode tanpa stream aktif.
- **Stream AnimeHub kembali tampil**: snapshot AnimeData kini mengekspor metadata stream (`embedUrl`, `mediaUrl`, `playbackMode`, server, kualitas) dan yas-hub membacanya dari snapshot — tidak lagi bergantung pada Turso yang sudah tidak dipakai. Pemutar me-resolve ulang URL media dari embed saat diputar.
- **Cache snapshot anti-basi**: file snapshot diambil dengan kunci `generatedAt`, sehingga snapshot baru (mis. setelah stream masuk) langsung terpakai tanpa menunggu cache 5 menit.
- **Kaca v4 — benar-benar tembus pandang**: permukaan kaca sekarang jauh lebih transparan (kartu gelap `rgba(13,20,38,0.44)`, terang `rgba(255,255,255,0.52)`) dengan blur 26px/saturasi 180% di mode gelap dan blob latar lebih jenuh (teal–ungu–biru–magenta) supaya efek kabut terlihat; isian formulir ikut berkaca tipis; tint kaca AnimeHub dinetralkan (tidak lagi cokelat) dan glow oranye di kartu dikurangi.
- **Sidebar kaca mengambang**: sidebar desktop (AppNav) menjadi panel kaca terpisah dari tepi layar dengan sudut membulat dan bayangan; tombol "Cari cepat" menyala saat hover/fokus.
- **CTA & hero**: tombol Cari di beranda memakai gradien teal→cyan dengan glow; input pencarian ber-cincin fokus; skeleton `MiniAppLoading` memakai kartu kaca + shimmer.
- **Perbaikan bug hero**: aturan `.yh-glass > * { position: relative }` dihapus — aturan itu memaksa blob dekoratif `absolute` di dalam panel kaca masuk aliran layout sehingga isi hero AnimeHub terdorong ke bawah dan panel tampak kosong.
- **Referensi tutorial dibersihkan**: panduan Weather & Shell yang aplikasinya tidak ada di katalog dihapus dari daftar tur.
- **Aurora Glass v3**: glassmorphism berlapis berlaku di **mode terang maupun gelap**. Kelas `.yh-glass` memberi garis tepi gradien (teal→ungu, atau oranye→ungu di AnimeHub), kilau sudut, dan bayangan kaca; latar mode terang kini tiga blob warna lembut (teal/ungu/biru) dengan kartu `rgba(255,255,255,0.62)`. Beranda dan hero AnimeHub memakai kelas ini, dan `body::before/::after` menambah dua blob aurora yang bergerak lambat di belakang kaca (`prefers-reduced-motion` mematikannya).
- **Gerak kaca v3**: `.yh-card-sheen` menyapukan kilau cahaya saat kartu MiniApp/AnimeHub disorot, `.yh-card-lift` mengangkat dan membesarkan kartu kaca, keduanya ikut nonaktif pada mode gerak dikurangi.
- **Dark Glassmorphism (bawaan) & Anime Glassmorphism (AnimeHub)**: mode gelap kini jadi bawaan dan seluruh permukaan memakai kaca — token `--yh-bg-card`/`--yh-bg-surface` dibuat semi-transparan dengan `backdrop-filter: blur(22px) saturate(150%)`, tepi berkilau (`inset 0 1px 0`), latar gelap dengan tiga gradien warna (teal, ungu, biru). AnimeHub (`[data-app-theme="anime"]`) mendapat kaca hangat oranye–ungu dengan blur 26px, garis tepi oranye, dan glow pada bayangan kartu. Aturan ada di `src/styles/app-themes.css` (bagian GLASSMORPHISM) dan token di `src/styles/index.css`.
- **Jadwal rilis lebih akurat**: anime berstatus tamat (`COMPLETED`) dan waktu tayang tidak valid tidak lagi masuk jadwal; strip hari kini menampilkan tanggal (WIB), item yang sudah lewat ditandai "Sudah tayang" dan diredupkan, dan data jadwal dari AniList dicocokkan lebih ketat (judul + tahun rilis, batch `Page`, pembersihan jadwal basi di AnimeData).
- **Sumber jadwal tunggal (AnimeData)**: AnimeData menerbitkan `schedule.json` di branch `schedule` (diperbarui tiap 6 jam) dan Yas-Hub membacanya, jadi hanya anime berstatus `RELEASING` menurut AniList yang tampil. Kunci judul non-latin tidak lagi menyisakan angka saja (`第2クール` → `"2"`) yang sebelumnya membuat anime tamat cocok dengan anime lain yang sedang tayang.
- **Fondasi gerak v2 (semua halaman)**: `src/app/template.tsx` memberi transisi masuk pada setiap navigasi rute; komponen `Reveal` (`src/components/Common/Reveal.tsx`) membungkus pola reveal; utilitas baru di `src/styles/motion.css` — `.yh-shimmer` (skeleton), `.yh-pop`, `.yh-enter-item`, `.yh-route-enter`, `.yh-ambient-float`, `.yh-dot-live` (titik "sedang tayang"), `.yh-overlay-in`/`.yh-modal-panel` (modal). Semua ikut mati pada `prefers-reduced-motion` dan gaya `reduced`.
- **Jadwal Rilis v2 (AnimeHub)**: strip minggu dengan indikator meluncur, navigasi keyboard panah, deep link `?day=`, garis waktu bertitik status (sedang tayang / hitung mundur / segera tayang), hitung mundur WIB per detik, jumlah judul ber-pop, skeleton shimmer saat memuat, dan tombol kembali ke hari ini.
- **Umpan balik tekan universal**: semua tombol, tautan, dan `role="button"` mengecil 1,5% saat ditekan (`src/styles/index.css`), otomatis nonaktif pada mode gerak dikurangi.
- **Skrip audit gerak** `scripts/motion-audit.mjs` (`npm run` manual: `node scripts/motion-audit.mjs --list`) melaporkan halaman/komponen yang belum memakai kelas gerak.
- **Lanjut Tonton & Favorit AnimeHub**: progres tiap judul kini menyimpan judul, episode, poster, dan durasi sehingga beranda AnimeHub menampilkan bagian "Lanjut tonton"; tombol "Tambah ke Favorit" di halaman tonton menyimpan judul ke `localStorage` dan daftarnya tampil di `/favorit` (komponen `AnimeFavorites`, modul `src/lib/animehub/favorites.ts`).
- **Status katalog lebih informatif**: `/status` menampilkan umur laporan ("x jam lalu"), tabel kesehatan tiap sumber (selesai/gagal/coba lagi/rasio sukses) dari field `sourceHealth` di laporan AnimeData.
- **Animasi menyeluruh**: kartu MiniApp dan grid beranda memakai reveal + stagger; panel drawer memakai durasi/easing dari gaya animasi terpilih (`yh-drawer-panel`).
- **Gaya Animasi Yas-Hub**: 12 preset gerak (Halus, Cepat, Pegas, Lumer, Meluncur, Zoom, Angkat, Kilau, Tirai, Balik, Bara, Kalem) yang bisa dipilih di `/pengaturan`, tersimpan di `localStorage`, diterapkan sebelum hidrasi, dan otomatis nonaktif saat `prefers-reduced-motion`. Modul: `src/lib/theme/motion.ts`, `src/styles/motion.css`, `MotionProvider`, hook `useInView`, `MotionPreference`; kartu katalog AnimeHub memakai reveal + stagger.
- **3 Core MiniApps baru** (in-house, pemrosesan 100% lokal di browser):
  - **JSON Formatter** (`/apps/json-formatter`): pretty print (2/4/tab), minify, validasi dengan baris/kolom error, sort keys, contoh JSON, salin, dan unduh `.json` (batas 500 KB).
  - **Regex Tester** (`/apps/regex-tester`): dukungan flag `g/i/m/s/u`, preset, sorotan hasil, capture groups, deteksi quantifier bersarang, batas input, serta isolasi **Web Worker dengan timeout 350ms** untuk perlindungan ReDoS.
  - **QR Generator** (`/apps/qr-generator`): berbasis paket MIT `qrcode`, mode URL/Teks/Wi-Fi, pilihan ukuran & ECC (L/M/Q/H), unduh PNG, unduh/salin SVG.
- **Favorites / Bookmark System**: API `/api/favorites` & `/api/favorites/[miniAppId]`, halaman `/favorit`, skeleton `loading.tsx`, tombol hati pada `MiniAppCard`, dan hardening statis `supabase/archive/favorites.sql` (`FORCE RLS`, `ON DELETE CASCADE`).
- **Announcement System**: Migrasi statis `20261218_001_announcements.sql`, API user & admin, `AnnouncementBanner` pada Dashboard dengan indikator belum dibaca & tandai dibaca, serta CRUD Admin `/admin/announcements`.
- **Admin User Management**: Helper `server-only` `src/lib/supabase/admin.ts`, API `/api/admin/users` & `/api/admin/users/[id]`, halaman `/admin/users` dengan proteksi self-action, last-admin safeguard, dialog konfirmasi, serta fallback `503` saat `SUPABASE_SERVICE_ROLE_KEY` belum disetel.
- **Install / Enable System**: Migrasi statis `20261218_002_user_miniapp_status.sql`, API `/api/mini-apps/installed`, `InstalledStrip` di Dashboard, serta kontrol Pasang/Aktif/Nonaktif/Perbarui/Copot di `/apps/[slug]`.
- **Dependencies, Permissions & Versioning**: Modul `versioning.ts`, `dependencies.ts`, `KNOWN_PERMISSIONS`, komponen `PermissionGate` (tanpa auto-grant), `MiniAppChangelog`, serta migrasi statis `20261218_003_user_permissions.sql` dan `20261218_004_miniapp_versions.sql`.
- **Audit Log & Analytics Foundations**: Filter `resourceId`, `dateFrom`, `dateTo`, ekspor CSV (aman formula-injection) & JSON, redaksi field sensitif, helper retensi 1 tahun `20261218_005_audit_log_retention.sql`, serta `mini_app_events` privacy-first (`20261218_006_analytics_events.sql`) tanpa PII/file/chat.
- **Rate Limiting & API Safety Utilities**: `src/lib/rate-limit.ts` (Upstash Redis REST opsional + bounded in-memory fallback), `src/lib/api-utils.ts`, dan `src/lib/monitoring/error-tracker.ts` (Sentry-compatible no-op opsional).
- **Unit Tests**: Suite `tests/core.test.mjs` untuk logika inti (formatter, regex, versioning, dependencies, migrasi UI style, CSV escaping, redaksi sensitif).
- **Story upload retention**: upload Story kini meminta retensi maksimum yang didukung tiap host (0x0.st `expires=0`, catbox akun permanen bila `CATBOX_USERHASH` disetel, sto.care `Max-Days: 7`); urutan provider memprioritaskan host dengan retensi terpanjang. Retensi per host didokumentasikan di `src/app/api/stories/upload/route.ts`.

### Changed
- **Appearance Studio** diselaraskan menjadi tepat **5 gaya UI**: `modern`, `glass`, `minimal`, `bento`, dan `gradient`, lengkap dengan migrasi otomatis preferensi lama (`aurora` → `gradient`, `solid` → `modern`) di `config.ts` maupun skrip bootstrap inline di `src/app/layout.tsx`.
- **Dynamic Registry Cache Isolation**: Cache bersama hanya menyimpan row publik `availability_status = 'active'` dari stateless anon client; lookup `/apps/[slug]` kini uncached dan request-scoped.
- **Weather MiniApp**: Tetap dipertahankan sebagai `planned` / `coming-soon` (**DEFERRED**) hingga keputusan lisensi API cuaca komersial/attribution ditetapkan.

### Removed
- **AnimeHub dihapus menyeluruh** dari kode, route, MiniApp, tes, dokumentasi, dan database. Migrasi `20270101_027_drop_animehub.sql` siap dijalankan sekali untuk menghapus seluruh tabel `anime_*`. Pembangunan ulang akan dimulai dari nol tanpa YouTube.

### Security
- Memisahkan helper `server-only` untuk `SUPABASE_SERVICE_ROLE_KEY`.
- Menambahkan rate limit dan batas ukuran body JSON (64 KB default) pada endpoint API admin dan mutasi pengguna.
- Menambahkan proteksi formula-injection pada ekspor CSV Audit Logs dan redaksi otomatis field sensitif.
- Memastikan seluruh file migrasi baru menerapkan `ENABLE ROW LEVEL SECURITY`, `FORCE ROW LEVEL SECURITY`, `REVOKE ALL`, dan policy idempotent berbasis `auth.uid()` / `public.is_admin()`.
