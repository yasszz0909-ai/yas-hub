-- =============================================================================
-- MIGRASI: Data Pengguna AnimeHub (Siap Dijalankan Manual)
-- =============================================================================
-- Status: BELUM DIJALANKAN. Jalankan hanya setelah ditinjau dan disetujui.
--
-- Jalur aman:
--   1. Tinjau file ini bersama supabase/archive/anime-hub-user-data.proposed.sql.
--   2. Jalankan di Supabase SQL Editor atau dengan `psql "$DATABASE_URL" -f`.
--   3. Periksa tabel: public.anime_hub_watchlist, anime_hub_favorites,
--      anime_hub_history ada dan RLS aktif.
--
-- Catatan:
--   - Provider metadata: 'anilist' dan 'tenrai' (pengganti 'jikan').
--   - anime_id adalah ID dari provider tersebut. Untuk Tenrai, anime_id adalah
--     MAL id; untuk AniList, anime_id adalah AniList id.
--   - Semua tabel memakai RLS ketat: hanya role authenticated dan hanya baris
--     dengan auth.uid() = user_id.
--   - API /api/anime-hub/library memakai sesi pengguna, bukan service role.
--   - Semua perintah idempoten (IF NOT EXISTS / DROP POLICY IF EXISTS), jadi
--     aman dijalankan ulang.
-- =============================================================================

create table if not exists public.anime_hub_watchlist (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('anilist', 'tenrai')),
  anime_id integer not null check (anime_id > 0),
  title text not null check (char_length(trim(title)) between 1 and 300),
  cover_image text check (cover_image is null or (char_length(cover_image) <= 500 and cover_image like 'https://%')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, provider, anime_id)
);

create table if not exists public.anime_hub_favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('anilist', 'tenrai')),
  anime_id integer not null check (anime_id > 0),
  title text not null check (char_length(trim(title)) between 1 and 300),
  cover_image text check (cover_image is null or (char_length(cover_image) <= 500 and cover_image like 'https://%')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, provider, anime_id)
);

create table if not exists public.anime_hub_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null check (provider in ('anilist', 'tenrai')),
  anime_id integer not null check (anime_id > 0),
  title text not null check (char_length(trim(title)) between 1 and 300),
  cover_image text check (cover_image is null or (char_length(cover_image) <= 500 and cover_image like 'https://%')),
  episode_label text check (episode_label is null or char_length(episode_label) <= 120),
  position_seconds integer not null default 0 check (position_seconds >= 0),
  watched_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, provider, anime_id)
);

-- Ganti aturan provider lama (anilist, jikan) bila tabel sudah pernah dibuat.
alter table public.anime_hub_watchlist drop constraint if exists anime_hub_watchlist_provider_check;
alter table public.anime_hub_watchlist
  add constraint anime_hub_watchlist_provider_check check (provider in ('anilist', 'tenrai'));

alter table public.anime_hub_favorites drop constraint if exists anime_hub_favorites_provider_check;
alter table public.anime_hub_favorites
  add constraint anime_hub_favorites_provider_check check (provider in ('anilist', 'tenrai'));

alter table public.anime_hub_history drop constraint if exists anime_hub_history_provider_check;
alter table public.anime_hub_history
  add constraint anime_hub_history_provider_check check (provider in ('anilist', 'tenrai'));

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
