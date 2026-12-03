-- Phase 0: user profiles and roles.
-- One auth.users table for everyone; profiles.role decides which shell a user lands in.

create type public.user_role as enum (
  'family_owner',
  'family_member',
  'camp_owner',
  'camp_manager',
  'camp_staff',
  'admin'
);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'family_owner',
  full_name   text,
  email       text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'One row per auth user. role is set by the server, never by the user.';

-- Emails allowed to become admins. Managed only with the service role
-- (npm run admin:allow -- someone@example.com). No RLS policies = no client access.
create table public.admin_allowlist (
  email       text primary key check (email = lower(email)),
  added_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.admin_allowlist enable row level security;

-- Helper used by RLS policies in later phases. security definer so it can read
-- profiles without recursing through profiles' own RLS.
create or replace function public.current_role_name()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

-- Users read their own profile; admins read all.
create policy "profiles: read own"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- Users may update their own name only. Column privileges below stop them changing role/email.
create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, updated_at) on public.profiles to authenticated;

revoke all on public.admin_allowlist from anon, authenticated;
revoke execute on function public.current_role_name() from anon;
revoke execute on function public.is_admin() from anon;

-- Create a profile when a user signs up.
-- The sign-up form asks for a portal ('family' | 'camp' | 'admin') in user metadata.
-- Only family_owner and camp_owner can be self-chosen; admin requires the allowlist.
-- Invited roles (family_member, camp_manager, camp_staff) are assigned by invite flows in later phases.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested text := coalesce(new.raw_user_meta_data ->> 'portal', 'family');
  assigned public.user_role := 'family_owner';
begin
  if requested = 'camp' then
    assigned := 'camp_owner';
  elsif requested = 'admin' then
    if exists (select 1 from public.admin_allowlist a where a.email = lower(new.email)) then
      assigned := 'admin';
    else
      raise exception 'This email is not approved for a PioCamp admin account.'
        using errcode = 'P0001';
    end if;
  end if;

  insert into public.profiles (id, role, full_name, email)
  values (
    new.id,
    assigned,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    lower(new.email)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();
