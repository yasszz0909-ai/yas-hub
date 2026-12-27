-- =============================================================================
-- MIGRASI 024: Pustaka awan, ulasan aman, notifikasi episode, dan event
-- =============================================================================
-- Melengkapi AnimeHub 2.0 tanpa mengganti tabel inti. Idempoten dan aman
-- dijalankan ulang. Watchlist lama otomatis menjadi pustaka pengguna.
-- =============================================================================

-- 1. Perluas watchlist menjadi pustaka pribadi
alter table public.anime_hub_watchlist
  add column if not exists score numeric(3,1) check (score is null or (score >= 0 and score <= 10));
alter table public.anime_hub_watchlist
  add column if not exists is_favorite boolean not null default false;
alter table public.anime_hub_watchlist
  add column if not exists last_watched_at timestamp with time zone;

-- Sebelumnya hanya INSERT/SELECT/DELETE yang diberikan. Route PATCH sudah ada,
-- jadi kebijakan UPDATE ini menutup celah yang membuat perubahan belum tersimpan.
grant update on table public.anime_hub_watchlist to authenticated;

drop policy if exists "Users can update own watchlist" on public.anime_hub_watchlist;
create policy "Users can update own watchlist"
  on public.anime_hub_watchlist for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.anime_hub_watchlist enable row level security;
alter table public.anime_hub_watchlist force row level security;

create index if not exists idx_anime_hub_watchlist_user_status
  on public.anime_hub_watchlist(user_id, status, updated_at desc);
create index if not exists idx_anime_hub_watchlist_user_favorite
  on public.anime_hub_watchlist(user_id, is_favorite)
  where is_favorite = true;

-- 2. Ulasan anime (satu ulasan per pengguna per judul)
create table if not exists public.anime_review (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mal_id integer not null check (mal_id > 0),
  rating smallint not null check (rating between 1 and 10),
  body text not null default '' check (char_length(body) <= 1000),
  is_spoiler boolean not null default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique (user_id, mal_id)
);

alter table public.anime_review enable row level security;
alter table public.anime_review force row level security;

revoke all on table public.anime_review from public, anon, authenticated;
grant select on table public.anime_review to anon, authenticated;
grant insert, update, delete on table public.anime_review to authenticated;

drop policy if exists "Anyone can read safe anime reviews" on public.anime_review;
create policy "Anyone can read safe anime reviews"
  on public.anime_review for select
  to anon, authenticated
  using (true);

drop policy if exists "Users insert own anime reviews" on public.anime_review;
create policy "Users insert own anime reviews"
  on public.anime_review for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own anime reviews" on public.anime_review;
create policy "Users update own anime reviews"
  on public.anime_review for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own anime reviews" on public.anime_review;
create policy "Users delete own anime reviews"
  on public.anime_review for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_anime_review_mal_updated
  on public.anime_review(mal_id, updated_at desc);
create index if not exists idx_anime_review_user
  on public.anime_review(user_id);

-- 3. Log notifikasi episode agar satu episode tidak diberitahukan berulang
create table if not exists public.anime_episode_notification (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mal_id integer not null check (mal_id > 0),
  episode integer not null check (episode > 0),
  created_at timestamp with time zone not null default now(),
  unique (user_id, mal_id, episode)
);

alter table public.anime_episode_notification enable row level security;
alter table public.anime_episode_notification force row level security;

-- Hanya service role yang menulis log; pengguna tidak perlu membaca tabel ini.
revoke all on table public.anime_episode_notification from public, anon, authenticated;

create index if not exists idx_anime_episode_notification_user
  on public.anime_episode_notification(user_id, created_at desc);

-- 4. Event analitik AnimeHub (tanpa menyimpan teks pencarian mentah)
create table if not exists public.anime_event (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in (
    'catalog_view', 'search', 'detail_view', 'play', 'library_add',
    'library_update', 'library_remove', 'bookmark', 'review_submit',
    'recommendation_impression'
  )),
  mal_id integer check (mal_id is null or mal_id > 0),
  episode integer check (episode is null or episode > 0),
  source text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamp with time zone not null default now()
);

alter table public.anime_event enable row level security;
alter table public.anime_event force row level security;

revoke all on table public.anime_event from public, anon, authenticated;
grant insert on table public.anime_event to anon, authenticated;

drop policy if exists "Anyone can record anime events" on public.anime_event;
create policy "Anyone can record anime events"
  on public.anime_event for insert
  to anon, authenticated
  with check (user_id is null or auth.uid() = user_id);

create index if not exists idx_anime_event_type_created
  on public.anime_event(event_type, created_at desc);
create index if not exists idx_anime_event_mal
  on public.anime_event(mal_id, created_at desc)
  where mal_id is not null;

insert into public.schema_migrations (version)
values ('20261231_024_anime_library_community')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
