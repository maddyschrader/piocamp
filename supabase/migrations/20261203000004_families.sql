-- Phase 1: family-side tables (spec section 5).

create table public.households (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  primary_address  text,
  lat              double precision check (lat between -90 and 90),
  lng              double precision check (lng between -180 and 180),
  created_by       uuid references auth.users (id) on delete set null default auth.uid(),
  is_demo          boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.household_members (
  household_id  uuid not null references public.households (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  role          text not null check (role in ('owner', 'member')),
  created_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

create table public.guardians (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  user_id       uuid references auth.users (id) on delete set null,
  first         text not null,
  last          text not null,
  email         text,
  phone         text,
  relationship  text,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now()
);
create index guardians_household_idx on public.guardians (household_id);

create table public.emergency_contacts (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  name          text not null,
  phone         text not null,
  relationship  text,
  can_pick_up   boolean not null default false,
  created_at    timestamptz not null default now()
);
create index emergency_contacts_household_idx on public.emergency_contacts (household_id);

create table public.authorized_pickups (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  name          text not null,
  phone         text,
  photo_url     text,   -- path in the private storage bucket (Phase 3)
  created_at    timestamptz not null default now()
);
create index authorized_pickups_household_idx on public.authorized_pickups (household_id);

create table public.children (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households (id) on delete cascade,
  first           text not null,
  last            text not null,
  preferred_name  text,
  dob             date not null,
  grade           integer check (grade between -1 and 12),   -- -1 = Pre-K, 0 = K; grade for the coming school year
  school          text,
  gender          text,
  tshirt_size     text,
  color           text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  photo_url       text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index children_household_idx on public.children (household_id);

-- Sensitive: the whole record is encrypted (pgcrypto, key in Supabase Vault).
-- No direct table access for app users; read and write through
-- public.get_child_health() / public.upsert_child_health() (migration 000007).
create table public.child_health (
  child_id          uuid primary key references public.children (id) on delete cascade,
  data_encrypted    bytea not null,
  last_reviewed_at  timestamptz,
  updated_at        timestamptz not null default now()
);

create table public.child_documents (
  id          uuid primary key default gen_random_uuid(),
  child_id    uuid not null references public.children (id) on delete cascade,
  type        text not null check (type in ('immunization', 'physical', 'IEP', 'other')),
  file_path   text not null,   -- private storage bucket path; served via short-lived signed URLs
  file_name   text,
  expires_on  date,
  created_at  timestamptz not null default now()
);
create index child_documents_child_idx on public.child_documents (child_id);

create table public.interest_flags (
  household_id          uuid primary key references public.households (id) on delete cascade,
  carpool_interest      boolean not null default false,
  afterschool_interest  boolean not null default false,
  updated_at            timestamptz not null default now()
);

create table public.saved_camps (
  household_id  uuid not null references public.households (id) on delete cascade,
  program_id    uuid not null references public.programs (id) on delete cascade,
  planned_weeks date[] not null default '{}',   -- "add to calendar as planned" for listings
  created_at    timestamptz not null default now(),
  primary key (household_id, program_id)
);

create table public.saved_searches (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  name          text not null,
  filters       jsonb not null default '{}'::jsonb,
  notify        boolean not null default false,
  created_at    timestamptz not null default now()
);

create trigger households_touch before update on public.households for each row execute function public.touch_updated_at();
create trigger children_touch before update on public.children for each row execute function public.touch_updated_at();

-- The user who creates a household becomes its owner.
create or replace function public.add_household_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.household_members (household_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger households_add_owner after insert on public.households
  for each row execute function public.add_household_owner();
