# YAS-HUB — Security Review

## Kontrol Keamanan yang Diterapkan & Diverifikasi (Statis)
1. **Autentikasi Google OAuth Only**
   - Tidak ada form email/password, OTP, forgot password, atau reset password yang ditambahkan kembali.
   - `src/proxy.ts` melindungi `/akun`, `/admin`, `/developer`, `/notifikasi`, `/stories`, dan `/chat`.
2. **Isolasi Peran Admin vs Developer**
   - `checkAdminStatus()` dan `checkDeveloperStatus()` selalu memverifikasi server-side ke Supabase (tidak pernah mempercayai `user_metadata` atau input client).
   - Menjadi Developer **tidak pernah** memberi akses Admin.
   - Endpoint `PATCH /api/profile` dan `PATCH /api/developer/profile` secara eksplisit menolak field sensitif (`role`, `isAdmin`, `is_admin`, `verification_status`, `is_active`).
3. **Anti Self-Approval & Lifecycle Enforcement**
   - Validasi 7 status pengajuan MiniApp ditegakkan di backend (`validateSubmissionTransition`) **dan** di database trigger (`guard_submission_lifecycle`).
   - Developer tidak dapat menyetujui, menolak, atau memublikasikan pengajuannya sendiri.
4. **Privasi Chat Pribadi 1:1**
   - `conversations`, `conversation_members`, dan `messages` menerapkan RLS berbasis keanggotaan (`is_conversation_member`).
   - **Admin tidak memiliki bypass baca otomatis** pada pesan pribadi.
   - Fitur laporan (`user_reports`) hanya mengirim metadata laporan tanpa membuka isi pesan.
5. **Perlindungan Rahasia & Input API**
   - `SUPABASE_SERVICE_ROLE_KEY` dan `CLOUDINARY_API_SECRET` tidak pernah memakai awalan `NEXT_PUBLIC_`.
   - Seluruh API route mutasi menggunakan `enforceRateLimit(...)`, `readSafeJsonBody(...)`, validasi tipe/panjang/URL HTTPS, serta `isSupabaseSchemaMissingError(...)` untuk degradasi aman.
   - Audit log Admin merekam tindakan verifikasi developer, tinjauan submission, dan perubahan pengumuman.

## Tindak Lanjut Staging Wajib
- Jalankan uji RLS lintas-pengguna nyata (user A vs user B vs admin vs developer) setelah migrasi `007..013` diterapkan di Supabase staging.
- Aktifkan Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) di produksi untuk rate limiting terdistribusi.
