-- Migration 20261218_012: Private 1:1 Chat (Membership-Only RLS — NO Admin Read Bypass)
-- STATIC MIGRATION FILE: JANGAN dijalankan otomatis. Tinjau lalu jalankan manual setelah 20261218_011.

create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  direct_pair_key text unique check (direct_pair_key is null or char_length(direct_pair_key) <= 100),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.conversation_members (
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_read_at timestamp with time zone,
  hidden_at timestamp with time zone,
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  status text not null default 'sent' check (status in ('sent', 'read')),
  read_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.user_blocks (
  blocker_id uuid references auth.users(id) on delete cascade not null,
  blocked_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (blocker_id <> blocked_id),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.user_reports (
  id uuid default gen_random_uuid() primary key,
  reporter_id uuid references auth.users(id) on delete set null,
  reported_user_id uuid references auth.users(id) on delete cascade not null,
  reason text not null check (reason in ('spam', 'harassment', 'impersonation', 'abuse', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create or replace function public.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_conversation_member(uuid) from public;
grant execute on function public.is_conversation_member(uuid) to authenticated;

alter table public.conversations enable row level security;
alter table public.conversations force row level security;
alter table public.conversation_members enable row level security;
alter table public.conversation_members force row level security;
alter table public.messages enable row level security;
alter table public.messages force row level security;
alter table public.user_blocks enable row level security;
alter table public.user_blocks force row level security;
alter table public.user_reports enable row level security;
alter table public.user_reports force row level security;

revoke all on table public.conversations from public, anon, authenticated;
grant select, insert, update on table public.conversations to authenticated;

revoke all on table public.conversation_members from public, anon, authenticated;
grant select, insert, update on table public.conversation_members to authenticated;

revoke all on table public.messages from public, anon, authenticated;
grant select, insert, update on table public.messages to authenticated;

revoke all on table public.user_blocks from public, anon, authenticated;
grant select, insert, delete on table public.user_blocks to authenticated;

revoke all on table public.user_reports from public, anon, authenticated;
grant select, insert, update on table public.user_reports to authenticated;

-- STRICT PRIVACY: NO public.is_admin() read policy on conversations, members, or messages.
drop policy if exists "Members read own conversations" on public.conversations;
create policy "Members read own conversations"
  on public.conversations for select
  to authenticated
  using (public.is_conversation_member(id));

drop policy if exists "Authenticated create conversations" on public.conversations;
create policy "Authenticated create conversations"
  on public.conversations for insert
  to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "Members update conversation timestamp" on public.conversations;
create policy "Members update conversation timestamp"
  on public.conversations for update
  to authenticated
  using (public.is_conversation_member(id))
  with check (public.is_conversation_member(id));

drop policy if exists "Members read conversation membership" on public.conversation_members;
create policy "Members read conversation membership"
  on public.conversation_members for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

drop policy if exists "Creator adds initial members" on public.conversation_members;
create policy "Creator adds initial members"
  on public.conversation_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.created_by = auth.uid()
    )
  );

drop policy if exists "Users update own membership state" on public.conversation_members;
create policy "Users update own membership state"
  on public.conversation_members for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Members read private messages" on public.messages;
create policy "Members read private messages"
  on public.messages for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

drop policy if exists "Members send private messages when not blocked" on public.messages;
create policy "Members send private messages when not blocked"
  on public.messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and public.is_conversation_member(conversation_id)
    and not exists (
      select 1
      from public.conversation_members other
      join public.user_blocks ub
        on (ub.blocker_id = other.user_id and ub.blocked_id = auth.uid())
        or (ub.blocker_id = auth.uid() and ub.blocked_id = other.user_id)
      where other.conversation_id = messages.conversation_id
        and other.user_id <> auth.uid()
    )
  );

drop policy if exists "Recipients mark messages read" on public.messages;
create policy "Recipients mark messages read"
  on public.messages for update
  to authenticated
  using (
    public.is_conversation_member(conversation_id)
    and sender_id <> auth.uid()
  )
  with check (
    public.is_conversation_member(conversation_id)
    and sender_id <> auth.uid()
  );

drop policy if exists "Users manage own blocks" on public.user_blocks;
create policy "Users manage own blocks"
  on public.user_blocks for all
  to authenticated
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

-- Reports: reporter can submit & view own; admins review report metadata (NOT private messages)
drop policy if exists "Users insert reports" on public.user_reports;
create policy "Users insert reports"
  on public.user_reports for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Reporter or admin read reports" on public.user_reports;
create policy "Reporter or admin read reports"
  on public.user_reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "Admins update report status" on public.user_reports;
create policy "Admins update report status"
  on public.user_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_conversation_members_user
  on public.conversation_members (user_id, hidden_at);
create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at desc);
create index if not exists idx_user_reports_status
  on public.user_reports (status, created_at desc);
