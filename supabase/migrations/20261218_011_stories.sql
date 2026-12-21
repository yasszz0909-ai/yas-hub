-- Migration 20261218_011: Yas-Hub Stories (24h expiration + retryable cleanup)
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_010.

create table if not exists public.yas_stories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  media_type text not null default 'text' check (media_type in ('text', 'image', 'video')),
  text_content text not null default '' check (char_length(text_content) <= 1000),
  media_url text check (media_url is null or media_url ~ '^https://'),
  music_url text check (music_url is null or music_url ~ '^https://'),
  cloudinary_public_id text,
  reactions jsonb not null default '{}'::jsonb,
  media_size_bytes integer,
  video_duration_sec integer,
  expires_at timestamp with time zone default (timezone('utc'::text, now()) + interval '24 hours') not null,
  cleanup_status text not null default 'pending' check (cleanup_status in ('pending', 'queued', 'cleaned', 'failed')),
  cleanup_attempts integer not null default 0 check (cleanup_attempts >= 0),
  last_cleanup_error text check (last_cleanup_error is null or char_length(last_cleanup_error) <= 500),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (
    (media_type = 'text' and char_length(trim(text_content)) >= 1)
    or (media_type in ('image', 'video') and (media_url is not null or char_length(trim(text_content)) >= 1))
  )
);

alter table public.yas_stories enable row level security;
alter table public.yas_stories force row level security;

revoke all on table public.yas_stories from public, anon, authenticated;
grant select, insert, delete on table public.yas_stories to authenticated;

-- Immediately hide expired stories from normal queries
drop policy if exists "Authenticated read active stories" on public.yas_stories;
create policy "Authenticated read active stories"
  on public.yas_stories for select
  to authenticated
  using (
    expires_at > timezone('utc'::text, now())
    or auth.uid() = user_id
  );

drop policy if exists "Users create own stories" on public.yas_stories;
create policy "Users create own stories"
  on public.yas_stories for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own stories" on public.yas_stories;
create policy "Users delete own stories"
  on public.yas_stories for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_yas_stories_expires
  on public.yas_stories (expires_at desc, created_at desc);
create index if not exists idx_yas_stories_cleanup
  on public.yas_stories (cleanup_status, expires_at)
  where cleanup_status in ('pending', 'queued', 'failed');

-- Helper to mark expired stories for retryable media cleanup (service role / admin cron)
create or replace function public.queue_expired_stories_cleanup()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected integer;
begin
  if not public.is_admin() then
    raise exception 'Hanya Admin yang dapat menjadwalkan pembersihan story.';
  end if;

  update public.yas_stories
  set cleanup_status = 'queued'
  where expires_at <= timezone('utc'::text, now())
    and cleanup_status in ('pending', 'failed')
    and cleanup_attempts < 5;

  get diagnostics affected = row_count;
  return affected;
end;
$$;

revoke all on function public.queue_expired_stories_cleanup() from public;
grant execute on function public.queue_expired_stories_cleanup() to authenticated;

-- Reaksi emoji pada story (low-burden: JSONB pada baris story)
create or replace function public.increment_story_reaction(p_story_id uuid, p_emoji text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_reactions jsonb;
begin
  if p_emoji is null or char_length(p_emoji) > 8 then
    raise exception 'Emoji tidak valid';
  end if;

  update public.yas_stories
  set reactions = coalesce(reactions, '{}'::jsonb) || jsonb_build_object(
        p_emoji,
        coalesce((reactions ->> p_emoji)::int, 0) + 1
      )
  where id = p_story_id
    and expires_at > timezone('utc'::text, now())
  returning reactions into new_reactions;

  if new_reactions is null then
    raise exception 'Story tidak ditemukan atau sudah kedaluwarsa';
  end if;

  return new_reactions;
end;
$$;

revoke all on function public.increment_story_reaction(uuid, text) from public;
grant execute on function public.increment_story_reaction(uuid, text) to authenticated;
