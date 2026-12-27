-- AnimeHub v2 core schema.
-- Server-only tables. Public access goes through /api/animehub/* using the
-- service-role client. No table is exposed to anon or authenticated roles.

create table if not exists public.anime (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  alternative_title text,
  synopsis text,
  poster_url text,
  type text,
  year integer,
  source_status text not null,
  total_episodes integer,
  publication_status text not null default 'HIDDEN',
  primary_source text not null,
  primary_source_id text not null,
  subtitle_language text not null default 'id',
  genres text[] not null default '{}',
  metadata_verified_at timestamptz,
  content_updated_at timestamptz not null default now(),
  first_published_at timestamptz,
  last_detail_sync_at timestamptz,
  next_detail_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint anime_slug_key unique (slug),
  constraint anime_primary_source_id_key unique (primary_source, primary_source_id),
  constraint anime_source_status_check
    check (source_status in ('ONGOING', 'COMPLETED', 'UPCOMING')),
  constraint anime_publication_status_check
    check (publication_status in ('HIDDEN', 'COMING_SOON', 'PLAYABLE')),
  constraint anime_total_episodes_check
    check (total_episodes is null or total_episodes >= 0),
  constraint anime_subtitle_language_check
    check (subtitle_language = 'id')
);

create index if not exists anime_detail_sync_due_idx
  on public.anime (next_detail_sync_at)
  where next_detail_sync_at is not null;

create table if not exists public.anime_source (
  id uuid primary key default gen_random_uuid(),
  anime_id uuid not null references public.anime(id) on delete cascade,
  source text not null,
  source_id text not null,
  source_url text,
  is_primary boolean not null default true,
  source_metadata jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint anime_source_source_id_key unique (source, source_id)
);

create unique index if not exists anime_source_one_primary_per_anime
  on public.anime_source (anime_id)
  where is_primary;

create index if not exists anime_source_anime_idx
  on public.anime_source (anime_id);

create table if not exists public.anime_episode (
  id uuid primary key default gen_random_uuid(),
  anime_id uuid not null references public.anime(id) on delete cascade,
  kind text not null default 'regular',
  number numeric(10, 2) not null,
  title text,
  source text not null,
  source_episode_id text not null,
  source_url text not null,
  aired_at date,
  verification_status text not null default 'PENDING',
  verified_at timestamptz,
  next_verification_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint anime_episode_kind_check
    check (kind in ('regular', 'special')),
  constraint anime_episode_number_check
    check (number > 0),
  constraint anime_episode_verification_status_check
    check (verification_status in ('PENDING', 'VERIFIED', 'FAILED')),
  constraint anime_episode_source_id_key unique (source, source_episode_id),
  constraint anime_episode_number_key unique (anime_id, kind, number)
);

create index if not exists anime_episode_anime_idx
  on public.anime_episode (anime_id, kind, number);

create index if not exists anime_episode_verification_due_idx
  on public.anime_episode (next_verification_at)
  where next_verification_at is not null;

create index if not exists anime_episode_pending_idx
  on public.anime_episode (created_at)
  where verification_status = 'PENDING';

create table if not exists public.anime_stream (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references public.anime_episode(id) on delete cascade,
  source text not null,
  server text not null,
  quality text not null,
  media_type text not null,
  embed_url text,
  media_url text,
  headers jsonb not null default '{}'::jsonb,
  expires_at timestamptz,
  verification_status text not null default 'PENDING',
  verified_at timestamptz,
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint anime_stream_media_type_check
    check (media_type in ('mp4', 'hls')),
  constraint anime_stream_verification_status_check
    check (verification_status in ('PENDING', 'VERIFIED', 'FAILED')),
  constraint anime_stream_identity_key unique (episode_id, server, quality)
);

create index if not exists anime_stream_episode_idx
  on public.anime_stream (episode_id, verification_status);

create index if not exists anime_stream_verification_due_idx
  on public.anime_stream (verified_at)
  where verification_status = 'VERIFIED';

create table if not exists public.anime_sync_state (
  source text primary key,
  cursor jsonb not null default '{}'::jsonb,
  lease_owner text,
  lease_until timestamptz,
  next_run_at timestamptz not null default now(),
  backoff_until timestamptz,
  last_run_at timestamptz,
  last_error text,
  requests_this_run integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.anime_sync_run (
  id bigserial primary key,
  source text not null,
  trigger_kind text not null default 'traffic',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  processed integer not null default 0,
  published integer not null default 0,
  failed integer not null default 0,
  detail jsonb not null default '{}'::jsonb
);

create index if not exists anime_sync_run_source_started_idx
  on public.anime_sync_run (source, started_at desc);

insert into public.anime_sync_state (source)
values ('otakudesu')
on conflict (source) do nothing;

-- The catalog is server-rendered. Deny direct table access to every public role.
alter table public.anime enable row level security;
alter table public.anime force row level security;
alter table public.anime_source enable row level security;
alter table public.anime_source force row level security;
alter table public.anime_episode enable row level security;
alter table public.anime_episode force row level security;
alter table public.anime_stream enable row level security;
alter table public.anime_stream force row level security;
alter table public.anime_sync_state enable row level security;
alter table public.anime_sync_state force row level security;
alter table public.anime_sync_run enable row level security;
alter table public.anime_sync_run force row level security;

revoke all on table public.anime from public, anon, authenticated;
revoke all on table public.anime_source from public, anon, authenticated;
revoke all on table public.anime_episode from public, anon, authenticated;
revoke all on table public.anime_stream from public, anon, authenticated;
revoke all on table public.anime_sync_state from public, anon, authenticated;
revoke all on table public.anime_sync_run from public, anon, authenticated;
revoke all on sequence public.anime_sync_run_id_seq from public, anon, authenticated;

grant all on table public.anime to service_role;
grant all on table public.anime_source to service_role;
grant all on table public.anime_episode to service_role;
grant all on table public.anime_stream to service_role;
grant all on table public.anime_sync_state to service_role;
grant all on table public.anime_sync_run to service_role;
grant usage, select on sequence public.anime_sync_run_id_seq to service_role;

comment on table public.anime is
  'AnimeHub v2 catalog. Only HIDDEN/COMING_SOON/PLAYABLE rows are maintained by the publisher.';
comment on table public.anime_episode is
  'Canonical episode candidates. PENDING/FAILED episodes are never exposed by the public API.';
comment on table public.anime_stream is
  'Verified playback locations. media_url may expire and is re-resolved server-side.';
