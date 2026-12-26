-- =============================================================================
-- MIGRASI 020: Tabel AnimeHub
-- =============================================================================
-- Status: SIAP DIJALANKAN MANUAL oleh pengguna di Supabase SQL Editor.
-- Tujuan: menyimpan katalog metadata, pemetaan YouTube, pemetaan sumber
-- streaming, pemantauan sumber, dan watchlist AnimeHub.
-- Semua perintah idempoten, aman dijalankan ulang.
-- =============================================================================

-- =============================================================================
-- 1. Tabel katalog metadata anime
-- =============================================================================
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'anime_hub_catalog'
  ) then
    drop table if exists public.anime_hub_catalog cascade;
  end if;
end $$;

create table public.anime_hub_catalog (
  id uuid default gen_random_uuid() primary key,
  mal_id integer not null unique check (mal_id > 0),
  title_romaji text not null default '',
  title_english text,
  title_indonesian text,
  title_normalized text,
  synopsis text,
  episodes integer,
  status text,
  season text,
  year integer,
  score numeric(3,2),
  poster_url text,
  poster_url_small text,
  poster_url_large text,
  genres text[],
  studios text[],
  source text not null default 'jikan',
  fetched_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

alter table public.anime_hub_catalog enable row level security;
alter table public.anime_hub_catalog force row level security;

revoke all on table public.anime_hub_catalog from public, anon, authenticated;
grant select on table public.anime_hub_catalog to authenticated;

drop policy if exists "Authenticated users can view catalog" on public.anime_hub_catalog;
create policy "Authenticated users can view catalog"
  on public.anime_hub_catalog for select
  to authenticated
  using (true);

create index if not exists idx_anime_hub_catalog_mal_id on public.anime_hub_catalog(mal_id);
create index if not exists idx_anime_hub_catalog_title_normalized on public.anime_hub_catalog(title_normalized);
create index if not exists idx_anime_hub_catalog_source on public.anime_hub_catalog(source);

-- =============================================================================
-- 2. Tabel pemetaan YouTube resmi (Muse Indonesia, Ani-One Indonesia)
-- =============================================================================
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'anime_youtube_mapping'
  ) then
    drop table if exists public.anime_youtube_mapping cascade;
  end if;
end $$;

create table public.anime_youtube_mapping (
  id uuid default gen_random_uuid() primary key,
  catalog_id uuid not null references public.anime_hub_catalog(id) on delete cascade,
  mal_id integer not null,
  channel text not null check (channel in ('muse_id','ani_one_id')),
  playlist_id text,
  video_id text,
  episode_number integer,
  is_official boolean default true,
  verified_at timestamp with time zone default now() not null,
  unique (catalog_id, channel, episode_number)
);

alter table public.anime_youtube_mapping enable row level security;
alter table public.anime_youtube_mapping force row level security;

revoke all on table public.anime_youtube_mapping from public, anon, authenticated;
grant select on table public.anime_youtube_mapping to authenticated;

drop policy if exists "Authenticated users can view youtube mapping" on public.anime_youtube_mapping;
create policy "Authenticated users can view youtube mapping"
  on public.anime_youtube_mapping for select
  to authenticated
  using (true);

create index if not exists idx_anime_youtube_mapping_catalog_id on public.anime_youtube_mapping(catalog_id);
create index if not exists idx_anime_youtube_mapping_mal_id on public.anime_youtube_mapping(mal_id);
create index if not exists idx_anime_youtube_mapping_channel on public.anime_youtube_mapping(channel);

-- =============================================================================
-- 3. Tabel pemetaan sumber streaming non-YouTube (cadangan)
-- =============================================================================
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'anime_streaming_source_mapping'
  ) then
    drop table if exists public.anime_streaming_source_mapping cascade;
  end if;
end $$;

create table public.anime_streaming_source_mapping (
  id uuid default gen_random_uuid() primary key,
  catalog_id uuid not null references public.anime_hub_catalog(id) on delete cascade,
  mal_id integer not null,
  source_id text not null,
  source_title text not null,
  source_slug text not null,
  episode_number integer,
  checked_at timestamp with time zone default now() not null,
  unique (catalog_id, source_id, episode_number)
);

alter table public.anime_streaming_source_mapping enable row level security;
alter table public.anime_streaming_source_mapping force row level security;

revoke all on table public.anime_streaming_source_mapping from public, anon, authenticated;
grant select on table public.anime_streaming_source_mapping to authenticated;

drop policy if exists "Authenticated users can view streaming source mapping" on public.anime_streaming_source_mapping;
create policy "Authenticated users can view streaming source mapping"
  on public.anime_streaming_source_mapping for select
  to authenticated
  using (true);

create index if not exists idx_anime_streaming_source_mapping_catalog_id on public.anime_streaming_source_mapping(catalog_id);
create index if not exists idx_anime_streaming_source_mapping_mal_id on public.anime_streaming_source_mapping(mal_id);
create index if not exists idx_anime_streaming_source_mapping_source on public.anime_streaming_source_mapping(source_id, checked_at desc);

-- =============================================================================
-- 4. Tabel pemantauan ketersediaan sumber streaming
-- =============================================================================
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'anime_source_check'
  ) then
    drop table if exists public.anime_source_check cascade;
  end if;
end $$;

create table public.anime_source_check (
  id uuid default gen_random_uuid() primary key,
  source_id text not null,
  check_type text not null check (check_type in ('search','detail','episode')),
  query text not null,
  status text not null check (status in ('ok','empty','timeout','error')),
  response_time_ms integer,
  checked_at timestamp with time zone default now() not null
);

alter table public.anime_source_check enable row level security;
alter table public.anime_source_check force row level security;

revoke all on table public.anime_source_check from public, anon, authenticated;
grant select on table public.anime_source_check to authenticated;

drop policy if exists "Authenticated users can view source check" on public.anime_source_check;
create policy "Authenticated users can view source check"
  on public.anime_source_check for select
  to authenticated
  using (true);

create index if not exists idx_anime_source_check_source on public.anime_source_check(source_id, checked_at desc);

-- =============================================================================
-- 5. Tabel watchlist anime (hanya untuk pengguna login)
-- =============================================================================
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'anime_hub_watchlist'
  ) then
    drop table if exists public.anime_hub_watchlist cascade;
  end if;
end $$;

create table public.anime_hub_watchlist (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mal_id integer not null,
  status text default 'watching' check (status in ('watching','completed','dropped','plan_to_watch')),
  current_episode integer default 0 check (current_episode >= 0),
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  unique (user_id, mal_id)
);

alter table public.anime_hub_watchlist enable row level security;
alter table public.anime_hub_watchlist force row level security;

revoke all on table public.anime_hub_watchlist from public, anon, authenticated;
grant select, insert, delete on table public.anime_hub_watchlist to authenticated;

drop policy if exists "Users can view own watchlist" on public.anime_hub_watchlist;
create policy "Users can view own watchlist"
  on public.anime_hub_watchlist for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own watchlist" on public.anime_hub_watchlist;
create policy "Users can insert own watchlist"
  on public.anime_hub_watchlist for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own watchlist" on public.anime_hub_watchlist;
create policy "Users can delete own watchlist"
  on public.anime_hub_watchlist for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_anime_hub_watchlist_user_id on public.anime_hub_watchlist(user_id);
create index if not exists idx_anime_hub_watchlist_mal_id on public.anime_hub_watchlist(mal_id);
create index if not exists idx_anime_hub_watchlist_user_created on public.anime_hub_watchlist(user_id, created_at desc);

-- =============================================================================
-- Catat migrasi
-- =============================================================================
insert into public.schema_migrations (version)
values ('20261227_020_anime_hub')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
