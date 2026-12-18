# Contributing to Yas-Hub

Terima kasih atas minat Anda berkontribusi pada **Yas-Hub**! Panduan ini menjaga arsitektur, keamanan, dan kualitas kode tetap konsisten.

## Prinsip Utama

1. **Next.js App Router**: Pertahankan Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, dan Supabase SSR.
2. **Google OAuth Only**: Jangan memperkenalkan ulang email/password, OTP, forgot password, atau reset password.
3. **Zero Fabricated Data**: Jangan menambahkan angka analitik palsu, data dummy produksi, atau hasil pengujian fiktif.
4. **In-House / Open-Source Permissive Only**: Pastikan setiap paket atau inspirasi baru mematuhi `YASHUB_OPEN_SOURCE_POLICY.md` (MIT, BSD, Apache-2.0, ISC).
5. **Security by Default**:
   - Jangan pernah menaruh secret (`SUPABASE_SERVICE_ROLE_KEY`, token Redis, dll.) di variabel `NEXT_PUBLIC_*` atau commit ke repo.
   - Semua route mutasi wajib memeriksa autentikasi server-side, rate limit, validasi ukuran & tipe payload JSON, serta parameterized query Supabase.
   - Jangan menjalankan SQL atau migration langsung ke staging/production dari skrip otomatis.

## Menambahkan MiniApp Baru

1. Buat direktori `src/mini-apps/<slug>/` berisi logika murni, `index.tsx`, dan `MiniAppWrapper.tsx`.
2. Daftarkan metadata di `src/mini-apps/registry.ts` (termasuk `permissions`, `changelog`, `sourceAttribution`, dan `dependencies` jika ada).
3. Daftarkan dynamic import di `src/mini-apps/entry-points.tsx`.
4. Validasi tidak ada duplikasi `id`, `slug`, atau `entryPoint`, serta tidak ada konflik/circular dependency.

## Validasi Sebelum Pull Request

```bash
npm run lint
npx tsc --noEmit
NODE_ENV=production npm run build
node --test tests/core.test.mjs
```

Jangan lupa memperbarui `CHANGELOG.md` dan dokumentasi terkait jika ada perubahan perilaku atau migration SQL baru.
