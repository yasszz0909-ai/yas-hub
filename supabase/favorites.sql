-- Tabel favorites untuk menyimpan mini-app yang difavoritkan pengguna
-- Jalankan SQL ini di Supabase Dashboard → SQL Editor

create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  mini_app_id text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, mini_app_id)
);

-- Aktifkan Row Level Security
alter table public.favorites enable row level security;

-- Kebijakan: Pengguna hanya bisa melihat favorit milik sendiri
create policy "Users can view own favorites"
  on public.favorites for select
  to authenticated
  using (auth.uid() = user_id);

-- Kebijakan: Pengguna hanya bisa menambahkan favorit milik sendiri
create policy "Users can insert own favorites"
  on public.favorites for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Kebijakan: Pengguna hanya bisa menghapus favorit milik sendiri
create policy "Users can delete own favorites"
  on public.favorites for delete
  to authenticated
  using (auth.uid() = user_id);

-- Index untuk query cepat berdasarkan user_id dan mini_app_id
create index if not exists idx_favorites_user_id on public.favorites(user_id);
create index if not exists idx_favorites_mini_app_id on public.favorites(mini_app_id);
create index if not exists idx_favorites_user_app on public.favorites(user_id, mini_app_id);
