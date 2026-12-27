-- =============================================================================
-- MIGRASI 027: Hapus menyeluruh AnimeHub
-- =============================================================================
-- Menghapus semua tabel, data, policy, index, dan sequence AnimeHub.
-- Tindakan ini permanen. Jalankan hanya setelah kode AnimeHub dihapus.
-- Idempoten; aman dijalankan ulang.
-- =============================================================================

-- Katalog dan mapping sumber
drop table if exists public.anime_event cascade;
drop table if exists public.anime_episode_notification cascade;
drop table if exists public.anime_review cascade;
drop table if exists public.anime_youtube_sync_candidate cascade;
drop table if exists public.anime_source_inventory cascade;
drop table if exists public.anime_catalog_sync_state cascade;
drop table if exists public.anime_hub_watchlist cascade;
drop table if exists public.anime_source_check cascade;
drop table if exists public.anime_streaming_source_mapping cascade;
drop table if exists public.anime_youtube_mapping cascade;
drop table if exists public.anime_hub_catalog cascade;

-- Sisa tabel AnimeHub generasi sebelumnya (bila masih ada)
drop table if exists public.anime_hub_favorites cascade;
drop table if exists public.anime_hub_history cascade;
drop table if exists public.anime_source_checks cascade;
drop table if exists public.anime_source_check_history cascade;
drop table if exists public.anime_stream_probe cascade;
drop table if exists public.anime_source_blocks cascade;

-- Hapus catatan riwayat migrasi AnimeHub agar bersih total.
delete from public.schema_migrations
where version like '%anime%';

notify pgrst, 'reload schema';
