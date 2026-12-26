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
create table if not exists public.anime_hub_catalog (
  id uuid default gen_random_uuid() primary key
);

alter table public.anime_hub_catalog
  add column if not exists mal_id integer;

alter table public.anime_hub_catalog
  add column if not exists title_romaji text;

alter table public.anime_hub_catalog
  add column if not exists title_english text;

alter table public.anime_hub_catalog
  add column if not exists title_indonesian text;

alter table public.anime_hub_catalog
  add column if not exists title_normalized text;

alter table public.anime_hub_catalog
  add column if not exists synopsis text;

alter table public.anime_hub_catalog
  add column if not exists episodes integer;

alter table public.anime_hub_catalog
  add column if not exists status text;

alter table public.anime_hub_catalog
  add column if not exists season text;

alter table public.anime_hub_catalog
  add column if not exists year integer;

alter table public.anime_hub_catalog
  add column if not exists score numeric(3,2);

alter table public.anime_hub_catalog
  add column if not exists poster_url text;

alter table public.anime_hub_catalog
  add column if not exists poster_url_small text;

alter table public.anime_hub_catalog
  add column if not exists poster_url_large text;

alter table public.anime_hub_catalog
  add column if not exists genres text[];

alter table public.anime_hub_catalog
  add column if not exists studios text[];

alter table public.anime_hub_catalog
  add column if not exists source text default 'jikan';

alter table public.anime_hub_catalog
  add column if not exists fetched_at timestamp with time zone default now();

alter table public.anime_hub_catalog
  add column if not exists updated_at timestamp with time zone default now();

-- Set nilai default untuk baris yang sudah ada (jika ada)
update public.anime_hub_catalog
  set mal_id = 0
  where mal_id is null;

update public.anime_hub_catalog
  set title_romaji = ''
  where title_romaji is null;

update public.anime_hub_catalog
  set source = 'jikan'
  where source is null;

-- Terapkan NOT NULL setelah data diisi
alter table public.anime_hub_catalog
  alter column mal_id set not null;

alter table public.anime_hub_catalog
  alter column title_romaji set not null;

alter table public.anime_hub_catalog
  alter column source set not null;

-- Constraint unique pada mal_id
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.anime_hub_catalog'::regclass
      and conname = 'anime_hub_catalog_mal_id_key'
  ) then
    alter table public.anime_hub_catalog
      add constraint anime_hub_catalog_mal_id_key unique (mal_id);
  end if;
end $$;

-- Constraint check mal_id > 0
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.anime_hub_catalog'::regclass
      and conname = 'anime_hub_catalog_mal_id_check'
  ) then
    alter table public.anime_hub_catalog
      add constraint anime_hub_catalog_mal_id_check check (mal_id > 0);
  end if;
end $$;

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
create table if not exists public.anime_youtube_mapping (
  id uuid default gen_random_uuid() primary key,
  catalog_id uuid not null references public.anime_hub_catalog(id) on delete cascade,
  mal_id integer not null,
  channel text not null check (channel in ('muse_id','ani_one_id')),
  playlist_id text,
  video_id text,
  episode_number integer,
  is_official boolean default true,
  verified_at timestamp with time zone default now()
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
create table if not exists public.anime_streaming_source_mapping (
  id uuid default gen_random_uuid() primary key,
  catalog_id uuid not null references public.anime_hub_catalog(id) on delete cascade,
  mal_id integer not null,
  source_id text not null,
  source_title text not null,
  source_slug text not null,
  episode_number integer,
  checked_at timestamp with time zone default now()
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
create table if not exists public.anime_source_check (
  id uuid default gen_random_uuid() primary key,
  source_id text not null,
  check_type text not null check (check_type in ('search','detail','episode')),
  query text not null,
  status text not null check (status in ('ok','empty','timeout','error')),
  response_time_ms integer,
  checked_at timestamp with time zone default now()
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
create table if not exists public.anime_hub_watchlist (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mal_id integer not null,
  status text default 'watching' check (status in ('watching','completed','dropped','plan_to_watch')),
  current_episode integer default 0 check (current_episode >= 0),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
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
