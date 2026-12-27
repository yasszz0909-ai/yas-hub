-- =============================================================================
-- MIGRASI 023: Dukungan sinkronisasi YouTube & dashboard kesehatan sumber
-- =============================================================================
-- Jangan edit 021/022. Migrasi ini menambah kolom pendukung sinkron YouTube
-- dan tabel kandidat video yang belum cocok (untuk ditinjau admin).
-- Idempoten; aman dijalankan ulang.
-- =============================================================================

-- 1. Kolom pendukung sinkron YouTube
alter table public.anime_youtube_mapping
  add column if not exists status text not null default 'resolved';
alter table public.anime_youtube_mapping
  add column if not exists match_score numeric(4,3);
alter table public.anime_youtube_mapping
  add column if not exists video_title text;
alter table public.anime_youtube_mapping
  add column if not exists channel_id text;
alter table public.anime_youtube_mapping
  add column if not exists published_at timestamp with time zone;

do $$
begin
  begin
    alter table public.anime_youtube_mapping
      add constraint anime_youtube_mapping_status_check
      check (status in ('resolved','pending','rejected'));
  exception when duplicate_object then null;
  end;
end $$;

create index if not exists idx_anime_youtube_mapping_status
  on public.anime_youtube_mapping(channel, status);

-- 2. Kandidat video YouTube yang belum cocok (tinjauan admin)
create table if not exists public.anime_youtube_sync_candidate (
  id uuid default gen_random_uuid() primary key,
  channel text not null check (channel in ('muse_id','ani_one_id')),
  video_id text not null,
  video_title text not null,
  reason text not null default 'no_confident_match',
  reviewed boolean not null default false,
  created_at timestamp with time zone not null default now(),
  unique (channel, video_id)
);

alter table public.anime_youtube_sync_candidate enable row level security;
alter table public.anime_youtube_sync_candidate force row level security;
revoke all on table public.anime_youtube_sync_candidate from public, anon, authenticated;

create index if not exists idx_anime_youtube_sync_candidate_channel
  on public.anime_youtube_sync_candidate(channel, created_at desc);

-- 3. Indeks query dashboard kesehatan sumber (24 jam & 7 hari)
create index if not exists idx_anime_source_check_source_checked
  on public.anime_source_check(source_id, checked_at desc);

-- 4. Tegaskan RLS tetap aktif
alter table public.anime_youtube_mapping enable row level security;
alter table public.anime_youtube_mapping force row level security;
alter table public.anime_hub_catalog enable row level security;
alter table public.anime_hub_catalog force row level security;
alter table public.anime_streaming_source_mapping enable row level security;
alter table public.anime_streaming_source_mapping force row level security;
alter table public.anime_source_check enable row level security;
alter table public.anime_source_check force row level security;
alter table public.anime_hub_watchlist enable row level security;
alter table public.anime_hub_watchlist force row level security;

insert into public.schema_migrations (version)
values ('20261230_023_anime_youtube_sync')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
