# AUTOMATIC MINIAPP REGISTRY AUDIT

Tanggal: 2026-12-19
Status keseluruhan: **PARTIALLY VERIFIED** (kode, validasi, discovery, health, dan sinkronisasi lulus typecheck/build/unit test; penulisan database dan UI Admin belum diuji live karena tidak ada sesi Admin di sandbox dan tidak ada operasi database yang diizinkan).

## 1. Audit Kondisi Sebelumnya

| Area | Kondisi lama | Status |
|---|---|---|
| `src/mini-apps/registry.ts` | Daftar MiniApp ditulis manual di kode; validasi id/slug/kategori/versi/entryPoint/dependensi ada | Ditemukan; diganti dengan data hasil generate dari manifest |
| `src/mini-apps/types.ts` | Tipe `MiniApp` lengkap | Ditemukan; dipertahankan |
| `src/mini-apps/entry-points.tsx` | Map entry point ditulis manual dan divalidasi saat import | Ditemukan; map sekarang digenerate, validasi dipertahankan |
| `src/mini-apps/dynamic-registry.ts` | Cache publik 30 detik, fallback statis, validasi duplikat (warning), `clearMiniAppsCache` | Ditemukan; dipertahankan |
| `src/mini-apps/anime-hub/manifest.ts` | Manifest gaya metadata tidak dipakai generator | Diubah menjadi re-export `manifest.json` |
| `src/lib/admin-auth.ts` | `checkAdminStatus()` via RPC `is_admin()` + `auth.uid()`, `requireAdmin` untuk halaman Admin | Aman; dipakai ulang |
| `src/app/api/admin/mini-apps/route.ts` | GET/POST manual, admin-only, rate limit, RPC atomik `mini_app_mutate` | Dipertahankan (tidak dihapus) |
| `src/app/api/admin/mini-apps/[id]/route.ts` | GET/PATCH/DELETE soft, admin-only, rate limit | Dipertahankan |
| Audit log | Tabel `admin_audit_logs` + helper `recordAdminAuditLog` | Dipakai untuk mencatat sinkronisasi |
| Admin Center `src/app/admin/mini-apps/page.tsx` | CRUD manual; belum ada status registry otomatis, error validasi, tombol sinkronisasi | Ditambahkan panel Registry Otomatis |
| Database | `supabase/archive/mini-apps-registry.sql` berisi tabel `mini_apps` (RLS admin penuh, publik baca `active`); tidak ada kolom khusus sync | Tidak diubah; tidak ada SQL dijalankan |

## 2. Gap yang Ditemukan

1. MiniApp baru harus ditambahkan manual di `registry.ts` dan `entry-points.tsx`.
2. Tidak ada validasi manifest sebelum build; error hanya muncul sebagai throw saat import.
3. Tidak ada mekanisme sinkronisasi kode → tabel `mini_apps`.
4. Tidak ada deteksi `missing_from_code`, versi berbeda, atau ringkasan kesehatan registry di Admin Center.
5. `manifest.ts` tidak terhubung ke registry.
6. `weather` (planned) tidak punya folder manifest.

## 3. Implementasi Baru

### Auto Discovery
- `scripts/generate-miniapp-registry.mjs` memindai `src/mini-apps/*/manifest.json` saat `predev` dan `prebuild` (`npm run registry:generate`).
- Output deterministik ke `src/mini-apps/generated/`:
  - `miniapp-apps.generated.json` (hanya manifest valid)
  - `entry-points.generated.tsx` (import wrapper dari folder MiniApp)
  - `validation-report.generated.json` (daftar valid + error per folder)
- Tidak ada pemindaian filesystem saat runtime di browser.
- Folder pendukung (`shell`, `generated`) diabaikan. Folder yang terlihat seperti MiniApp (`index.tsx`/`MiniAppWrapper.tsx`) tetapi tanpa `manifest.json` dicatat sebagai error validasi.

### Validation Engine
- Manifest wajib: `manifestVersion`, `id`, `slug` (= nama folder = `id`), `name`, `description`, `category` (daftar resmi), `implementationStatus`, `defaultAvailabilityStatus`, `version` semver, `icon`, `authRequired`, `createdAt`, `updatedAt`.
- Entry point: wajib untuk `implemented`, harus kosong untuk `planned`; file wrapper harus ada di folder MiniApp.
- Unik: slug, id, entryPoint. Dependensi: id tidak dikenal, versi kurang, konflik, dependensi diri sendiri; `compatibility.minPlatformVersion` diperiksa terhadap baseline platform `1.0.0`.
- Manifest gagal tidak masuk `miniapp-apps.generated.json`, tidak dipublikasikan, dan dicatat di laporan validasi.
- Runtime `registry.ts` dan `entry-points.tsx` tetap menjalankan validasi ulang sebagai lapisan pertahanan.

### Generated Registry
- `registry.ts` sekarang membaca `miniapp-apps.generated.json`; API publik (`miniApps`, `getMiniAppBySlug`, `searchMiniApps`, dll.) tidak berubah.
- `entry-points.tsx` membaca `entry-points.generated.tsx` dan mempertahankan pengecekan entryPoint tidak dikenal/duplikat/tidak terpakai.
- Semua bagian YasHub yang memakai `registry.ts`/`dynamic-registry.ts` otomatis memakai sumber generated yang sama.

### Auto Registration & Synchronization
- `src/mini-apps/registry-sync.ts`: logika murni (`planRegistrySync`, `buildInsertPayload`, `buildUpdatePayload`, `buildRegistryHealth`).
  - Identitas = `slug`.
  - MiniApp baru di-insert dengan status awal `disabled` (planned: `coming-soon`). Tidak pernah auto-publish.
  - Update hanya field teknis yang dikelola kode: `name`, `description`, `category`, `implementation_status`, `version`, `icon`, `auth_required`, `entry_point`, `tags`, `permissions`, `author`.
  - `availability_status` **tidak pernah** ada di payload update; status Admin terjaga.
  - DB record yang slug-nya hilang dari kode dilaporkan sebagai `missing_from_code`; tidak dihapus otomatis.
  - Duplikasi slug di kode/database dilaporkan.
  - Idempotent: bila tidak ada beda, plan kosong; retry aman.
- API server `src/app/api/admin/mini-apps/sync/route.ts`:
  - `GET` → kesehatan registry (kode vs database, pending insert/update, `missing_from_code`, duplikasi, error validasi build, broken entry point, version mismatch, waktu sinkronisasi terakhir dari audit log).
  - `POST` → menjalankan sinkronisasi. Wajib `checkAdminStatus()` (sesi + RPC `is_admin()`), rate limit Admin, memakai `createAdminClient()` (server-only service role) bila dikonfigurasi atau client sesi Admin dengan RLS; menulis audit log `SYNC_REGISTRY`; membersihkan cache registry.
  - Tidak ada hak tulis database dari browser atau metadata MiniApp.

### Admin Center
- Panel "Registry Otomatis" di `/admin/mini-apps`: jumlah MiniApp kode vs database, status sinkron, jumlah baru/update tertunda, hasil validasi build, `missing_from_code`, duplikasi, waktu sinkronisasi terakhir, tombol "Sinkronkan Registry".
- Form CRUD manual lama tetap ada; Admin cukup mengubah status ketersediaan (`active`/`disabled`/`maintenance`/`coming-soon`).

## 4. Security Review

| Kontrol | Status |
|---|---|
| Sinkronisasi hanya server-side dan wajib Admin (`checkAdminStatus`) | Ada di kode |
| Tidak mempercayai role dari body/metadata | Ya; role dari RPC `is_admin()` |
| Service role hanya server (`import "server-only"`) | Ya |
| Rate limit Admin + body validation | Di route sync; route CRUD lama |
| Audit logging | `SYNC_REGISTRY` via `recordAdminAuditLog` |
| Status Admin tidak ditimpa sinkronisasi | Diuji unit |
| MiniApp baru tidak auto-publish | Diuji unit |
| Idempotency / retry | Diuji unit; insert mengandalkan unique constraint `id`/`slug` |
| Atomicity | Insert/update per baris; tidak ada transaksi multi-baris. Kegagalan sebagian dilaporkan HTTP 207 dan bisa di-retry |
| `missing_from_code` tanpa perubahan skema | Dihitung saat health check; tidak butuh kolom/migrasi baru |

## 5. Hasil Uji

- `npx tsc --noEmit`: PASS (exit 0)
- `npm run lint`: PASS (0 error, 9 warning `no-img-element` yang sudah ada)
- `npm run build`: PASS (prebuild menghasilkan 4 manifest valid, 0 error)
- Unit test `tests/registry.test.mjs`: 10 test PASS (discovery, validasi, status awal, status Admin, idempotency/retry, duplikat, missing, health, authorization, integrasi AnimeHub)

## 6. Keterbatasan / Belum Teruji

1. Sinkronisasi database nyata dan tampilan Admin Center belum dijalankan/dilihat karena butuh sesi Admin Supabase; tidak ada operasi database yang dilakukan.
2. Bila dua permintaan sinkronisasi berjalan bersamaan, insert kedua mengandalkan unique constraint dan dilaporkan sebagai error parsial (aman dari duplikasi, bukan locking).
3. Format `missing_from_code` belum disimpan sebagai kolom database; status dihitung saat health check. Bila perlu persisten, usulkan migration terpisah (belum dibuat/dijalankan).
4. Tombol/form CRUD manual masih menampilkan form metadata lengkap; ini tidak dihapus agar fitur lama tidak rusak.

## 7. Rekomendasi

1. Uji `POST /api/admin/mini-apps/sync` dengan akun Admin asli di staging dan pastikan status `disabled` untuk MiniApp baru serta status Admin lama tidak berubah.
2. Pertimbangkan unique index `entry_point` di database (migration terpisah, perlu persetujuan).
3. Hapus form metadata manual di masa depan bila Admin cukup mengubah status; jangan dilakukan tanpa persetujuan.
