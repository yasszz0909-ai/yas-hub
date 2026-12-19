# YAS-HUB — Feature Status Matrix

| Area / Fitur | Status Implementasi Kode | Status Uji Live (DB/Auth/Media) | Catatan |
| --- | --- | --- | --- |
| Google OAuth Only | Selesai (dipertahankan) | Menunggu env Supabase | Tidak ada email/password atau OTP |
| UI Redesign + Collapsible Sidebar + Mobile Bottom Nav | Selesai | Siap diverifikasi di browser | Tooltip icon-rail + `lucide-react` |
| Dashboard (Search, Presets, Clear Recent, Quick Actions) | Selesai | Sebagian menunggu DB | Preset: `default`, `compact`, `creator` |
| Appearance Studio (5 Styles + Radius + Bg + Live Preview + Cloud Sync) | Selesai | Fallback lokal aktif; cloud menunggu migrasi 007 | Konflik versi `409` ditangani |
| Katalog MiniApp (`/apps`) + Sorting | Selesai | Aktif dengan fallback statis | 4 aktif + Weather deferred |
| Account & Profile (`/akun` + About di dalam `/akun`) | Selesai | Edit profil menunggu auth live | Tidak ada route `/about` terpisah |
| Developer Portal (`/developer`, `/developer/submissions`) | Selesai | Menunggu migrasi 008 | 7 status + anti self-approval |
| Admin Center (8 Tab termasuk Developers, Submissions, Monitoring) | Selesai | Menunggu migrasi 008 & 013 | Tidak ada angka/health palsu |
| Announcements (Category, Pin, Archive) | Selesai | Menunggu migrasi 009 | Backward-compatible |
| Notification Center (`/notifikasi` + Header Bell) | Selesai | Menunggu migrasi 009 | Filter kategori + preferensi |
| Cloud Sync (`/api/sync` + Offline Queue) | Selesai | Menunggu migrasi 010 | Optimistic versioning |
| Stories (`/stories`, 24h TTL, batas 500/10MB/60s) | Selesai | Menunggu migrasi 011 & Cloudinary opsional | Teks didukung penuh tanpa Cloudinary |
| Private 1:1 Chat (`/chat`, Blokir, Lapor, Sembunyikan) | Selesai | Menunggu migrasi 012 | Membership-only RLS (Admin tidak bisa baca) |
| Build Vercel (`package-lock.json`) | Selesai | `npm ci --dry-run` lulus sebelumnya | Tidak ada package npm baru ditambahkan |
