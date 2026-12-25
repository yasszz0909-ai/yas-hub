-- =============================================================================
-- MIGRASI 017: Sumber Metadata dan Status Tonton AnimeHub
-- =============================================================================
-- Status: SIAP DIJALANKAN MANUAL. Jalankan di Supabase SQL Editor.
-- Prasyarat: 20261225_016_anime_hub_user_data.sql sudah dijalankan.
--
-- Isi:
--   1. Tabel schema_migrations (catatan migrasi yang sudah terpasang).
--   2. Aturan provider diperluas dari 2 menjadi 4 nilai: anilist, tenrai,
--      kitsu, tmdb. Alasan: aplikasi punya 4 provider metadata, dan penyimpanan
--      judul dari kitsu/tmdb sebelumnya ditolak database (kode 23514).
--   3. Kolom source_provider: mencatat sumber metadata asal suatu judul.
--      Kunci unik tetap (user_id, provider, anime_id).
--   4. Kolom status dan episodes_watched pada watchlist:
--      status: planned | watching | completed | dropped.
--
-- Semua perintah idempoten (IF NOT EXISTS / IF EXISTS), aman dijalankan ulang.
-- =============================================================================

-- 1. Catatan migrasi ------------------------------------------------------------
create table if not exists public.schema_migrations (
  version text primary key,
  applied_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Catat migrasi yang sudah ada. Baris yang tidak terpasang cukup diabaikan.
insert into public.schema_migrations (version)
values
  ('20261218_001_announcements'),
  ('20261218_002_user_miniapp_status'),
  ('20261218_003_user_permissions'),
  ('20261218_004_miniapp_versions'),
  ('20261218_005_audit_log_retention'),
  ('20261218_006_analytics_events'),
  ('20261218_007_user_preferences_and_layouts'),
  ('20261218_008_developer_system'),
  ('20261218_009_notifications'),
  ('20261218_010_cloud_sync'),
  ('20261218_011_stories'),
  ('20261218_012_private_chat'),
  ('20261218_013_monitoring_errors'),
  ('20261219_014_feedback_bug_reports_story_reports'),
  ('20261221_015_stories_neon'),
  ('20261225_016_anime_hub_user_data'),
  ('20261225_017_anime_hub_library_source')
on conflict (version) do nothing;

-- Tabel catatan migrasi tidak dibuka ke publik. Hanya pemilik/role internal.
alter table public.schema_migrations enable row level security;
revoke all on table public.schema_migrations from public, anon, authenticated;

-- 2. Sumber metadata per baris ------------------------------------------------
alter table public.anime_hub_watchlist add column if not exists source_provider text;
alter table public.anime_hub_favorites add column if not exists source_provider text;
alter table public.anime_hub_history add column if not exists source_provider text;

-- Baris lama dianggap berasal dari provider penyimpanannya.
update public.anime_hub_watchlist set source_provider = provider where source_provider is null;
update public.anime_hub_favorites set source_provider = provider where source_provider is null;
update public.anime_hub_history set source_provider = provider where source_provider is null;

alter table public.anime_hub_watchlist alter column source_provider set default 'anilist';
alter table public.anime_hub_favorites alter column source_provider set default 'anilist';
alter table public.anime_hub_history alter column source_provider set default 'anilist';

alter table public.anime_hub_watchlist alter column source_provider set not null;
alter table public.anime_hub_favorites alter column source_provider set not null;
alter table public.anime_hub_history alter column source_provider set not null;

alter table public.anime_hub_watchlist drop constraint if exists anime_hub_watchlist_source_provider_check;
alter table public.anime_hub_watchlist
  add constraint anime_hub_watchlist_source_provider_check
  check (source_provider in ('anilist', 'tenrai', 'kitsu', 'tmdb'));

alter table public.anime_hub_favorites drop constraint if exists anime_hub_favorites_source_provider_check;
alter table public.anime_hub_favorites
  add constraint anime_hub_favorites_source_provider_check
  check (source_provider in ('anilist', 'tenrai', 'kitsu', 'tmdb'));

alter table public.anime_hub_history drop constraint if exists anime_hub_history_source_provider_check;
alter table public.anime_hub_history
  add constraint anime_hub_history_source_provider_check
  check (source_provider in ('anilist', 'tenrai', 'kitsu', 'tmdb'));

-- 3. Aturan provider empat nilai ---------------------------------------------
alter table public.anime_hub_watchlist drop constraint if exists anime_hub_watchlist_provider_check;
alter table public.anime_hub_watchlist
  add constraint anime_hub_watchlist_provider_check
  check (provider in ('anilist', 'tenrai', 'kitsu', 'tmdb'));

alter table public.anime_hub_favorites drop constraint if exists anime_hub_favorites_provider_check;
alter table public.anime_hub_favorites
  add constraint anime_hub_favorites_provider_check
  check (provider in ('anilist', 'tenrai', 'kitsu', 'tmdb'));

alter table public.anime_hub_history drop constraint if exists anime_hub_history_provider_check;
alter table public.anime_hub_history
  add constraint anime_hub_history_provider_check
  check (provider in ('anilist', 'tenrai', 'kitsu', 'tmdb'));

-- 4. Status tonton pada watchlist --------------------------------------------
alter table public.anime_hub_watchlist add column if not exists status text not null default 'planned';
alter table public.anime_hub_watchlist add column if not exists episodes_watched integer not null default 0;

alter table public.anime_hub_watchlist drop constraint if exists anime_hub_watchlist_status_check;
alter table public.anime_hub_watchlist
  add constraint anime_hub_watchlist_status_check
  check (status in ('planned', 'watching', 'completed', 'dropped'));

alter table public.anime_hub_watchlist drop constraint if exists anime_hub_watchlist_episodes_watched_check;
alter table public.anime_hub_watchlist
  add constraint anime_hub_watchlist_episodes_watched_check
  check (episodes_watched >= 0);

-- 5. Muat ulang cache skema Data API -----------------------------------------
notify pgrst, 'reload schema';
