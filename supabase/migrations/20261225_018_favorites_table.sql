-- =============================================================================
-- MIGRASI 018: Tabel Favorit MiniApp
-- =============================================================================
-- Status: SIAP DIJALANKAN MANUAL. Jalankan di Supabase SQL Editor sesudah 017.
--
-- Latar: tabel public.favorites sebelumnya hanya ada di berkas SQL lepas
-- (kini supabase/archive/favorites.sql). Migrasi ini memindahkannya ke jalur
-- migrasi berurutan supaya tidak ada tabel yang hanya hidup di arsip.
--
-- Semua perintah idempoten, aman dijalankan ulang.
-- =============================================================================

create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  mini_app_id text not null check (char_length(trim(mini_app_id)) > 0 and char_length(mini_app_id) <= 120),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, mini_app_id)
);

alter table public.favorites enable row level security;
alter table public.favorites force row level security;

revoke all on table public.favorites from public, anon, authenticated;
grant select, insert, delete on table public.favorites to authenticated;

drop policy if exists "Users can view own favorites" on public.favorites;
create policy "Users can view own favorites"
  on public.favorites for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own favorites" on public.favorites;
create policy "Users can insert own favorites"
  on public.favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own favorites" on public.favorites;
create policy "Users can delete own favorites"
  on public.favorites for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_favorites_user_id on public.favorites(user_id);
create index if not exists idx_favorites_mini_app_id on public.favorites(mini_app_id);
create index if not exists idx_favorites_user_created on public.favorites(user_id, created_at desc);

-- Catat migrasi bila tabel catatan sudah ada (dibuat di 017).
insert into public.schema_migrations (version)
values ('20261225_018_favorites_table')
on conflict (version) do nothing;

notify pgrst, 'reload schema';
