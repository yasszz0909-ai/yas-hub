-- Migration 20261218_008: Developer System & MiniApp Submission Workflow
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_007.

create table if not exists public.developer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  handle text unique check (handle is null or handle ~ '^[a-z0-9][a-z0-9_-]{2,31}$'),
  bio text not null default '' check (char_length(bio) <= 500),
  website_url text check (website_url is null or website_url ~ '^https://'),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'suspended', 'rejected')),
  is_active boolean not null default false,
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.mini_app_submissions (
  id uuid default gen_random_uuid() primary key,
  developer_user_id uuid references auth.users(id) on delete cascade not null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  name text not null check (char_length(trim(name)) between 2 and 80),
  short_description text not null check (char_length(trim(short_description)) between 10 and 200),
  description text not null check (char_length(trim(description)) between 10 and 4000),
  category text not null check (char_length(trim(category)) between 2 and 40),
  version text not null default '1.0.0' check (version ~ '^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$'),
  icon_name text not null default 'Box' check (char_length(icon_name) between 1 and 40),
  entry_url text check (entry_url is null or entry_url ~ '^(/|https://)'),
  docs_url text check (docs_url is null or docs_url ~ '^https://'),
  requested_permissions jsonb not null default '[]'::jsonb check (jsonb_typeof(requested_permissions) = 'array'),
  release_notes text not null default '' check (char_length(release_notes) <= 2000),
  status text not null default 'draft' check (
    status in (
      'draft',
      'submitted',
      'under_review',
      'changes_requested',
      'approved',
      'rejected',
      'published'
    )
  ),
  reviewer_notes text check (reviewer_notes is null or char_length(reviewer_notes) <= 2000),
  submitted_at timestamp with time zone,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamp with time zone,
  published_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (slug, version)
);

create table if not exists public.mini_app_submission_reviews (
  id uuid default gen_random_uuid() primary key,
  submission_id uuid references public.mini_app_submissions(id) on delete cascade not null,
  reviewer_user_id uuid references auth.users(id) on delete set null,
  previous_status text not null,
  next_status text not null check (
    next_status in (
      'draft',
      'submitted',
      'under_review',
      'changes_requested',
      'approved',
      'rejected',
      'published'
    )
  ),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Server-controlled developer check (never trusts user_metadata or client input)
create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.developer_profiles dp
    where dp.user_id = auth.uid()
      and dp.verification_status = 'approved'
      and dp.is_active = true
  );
$$;

revoke all on function public.is_developer() from public;
grant execute on function public.is_developer() to authenticated;

-- Guard developer_profiles: non-admins cannot self-approve, activate, or set reviewer fields
create or replace function public.guard_developer_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending';
      new.is_active := false;
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    elsif tg_op = 'UPDATE' then
      if new.verification_status is distinct from old.verification_status
        or new.is_active is distinct from old.is_active
        or new.review_note is distinct from old.review_note
        or new.reviewed_by is distinct from old.reviewed_by
        or new.reviewed_at is distinct from old.reviewed_at
        or new.user_id is distinct from old.user_id then
        raise exception 'Hanya Admin yang dapat mengubah status verifikasi developer.';
      end if;
    end if;
  end if;
  new.updated_at := timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists trg_guard_developer_profile on public.developer_profiles;
create trigger trg_guard_developer_profile
  before insert or update on public.developer_profiles
  for each row execute function public.guard_developer_profile_update();

-- Guard mini_app_submissions: enforce valid state machine & block self-approval
create or replace function public.guard_submission_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin_actor boolean := public.is_admin();
begin
  new.updated_at := timezone('utc'::text, now());

  if tg_op = 'INSERT' then
    if not admin_actor then
      new.developer_user_id := auth.uid();
      new.status := 'draft';
      new.reviewer_notes := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
      new.published_at := null;
      new.submitted_at := null;
    end if;
    return new;
  end if;

  if new.developer_user_id is distinct from old.developer_user_id then
    raise exception 'Kepemilikan pengajuan tidak dapat diubah.';
  end if;

  if new.status is distinct from old.status then
    -- Block self-approval / self-publish even for admins who own the submission
    if new.status in ('approved', 'rejected', 'published')
       and new.developer_user_id = auth.uid() then
      raise exception 'Developer tidak dapat menyetujui, menolak, atau memublikasikan pengajuannya sendiri.';
    end if;

    if not admin_actor then
      if not (
        old.status in ('draft', 'changes_requested')
        and new.status = 'submitted'
      ) then
        raise exception 'Transisi status % ke % tidak diizinkan untuk developer.', old.status, new.status;
      end if;
      new.submitted_at := timezone('utc'::text, now());
      new.reviewer_notes := old.reviewer_notes;
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
      new.published_at := old.published_at;
    else
      if old.status = 'draft' and new.status not in ('draft', 'submitted') then
        raise exception 'Transisi status dari draft tidak valid.';
      end if;
      if old.status = 'submitted' and new.status not in ('under_review', 'changes_requested', 'rejected') then
        raise exception 'Pengajuan harus ditinjau sebelum disetujui atau dipublikasikan.';
      end if;
      if old.status = 'under_review' and new.status not in ('changes_requested', 'approved', 'rejected') then
        raise exception 'Transisi status dari under_review tidak valid.';
      end if;
      if old.status = 'approved' and new.status not in ('published', 'changes_requested', 'rejected') then
        raise exception 'Transisi status dari approved tidak valid.';
      end if;
      if old.status = 'published' and new.status not in ('published', 'changes_requested') then
        raise exception 'Pengajuan yang sudah dipublikasikan tidak dapat diturunkan ke %.', new.status;
      end if;
      if new.status in ('approved', 'rejected', 'changes_requested') then
        new.reviewed_by := auth.uid();
        new.reviewed_at := timezone('utc'::text, now());
      end if;
      if new.status = 'published' then
        new.published_at := timezone('utc'::text, now());
      end if;
    end if;
  elsif not admin_actor and old.status not in ('draft', 'changes_requested') then
    raise exception 'Pengajuan dalam status % tidak dapat diedit.', old.status;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_submission_lifecycle on public.mini_app_submissions;
create trigger trg_guard_submission_lifecycle
  before insert or update on public.mini_app_submissions
  for each row execute function public.guard_submission_lifecycle();

alter table public.developer_profiles enable row level security;
alter table public.developer_profiles force row level security;
alter table public.mini_app_submissions enable row level security;
alter table public.mini_app_submissions force row level security;
alter table public.mini_app_submission_reviews enable row level security;
alter table public.mini_app_submission_reviews force row level security;

revoke all on table public.developer_profiles from public, anon, authenticated;
grant select, insert, update on table public.developer_profiles to authenticated;

revoke all on table public.mini_app_submissions from public, anon, authenticated;
grant select, insert, update, delete on table public.mini_app_submissions to authenticated;

revoke all on table public.mini_app_submission_reviews from public, anon, authenticated;
grant select, insert on table public.mini_app_submission_reviews to authenticated;

drop policy if exists "Read own or admin developer profile" on public.developer_profiles;
create policy "Read own or admin developer profile"
  on public.developer_profiles for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users apply as developer" on public.developer_profiles;
create policy "Users apply as developer"
  on public.developer_profiles for insert
  to authenticated
  with check (auth.uid() = user_id and verification_status = 'pending' and is_active = false);

drop policy if exists "Owners or admins update developer profile" on public.developer_profiles;
create policy "Owners or admins update developer profile"
  on public.developer_profiles for update
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Read own or admin submissions" on public.mini_app_submissions;
create policy "Read own or admin submissions"
  on public.mini_app_submissions for select
  to authenticated
  using (auth.uid() = developer_user_id or public.is_admin());

drop policy if exists "Developers insert draft submissions" on public.mini_app_submissions;
create policy "Developers insert draft submissions"
  on public.mini_app_submissions for insert
  to authenticated
  with check (auth.uid() = developer_user_id and public.is_developer() and status = 'draft');

drop policy if exists "Owners or admins update submissions" on public.mini_app_submissions;
create policy "Owners or admins update submissions"
  on public.mini_app_submissions for update
  to authenticated
  using (auth.uid() = developer_user_id or public.is_admin())
  with check (auth.uid() = developer_user_id or public.is_admin());

drop policy if exists "Owners delete draft submissions" on public.mini_app_submissions;
create policy "Owners delete draft submissions"
  on public.mini_app_submissions for delete
  to authenticated
  using (auth.uid() = developer_user_id and status = 'draft');

drop policy if exists "Read reviews for own or admin submissions" on public.mini_app_submission_reviews;
create policy "Read reviews for own or admin submissions"
  on public.mini_app_submission_reviews for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.mini_app_submissions s
      where s.id = submission_id and s.developer_user_id = auth.uid()
    )
  );

drop policy if exists "Admins insert submission reviews" on public.mini_app_submission_reviews;
create policy "Admins insert submission reviews"
  on public.mini_app_submission_reviews for insert
  to authenticated
  with check (public.is_admin());

create index if not exists idx_developer_profiles_status
  on public.developer_profiles (verification_status, is_active);
create index if not exists idx_submissions_developer
  on public.mini_app_submissions (developer_user_id, updated_at desc);
create index if not exists idx_submissions_status
  on public.mini_app_submissions (status, updated_at desc);
create index if not exists idx_submission_reviews_sub
  on public.mini_app_submission_reviews (submission_id, created_at desc);
