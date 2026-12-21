-- Migration 20261219_014: Feedback, Bug Reports, Story Reports
-- STATIC MIGRATION FILE: tinjau lalu jalankan manual.

create table if not exists public.yas_feedback (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text check (name is null or char_length(name) <= 120),
  email text check (email is null or char_length(email) <= 255),
  message text not null check (char_length(message) >= 5 and char_length(message) <= 4000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.yas_bug_reports (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) >= 3 and char_length(title) <= 200),
  description text not null check (char_length(description) >= 10 and char_length(description) <= 4000),
  steps text check (steps is null or char_length(steps) <= 4000),
  url text check (url is null or url ~ '^https?://'),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.yas_story_reports (
  id uuid default gen_random_uuid() primary key,
  story_id uuid references public.yas_stories(id) on delete cascade not null,
  reporter_id uuid references auth.users(id) on delete set null,
  reason text not null check (char_length(reason) >= 3 and char_length(reason) <= 500),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.yas_feedback enable row level security;
alter table public.yas_feedback force row level security;
alter table public.yas_bug_reports enable row level security;
alter table public.yas_bug_reports force row level security;
alter table public.yas_story_reports enable row level security;
alter table public.yas_story_reports force row level security;

revoke all on table public.yas_feedback from public, anon, authenticated;
revoke all on table public.yas_bug_reports from public, anon, authenticated;
revoke all on table public.yas_story_reports from public, anon, authenticated;

grant insert on table public.yas_feedback to anon, authenticated;
grant insert on table public.yas_bug_reports to anon, authenticated;
grant insert on table public.yas_story_reports to authenticated;

create policy "Anyone can submit feedback"
  on public.yas_feedback for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can submit bug report"
  on public.yas_bug_reports for insert
  to anon, authenticated
  with check (true);

create policy "Authenticated users can report stories"
  on public.yas_story_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id or reporter_id is null);

create policy "Admins can read feedback"
  on public.yas_feedback for select
  to authenticated
  using (public.is_admin());

create policy "Admins can read bug reports"
  on public.yas_bug_reports for select
  to authenticated
  using (public.is_admin());

create policy "Admins can read story reports"
  on public.yas_story_reports for select
  to authenticated
  using (public.is_admin());