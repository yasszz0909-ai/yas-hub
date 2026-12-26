-- =============================================================================
-- MIGRASI 019: Hapus Semua Tabel AnimeHub
-- =============================================================================
-- Status: SIAP DIJALANKAN MANUAL oleh pengguna di Supabase SQL Editor.
-- Tujuan: bersihkan tabel AnimeHub setelah kode dihapus dari aplikasi.
-- Semua perintah idempoten (IF EXISTS), aman dijalankan ulang.
-- =============================================================================

-- Tabel data pengguna AnimeHub
drop table if exists public.anime_hub_watchlist cascade;
drop table if exists public.anime_hub_favorites cascade;
drop table if exists public.anime_hub_history cascade;

-- Tabel runtime pemantauan sumber/streaming AnimeHub
drop table if exists public.anime_source_checks cascade;
drop table if exists public.anime_source_check_history cascade;
drop table if exists public.anime_stream_probe cascade;
drop table if exists public.anime_source_blocks cascade;

notify pgrst, 'reload schema';