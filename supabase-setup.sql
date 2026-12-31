-- Aqro Desk: Supabase Schema & 6-User Team Access Setup
-- Run this entire script in the Supabase SQL Editor.

-- 1. Allowlist table for up to 6 team members
create table if not exists public.allowed_users (
  email text primary key,
  name text,
  created_at timestamptz not null default now()
);

-- Enforce a hard limit of 6 users
create or replace function public.enforce_max_6_users()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.allowed_users) >= 6 then
    raise exception 'Maximum of 6 allowed users reached.';
  end if;
  new.email := lower(trim(new.email));
  return new;
end;
$$;

drop trigger if exists trg_max_6_users on public.allowed_users;
create trigger trg_max_6_users
before insert on public.allowed_users
for each row execute function public.enforce_max_6_users();

-- 2. Shared workspace state table
create table if not exists public.desk_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- 3. Enable Row Level Security (RLS)
alter table public.allowed_users enable row level security;
alter table public.desk_state enable row level security;

-- Helper: check if the signed-in Google user is in allowed_users
create or replace function public.is_allowed_user()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.allowed_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- allowed_users policies: a signed-in user can only check their own row
drop policy if exists "Read own allowlist entry" on public.allowed_users;
create policy "Read own allowlist entry"
on public.allowed_users
for select
to authenticated
using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- desk_state policies: only allowed team members can read/write shared data
drop policy if exists "Allowed users can read desk_state" on public.desk_state;
create policy "Allowed users can read desk_state"
on public.desk_state
for select
to authenticated
using (public.is_allowed_user());

drop policy if exists "Allowed users can insert desk_state" on public.desk_state;
create policy "Allowed users can insert desk_state"
on public.desk_state
for insert
to authenticated
with check (public.is_allowed_user());

drop policy if exists "Allowed users can update desk_state" on public.desk_state;
create policy "Allowed users can update desk_state"
on public.desk_state
for update
to authenticated
using (public.is_allowed_user())
with check (public.is_allowed_user());

-- 4. Enable Realtime so all 6 users see updates live
alter publication supabase_realtime add table public.desk_state;

-- 5. Add your team accounts (up to 6) below and run.
-- For username-only login (e.g. username "sujith"), use "<username>@aqro.local":
-- insert into public.allowed_users (email, name) values
--   ('sujith@aqro.local', 'Sujith'),
--   ('user2@aqro.local', 'User 2'),
--   ('user3@aqro.local', 'User 3'),
--   ('user4@aqro.local', 'User 4'),
--   ('user5@aqro.local', 'User 5'),
--   ('user6@aqro.local', 'User 6')
-- on conflict (email) do nothing;
