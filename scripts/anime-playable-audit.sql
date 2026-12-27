-- Audit bukti publik AnimeHub.
-- Jalankan setelah migrasi 025 dan backfill. Semua angka berasal dari database.

with public_rows as (
  select mal_id
  from public.anime_hub_catalog
  where is_published = true
    and playability_status = 'verified'
    and is_safe = true
    and playable_episode_count > 0
),
evidence as (
  select distinct mal_id
  from public.anime_streaming_source_mapping
  where status = 'resolved' and episode_number > 0
  union
  select distinct mal_id
  from public.anime_youtube_mapping
  where status = 'resolved' and is_official = true and episode_number > 0
)
select
  (select count(*) from public_rows) as public_titles,
  (select count(*)
   from public_rows r
   where exists (select 1 from evidence e where e.mal_id = r.mal_id)) as with_verified_evidence,
  (select count(*)
   from public_rows r
   where not exists (select 1 from evidence e where e.mal_id = r.mal_id)) as without_verified_evidence;

-- Semua hasil di bawah ini harus 0.
select
  (select count(*)
   from public.anime_hub_catalog
   where is_published = true and playability_status <> 'verified') as unverified_published,
  (select count(*)
   from public.anime_hub_catalog
   where is_published = true and playable_episode_count <= 0) as zero_episode_published,
  (select count(*)
   from public.anime_hub_catalog
   where is_published = true and is_safe = false) as unsafe_published;
