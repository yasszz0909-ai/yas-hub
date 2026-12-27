# Project memory

## Status

- AnimeHub lama sudah dihapus seluruhnya dari kode dan repositori pada 27 Des 2026; database perlu dijalankan migrasi `20270101_027_drop_animehub.sql` satu kali.
- AnimeHub baru akan dibangun dari nol dengan sumber streaming lama tanpa YouTube. Jangan memakai ulang kode atau data AnimeHub lama; desain baru belum ditetapkan.

## Project

- Yas-Hub adalah platform MultiApp & MiniApp berbasis Next.js 16, React 19, TypeScript, Tailwind CSS v4, dan Supabase.
- MiniApp dikelola lewat registry dan manifest di `src/mini-apps/`.
- Pengguna berkomunikasi dalam bahasa Indonesia.

## Constraints

- Jangan commit, push, atau deploy kecuali diminta.
- Jangan menjalankan SQL/migrasi ke database; cukup siapkan file migrasi.
- Jangan mengubah OAuth/Auth/RLS/Supabase security tanpa persetujuan.
- Jangan mengklaim fitur berhasil tanpa bukti uji nyata.
- Jangan menaruh kunci API di file atau balasan.
