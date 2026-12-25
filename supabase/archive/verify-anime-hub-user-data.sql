-- =============================================================================
-- PERIKSA + MUAT ULANG SKEMA ANIMEHUB
-- =============================================================================
-- Pakai kalau aplikasi masih bilang "Tabel database belum dijalankan"
-- padahal migrasi 20261225_016_anime_hub_user_data.sql sudah dijalankan.
--
-- Dashboard Supabase yang baru tidak punya tombol "Reload schema cache".
-- Gantinya: jalankan file ini di SQL Editor. Perintah `notify` di bawah
-- memaksa PostgREST (Data API) membaca ulang daftar tabel.
--
-- Jalankan semuanya, lalu muat ulang halaman AnimeHub.
-- =============================================================================

-- 1. Pastikan tiga tabel ada di schema public.
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('anime_hub_watchlist', 'anime_hub_favorites', 'anime_hub_history')
order by table_name;

-- 2. Pastikan aturan provider sudah 'anilist' dan 'tenrai'.
select conrelid::regclass as tabel, pg_get_constraintdef(oid) as aturan
from pg_constraint
where conname in (
  'anime_hub_watchlist_provider_check',
  'anime_hub_favorites_provider_check',
  'anime_hub_history_provider_check'
)
order by 1;

-- 3. Pastikan RLS aktif untuk tiga tabel.
select relname as tabel, relrowsecurity as rls_aktif, relforcerowsecurity as rls_wajib
from pg_class
where relname in ('anime_hub_watchlist', 'anime_hub_favorites', 'anime_hub_history')
  and relnamespace = 'public'::regnamespace
order by 1;

-- 4. Muat ulang cache skema Data API.
notify pgrst, 'reload schema';
