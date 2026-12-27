-- =============================================================================
-- MIGRASI 022: Baca publik (anon) tabel katalog AnimeHub
-- =============================================================================
-- Tujuan: pengunjung anonim bisa membaca katalog, mapping YouTube, dan
-- mapping sumber cadangan. Watchlist tetap privat; anon tanpa hak tulis.
-- Idempoten.
-- =============================================================================

-- anime_hub_catalog
revoke all on table public.anime_hub_catalog from anon;
grant select on table public.anime_hub_catalog to anon;
drop policy if exists "Anon can view anime catalog" on public.anime_hub_catalog;
create policy "Anon can view anime catalog"
  on public.anime_hub_catalog for select
  to anon
  using (true);

-- anime_youtube_mapping
revoke all on table public.anime_youtube_mapping from anon;
grant select on table public.anime_youtube_mapping to anon;
drop policy if exists "Anon can view youtube mapping" on public.anime_youtube_mapping;
create policy "Anon can view youtube mapping"
  on public.anime_youtube_mapping for select
  to anon
  using (true);

-- anime_streaming_source_mapping
revoke all on table public.anime_streaming_source_mapping from anon;
grant select on table public.anime_streaming_source_mapping to anon;
drop policy if exists "Anon can view streaming source mapping" on public.anime_streaming_source_mapping;
create policy "Anon can view streaming source mapping"
  on public.anime_streaming_source_mapping for select
  to anon
  using (true);

-- Watchlist tetap privat untuk pemilik data (authenticated), tanpa akses anon.
revoke all on table public.anime_hub_watchlist from anon;

alter table public.anime_hub_catalog enable row level security;
alter table public.anime_hub_catalog force row level security;
alter table public.anime_youtube_mapping enable row level security;
alter table public.anime_youtube_mapping force row level security;
alter table public.anime_streaming_source_mapping enable row level security;
alter table public.anime_streaming_source_mapping force row level security;
alter table public.anime_hub_watchlist enable row level security;
alter table public.anime_hub_watchlist force row level security;

insert into public.schema_migrations (version)
values ('20261229_022_anime_hub_public_read')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
