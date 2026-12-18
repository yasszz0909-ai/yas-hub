-- Migration 20261218_001: Announcement System
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah security-final.sql.

create table if not exists public.announcements (
  id uuid default gen_random_uuid() primary key,
  title text not null check (char_length(trim(title)) between 1 and 160),
  content text not null check (char_length(trim(content)) between 1 and 4000),
  severity text not null default 'info' check (severity in ('info', 'warning', 'success', 'critical')),
  target_role text not null default 'all' check (target_role in ('all', 'authenticated', 'admin')),
  is_published boolean not null default false,
  starts_at timestamp with time zone,
  ends_at timestamp with time zone,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create table if not exists public.announcement_reads (
  id uuid default gen_random_uuid() primary key,
  announcement_id uuid references public.announcements(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  read_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (announcement_id, user_id)
);

alter table public.announcements enable row level security;
alter table public.announcements force row level security;

alter table public.announcement_reads enable row level security;
alter table public.announcement_reads force row level security;

revoke all on table public.announcements from public, anon, authenticated;
grant select on table public.announcements to anon, authenticated;
grant insert, update, delete on table public.announcements to authenticated;

revoke all on table public.announcement_reads from public, anon, authenticated;
grant select, insert, delete on table public.announcement_reads to authenticated;

-- Public/authenticated read: only published, active window, matching role
drop policy if exists "Read active announcements" on public.announcements;
create policy "Read active announcements"
  on public.announcements for select
  to anon, authenticated
  using (
    (
      is_published = true
      and (starts_at is null or starts_at <= timezone('utc'::text, now()))
      and (ends_at is null or ends_at >= timezone('utc'::text, now()))
      and (
        target_role = 'all'
        or (target_role = 'authenticated' and auth.uid() is not null)
        or (target_role = 'admin' and public.is_admin())
      )
    )
    or public.is_admin()
  );

drop policy if exists "Admins insert announcements" on public.announcements;
create policy "Admins insert announcements"
  on public.announcements for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update announcements" on public.announcements;
create policy "Admins update announcements"
  on public.announcements for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete announcements" on public.announcements;
create policy "Admins delete announcements"
  on public.announcements for delete
  to authenticated
  using (public.is_admin());

drop policy if exists "Users read own announcement receipts" on public.announcement_reads;
create policy "Users read own announcement receipts"
  on public.announcement_reads for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own announcement receipts" on public.announcement_reads;
create policy "Users insert own announcement receipts"
  on public.announcement_reads for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own announcement receipts" on public.announcement_reads;
create policy "Users delete own announcement receipts"
  on public.announcement_reads for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_announcements_published_window
  on public.announcements (is_published, starts_at, ends_at, created_at desc);
create index if not exists idx_announcement_reads_user
  on public.announcement_reads (user_id, announcement_id);

-- Updated_at trigger reusing standard pattern
create or replace function public.set_announcements_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row execute function public.set_announcements_updated_at();
