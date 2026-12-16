# YASHUB_MINIAPP_DEVELOPMENT_GUIDE.md

# Panduan Pengembangan MiniApp Yas-Hub

**Workspace:** `C:\Users\ayyas\startup-yashub`  
**Pusat MiniApp:** `src/mini-apps/`  
**Kebijakan Resmi:** Open-Source First & Biaya Rp0 (`YASHUB_OPEN_SOURCE_POLICY.md`)

---

## 1. Struktur Direktori Wajib

Seluruh MiniApp harus berada di dalam `src/mini-apps/`:

```text
src/mini-apps/
├── types.ts                 # Kontrak tipe MiniApp & MiniAppStatus
├── registry.ts              # Single source of truth metadata & validasi
├── entry-points.tsx         # Pemetaan entryPoint -> komponen React
├── shell/                   # Shared MiniAppShell, Loading, Error, Empty
└── <slug-miniapp>/          # Direktori terisolasi per MiniApp
    ├── MiniAppWrapper.tsx   # Lazy-load via next/dynamic (ssr: false jika perlu)
    ├── index.tsx            # UI utama MiniApp (menggunakan token --yh-*)
    └── ...                  # Logika lokal (browser-first, Rp0)
```

---

## 2. Langkah Menambahkan MiniApp Baru

1. **Evaluasi Kebijakan (`YASHUB_OPEN_SOURCE_POLICY.md`):**
   - Prioritaskan kandidat open-source berlisensi jelas (MIT, Apache-2.0, BSD, ISC) sebelum membangun dari nol.
   - Pastikan pemrosesan berjalan lokal di browser tanpa API berbayar.
2. **Buat Direktori MiniApp (`src/mini-apps/<slug>/`):**
   - Implementasikan UI menggunakan semantic tokens `--yh-*` (mis. `--yh-bg-secondary`, `--yh-border-surface`, `--yh-btn-primary-bg`, `--yh-accent-text`, `--yh-radius-control`) agar otomatis mengikuti **Appearance Studio** (`Glass`, `Minimal`, `Aurora`, `Solid`, Light/Dark, Accent, Density, Motion).
   - **Jangan** membuat `<section className="min-h-screen">` atau header halaman sendiri — `MiniAppShell` sudah menyediakan judul, deskripsi, kategori, breadcrumb, dan tombol kembali.
   - Bungkus komponen di `MiniAppWrapper.tsx` dengan `next/dynamic(..., { ssr: false, loading: () => <MiniAppLoading /> })` bila memakai Web API browser (Canvas, FileReader, Blob, dsb.).
3. **Daftarkan di `src/mini-apps/entry-points.tsx`:**
   - Tambahkan `"<slug>": MiniAppWrapper` pada objek `miniAppEntryPoints`.
4. **Daftarkan di `src/mini-apps/registry.ts`:**
   - Tambahkan entri pada `miniAppsRaw` dengan `id`, `slug`, `name`, `description`, `category`, `icon`, `status: "implemented"`, `route: "/apps/<slug>"`, `entryPoint: "<slug>"`, dan opsional `authRequired: true` jika memerlukan login.
   - `validateMiniApps()` otomatis memvalidasi keunikan `id` & `slug`, dan `entry-points.tsx` otomatis memvalidasi bahwa `entryPoint` terdaftar.
5. **Otomatis Terintegrasi:**
   - Dashboard Overview (`/`), Katalog (`/apps`), Pencarian, Filter Kategori, Favorit, dan Route Dinamis (`/apps/<slug>`) otomatis membaca dari `registry.ts` tanpa perlu mengubah komponen navigasi atau halaman katalog.

---

## 3. Keamanan & Privasi MiniApp

- Jangan mengirim file atau data pengguna ke server eksternal tanpa persetujuan eksplisit.
- Jika `authRequired: true` disetel di registry, `/apps/[slug]/page.tsx` otomatis memverifikasi sesi Supabase di server dan mengarahkan tamu ke `/login?next=/apps/<slug>`.
- Selalu bersihkan `URL.createObjectURL` hanya saat item dihapus atau komponen unmount (jangan mencabut URL aktif saat state daftar berubah).
