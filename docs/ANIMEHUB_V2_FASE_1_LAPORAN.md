# Laporan Fase 1 AnimeHub v2

Tanggal: 2026-12-27
Status: **kode selesai, pilot data belum dapat dijalankan**

## Ringkasan

Seluruh bagian kode Fase 1 sudah ada: schema, adapter, verifikasi, gerbang
publikasi, tick tanpa CRON, API baca, MiniApp, seed lokal, dan pengujian.
Pilot 50-100 judul belum dapat dijalankan karena environment Supabase belum
tersedia di mesin pengembangan ini. Karena itu laporan ini belum memuat angka
pilot yang sebenarnya.

## Gerbang teknis

| Pemeriksaan | Hasil |
| --- | --- |
| `npx tsc --noEmit` | Lulus |
| `npm test` | 61 tes lulus, 0 gagal |
| `npx eslint .` | 0 error; 10 warning lama di luar AnimeHub |
| `npm run build` | Lulus |
| Registry MiniApp | 5 manifest valid |
| Rute `/apps/anime-hub` | 200; UI kosong tampil normal |
| Probe sumber langsung | 25 item halaman, detail 12 episode, 1 stream MP4 |
| Akses tabel dari role publik | Dicabut; hanya `service_role` |
| Nama/URL sumber di UI dan rute pemutar | Tidak ada |

## Gerbang pilot yang belum terpenuhi

| Gerbang | Status |
| --- | --- |
| 50-100 judul pilot punya metadata lengkap dan semua episodenya terverifikasi | Belum dijalankan |
| Coming soon tidak punya tautan pemutar dengan data nyata | Belum diuji live |
| Episode ongoing yang gagal menutup akses putar judul | Baru diuji lewat unit test |
| Tick tidak berjalan ganda pada dua permintaan bersamaan | Lease sudah ada; belum diuji live |
| Jumlah judul, episode, stream, dan kegagalan pilot | 0 data (belum dijalankan) |

## Bukti data pilot

Belum ada. Database belum dapat diakses dari lingkungan ini untuk menjalankan
seed. Angka judul, episode, stream, dan kegagalan harus diisi setelah pilot
dijalankan; jangan diisi dengan perkiraan.

## Langkah membuka blocker

1. Jalankan `supabase/migrations/20270102_028_animehub_v2.sql` di SQL Editor.
2. Sediakan kredensial Supabase di `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`.
3. Jalankan pilot:
   `npm run seed:animehub -- --target=50`.
4. Buat angka pilot dari database nyata:
   `npm run report:animehub -- --target=50 --write docs/ANIMEHUB_V2_FASE_1_PILOT.md`.
5. Periksa `/apps/anime-hub`, lalu uji pemutar dan pembaruan stream.
6. Setelah laporan pilot bersih, ubah
   `src/mini-apps/anime-hub/manifest.json` dari `"hidden"` menjadi `"active"` dan
   jalankan `npm run registry:generate`.

MiniApp sengaja tetap `hidden` sampai pilot lulus agar katalog kosong tidak
tampil sebagai rilis publik.
