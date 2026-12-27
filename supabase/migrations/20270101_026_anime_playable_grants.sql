-- =============================================================================
-- MIGRASI 026: Hak tulis service_role untuk AnimeHub playable-first
-- =============================================================================
-- Migrasi 025 mencabut hak anon/authenticated, tetapi service_role memerlukan
-- GRANT tabel eksplisit untuk menulis inventaris, cursor, dan katalog.
-- Role service_role tetap mem-bypass RLS; tidak ada akses yang diberikan ke
-- anon/authenticated. Idempoten dan aman dijalankan ulang.
-- =============================================================================

grant select, insert, update, delete
  on table public.anime_source_inventory
  to service_role;

grant usage, select
  on sequence public.anime_source_inventory_id_seq
  to service_role;

grant select, insert, update, delete
  on table public.anime_catalog_sync_state
  to service_role;

-- Pastikan pipeline backfill juga bisa memperbarui katalog dan mapping yang
-- sudah ada. Ini hanya untuk role server tepercaya (service_role).
grant select, insert, update, delete
  on table public.anime_hub_catalog
  to service_role;

grant select, insert, update, delete
  on table public.anime_streaming_source_mapping
  to service_role;

grant select, insert, update, delete
  on table public.anime_youtube_mapping
  to service_role;

insert into public.schema_migrations (version)
values ('20270101_026_anime_playable_grants')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
