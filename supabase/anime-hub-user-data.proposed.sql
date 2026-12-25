-- =============================================================================
-- USULAN SCHEMA: Data Pengguna AnimeHub (BELUM DIJALANKAN)
-- =============================================================================
-- File ini HANYA usulan. JANGAN dijalankan otomatis dan JANGAN dipindahkan ke
-- supabase/migrations/ tanpa tinjauan dan izin eksplisit pemilik project.
-- Versi migrasi yang siap dipakai ada di
-- supabase/migrations/20261225_016_anime_hub_user_data.sql
--
-- Relasi:
--   auth.users(id) 1 --- N anime_hub_watchlist.user_id
--   auth.users(id) 1 --- N anime_hub_favorites.user_id
--   auth.users(id) 1 --- N anime_hub_history.user_id
--
-- Access control:
--   - Setiap tabel memakai ENABLE + FORCE ROW LEVEL SECURITY.
--   - Semua akses anon/public dicabut (REVOKE ALL), hanya role authenticated.
--   - Policy hanya mengizinkan auth.uid() = user_id untuk SELECT/INSERT/UPDATE/DELETE.
--   - Tidak ada bypass admin. API server (/api/anime-hub/library) tetap memakai
--     sesi pengguna (createClient server), bukan service role.
--
-- Catatan: anime_id adalah ID dari provider metadata (AniList id atau MAL id
-- untuk Tenrai), sehingga primary key gabungan memakai (user_id, provider,
-- anime_id). Provider yang diterima: 'anilist', 'tenrai', 'kitsu', 'tmdb'
-- (lihat migrasi 20261225_017_anime_hub_library_source.sql). Kolom
-- source_provider mencatat sumber metadata asal judul.
-- =============================================================================

create table if not exists public.anime_hub_watchlist (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('anilist', 'tenrai', 'kitsu', 'tmdb')),
  source_provider text not null default 'anilist' check (source_provider in ('anilist', 'tenrai', 'kitsu', 'tmdb')),
  anime_id integer not null check (anime_id > 0),
  title text not null check (char_length(trim(title)) between 1 and 300),
  cover_image text check (cover_image is null or (char_length(cover_image) <= 500 and cover_image like 'https://%')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, provider, anime_id)
);

create table if not exists public.anime_hub_favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('anilist', 'tenrai', 'kitsu', 'tmdb')),
  source_provider text not null default 'anilist' check (source_provider in ('anilist', 'tenrai', 'kitsu', 'tmdb')),
  anime_id integer not null check (anime_id > 0),
  title text not null check (char_length(trim(title)) between 1 and 300),
  cover_image text check (cover_image is null or (char_length(cover_image) <= 500 and cover_image like 'https://%')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, provider, anime_id)
);

create table if not exists public.anime_hub_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('anilist', 'tenrai', 'kitsu', 'tmdb')),
  source_provider text not null default 'anilist' check (source_provider in ('anilist', 'tenrai', 'kitsu', 'tmdb')),
  anime_id integer not null check (anime_id > 0),
  title text not null check (char_length(trim(title)) between 1 and 300),
  cover_image text check (cover_image is null or (char_length(cover_image) <= 500 and cover_image like 'https://%')),
  episode_label text check (episode_label is null or char_length(episode_label) <= 120),
  position_seconds integer not null default 0 check (position_seconds >= 0),
  watched_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, provider, anime_id)
);

alter table public.anime_hub_watchlist enable row level security;
alter table public.anime_hub_watchlist force row level security;
alter table public.anime_hub_favorites enable row level security;
alter table public.anime_hub_favorites force row level security;
alter table public.anime_hub_history enable row level security;
alter table public.anime_hub_history force row level security;

revoke all on table public.anime_hub_watchlist from public, anon, authenticated;
revoke all on table public.anime_hub_favorites from public, anon, authenticated;
revoke all on table public.anime_hub_history from public, anon, authenticated;

grant select, insert, update, delete on table public.anime_hub_watchlist to authenticated;
grant select, insert, update, delete on table public.anime_hub_favorites to authenticated;
grant select, insert, update, delete on table public.anime_hub_history to authenticated;

drop policy if exists "Users read own anime hub watchlist" on public.anime_hub_watchlist;
create policy "Users read own anime hub watchlist"
  on public.anime_hub_watchlist for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own anime hub watchlist" on public.anime_hub_watchlist;
create policy "Users insert own anime hub watchlist"
  on public.anime_hub_watchlist for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own anime hub watchlist" on public.anime_hub_watchlist;
create policy "Users update own anime hub watchlist"
  on public.anime_hub_watchlist for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own anime hub watchlist" on public.anime_hub_watchlist;
create policy "Users delete own anime hub watchlist"
  on public.anime_hub_watchlist for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own anime hub favorites" on public.anime_hub_favorites;
create policy "Users read own anime hub favorites"
  on public.anime_hub_favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own anime hub favorites" on public.anime_hub_favorites;
create policy "Users insert own anime hub favorites"
  on public.anime_hub_favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own anime hub favorites" on public.anime_hub_favorites;
create policy "Users update own anime hub favorites"
  on public.anime_hub_favorites for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own anime hub favorites" on public.anime_hub_favorites;
create policy "Users delete own anime hub favorites"
  on public.anime_hub_favorites for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own anime hub history" on public.anime_hub_history;
create policy "Users read own anime hub history"
  on public.anime_hub_history for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own anime hub history" on public.anime_hub_history;
create policy "Users insert own anime hub history"
  on public.anime_hub_history for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own anime hub history" on public.anime_hub_history;
create policy "Users update own anime hub history"
  on public.anime_hub_history for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own anime hub history" on public.anime_hub_history;
create policy "Users delete own anime hub history"
  on public.anime_hub_history for delete
  to authenticated
  using (auth.uid() = user_id);
