-- =============================================================================
-- MIGRASI 021: Hardening mapping streaming AnimeHub
-- =============================================================================
-- Tujuan: unique key per (mal_id, source_id, episode_number), sentinel
-- episode 0, kolom status/match_score/last_error, unique YouTube mapping,
-- indeks trigram judul. Idempoten; aman dijalankan ulang.
-- =============================================================================

-- 1. Mapping sumber cadangan non-YouTube
alter table public.anime_streaming_source_mapping alter column catalog_id drop not null;
alter table public.anime_streaming_source_mapping alter column episode_number set default 0;
update public.anime_streaming_source_mapping set episode_number = 0 where episode_number is null;
alter table public.anime_streaming_source_mapping alter column episode_number set not null;

alter table public.anime_streaming_source_mapping
  add column if not exists status text not null default 'resolved';
alter table public.anime_streaming_source_mapping
  add column if not exists match_score numeric(4,3);
alter table public.anime_streaming_source_mapping
  add column if not exists last_error text;

do $$
begin
  begin
    alter table public.anime_streaming_source_mapping
      add constraint anime_streaming_source_mapping_status_check
      check (status in ('resolved','unavailable','ambiguous'));
  exception when duplicate_object then null;
  end;
end $$;

create unique index if not exists uq_anime_streaming_mapping_mal_source_ep
  on public.anime_streaming_source_mapping(mal_id, source_id, episode_number);
create index if not exists idx_anime_streaming_mapping_lookup
  on public.anime_streaming_source_mapping(mal_id, episode_number, status);

-- 2. Mapping YouTube resmi
alter table public.anime_youtube_mapping alter column catalog_id drop not null;
alter table public.anime_youtube_mapping alter column episode_number set default 0;
update public.anime_youtube_mapping set episode_number = 0 where episode_number is null;
alter table public.anime_youtube_mapping alter column episode_number set not null;

create unique index if not exists uq_anime_youtube_mapping_mal_channel_ep
  on public.anime_youtube_mapping(mal_id, channel, episode_number);

-- 3. Indeks pencarian judul (trigram)
create extension if not exists pg_trgm;
create index if not exists idx_anime_hub_catalog_title_trgm
  on public.anime_hub_catalog using gin (title_normalized gin_trgm_ops);

-- 4. Tegaskan RLS tetap aktif
alter table public.anime_streaming_source_mapping enable row level security;
alter table public.anime_streaming_source_mapping force row level security;
alter table public.anime_youtube_mapping enable row level security;
alter table public.anime_youtube_mapping force row level security;

insert into public.schema_migrations (version)
values ('20261228_021_anime_streaming_mapping_hardening')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
