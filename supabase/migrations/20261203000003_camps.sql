-- Phase 1: camp-side tables (spec section 5).
-- Status-like fields use text + check constraints so values can be added without enum migrations.

-- ---------------------------------------------------------------------------
-- camp_orgs: the public face of a camp. Sensitive fields live in camp_org_private.
-- ---------------------------------------------------------------------------
create table public.camp_orgs (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and slug not in ('login', 'signup', 'new', 'compare', 'map')),
  website             text,
  phone               text,
  email               text,
  description         text,
  logo_url            text,
  photos              text[] not null default '{}',
  operator_type       text,                       -- e.g. "nonprofit museum", "municipal" (from CSV)
  is_nonprofit        boolean not null default false,
  status              text not null default 'applied'
                      check (status in ('applied', 'vetting', 'approved', 'live', 'paused')),
  license_number      text,
  insurance_on_file   boolean not null default false,
  background_checks   boolean not null default false,
  staff_ratio         text,
  scholarships_note   text,                       -- free text, e.g. "yes (Access to Awe Fund)"
  has_scholarships    boolean not null default false,
  listing_status      text not null default 'unclaimed'
                      check (listing_status in ('unclaimed', 'claimed', 'partner')),
  external_url        text,
  source_url          text,
  data_confidence     text check (data_confidence in ('official site', 'directory listing')),
  last_verified_at    date,
  claimed_by_user_id  uuid references auth.users (id) on delete set null,
  claimed_at          timestamptz,
  is_demo             boolean not null default false,  -- fictional test camps; hidden when NEXT_PUBLIC_SHOW_DEMO=false
  is_featured         boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index camp_orgs_status_idx on public.camp_orgs (status, listing_status);
create index camp_orgs_name_trgm on public.camp_orgs using gin (name extensions.gin_trgm_ops);

comment on column public.camp_orgs.is_demo is 'Fictional demo camp. The app hides these when NEXT_PUBLIC_SHOW_DEMO=false.';

-- Owner/manager + admin only.
create table public.camp_org_private (
  camp_org_id         uuid primary key references public.camp_orgs (id) on delete cascade,
  legal_name          text,
  ein                 text,
  commission_pct      numeric(5, 2) not null default 10.00 check (commission_pct between 0 and 100),
  stripe_account_id   text unique,
  notes               text,
  updated_at          timestamptz not null default now()
);

create table public.camp_staff (
  camp_org_id  uuid not null references public.camp_orgs (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null check (role in ('owner', 'manager', 'staff')),
  created_at   timestamptz not null default now(),
  primary key (camp_org_id, user_id)
);
create index camp_staff_user_idx on public.camp_staff (user_id);

-- ---------------------------------------------------------------------------
-- Locations (PostGIS)
-- ---------------------------------------------------------------------------
-- Canonical accessibility feature keys (filter list in spec 6.2).
create or replace function public.valid_ada_features(features text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(features <@ array[
    'wheelchair_accessible', 'accessible_restrooms', 'sensory_friendly', 'aide_allowed',
    'special_needs_trained', 'allergy_aware', 'medication_admin', 'asl_interpreter', 'inclusion_program'
  ]::text[], true);
$$;

create table public.locations (
  id                  uuid primary key default gen_random_uuid(),
  camp_org_id         uuid not null references public.camp_orgs (id) on delete cascade,
  name                text not null,
  address             text,
  city                text,
  area                text,                       -- neighborhood / region text
  lat                 double precision check (lat between -90 and 90),
  lng                 double precision check (lng between -180 and 180),
  geog                extensions.geography(point, 4326)
                      generated always as (
                        case when lat is not null and lng is not null
                          then extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography
                        end
                      ) stored,
  location_precision  text not null default 'exact' check (location_precision in ('exact', 'approximate', 'unknown')),
  parking_notes       text,
  transit_notes       text,
  ada_features        text[] not null default '{}' check (public.valid_ada_features(ada_features)),
  sort                integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (camp_org_id, name)
);
create index locations_geog_idx on public.locations using gist (geog);
create index locations_camp_idx on public.locations (camp_org_id);

-- ---------------------------------------------------------------------------
-- Programs, sessions, add-ons
-- ---------------------------------------------------------------------------
create or replace function public.valid_camp_types(types text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(types <@ array[
    'Sports', 'STEM/Coding', 'Arts & Crafts', 'Music', 'Theater & Dance', 'Outdoor & Nature',
    'Academic/Tutoring', 'Language', 'Cooking', 'Faith-based', 'Specialty/Adventure',
    'Day camp general', 'Overnight'
  ]::text[], true);
$$;

create table public.programs (
  id                      uuid primary key default gen_random_uuid(),
  camp_org_id             uuid not null references public.camp_orgs (id) on delete cascade,
  location_id             uuid references public.locations (id) on delete set null,
  program_kind            text not null default 'camp' check (program_kind in ('camp', 'afterschool', 'class', 'league')),
  name                    text not null,
  slug                    text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description             text,
  camp_types              text[] not null default '{}' check (public.valid_camp_types(camp_types)),
  sports                  text[] not null default '{}',     -- sub-sports, e.g. {soccer}
  min_age                 integer check (min_age between 0 and 30),
  max_age                 integer check (max_age between 0 and 30),
  min_grade               integer check (min_grade between -1 and 12),   -- -1 = Pre-K, 0 = K
  max_grade               integer check (max_grade between -1 and 12),
  ages_display            text,                                -- original text, e.g. "Rising grades K–6"
  day_or_overnight        text check (day_or_overnight in ('day', 'overnight', 'both')),
  gender                  text not null default 'coed' check (gender in ('coed', 'girls', 'boys')),
  skill_level             text,
  what_to_bring           text,
  photos                  text[] not null default '{}',
  inclusion_notes         text,
  ada_features            text[] not null default '{}' check (public.valid_ada_features(ada_features)),
  meals_provided          boolean not null default false,
  transportation          boolean not null default false,
  licensed_childcare      boolean not null default false,
  schedule_notes          text,                                -- free text for listings without sessions
  cancellation_policy     text,
  deposit_cents           integer check (deposit_cents >= 0),
  status                  text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  season                  text not null default 'summer_2027',
  copied_from_program_id  uuid references public.programs (id) on delete set null,
  search_vector           tsvector,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique (camp_org_id, slug),
  check (min_age is null or max_age is null or min_age <= max_age),
  check (min_grade is null or max_grade is null or min_grade <= max_grade)
);
create index programs_camp_idx on public.programs (camp_org_id);
create index programs_status_idx on public.programs (status, season);
create index programs_types_idx on public.programs using gin (camp_types);
create index programs_ada_idx on public.programs using gin (ada_features);
create index programs_search_idx on public.programs using gin (search_vector);
create index programs_name_trgm on public.programs using gin (name extensions.gin_trgm_ops);

create table public.sessions (
  id                       uuid primary key default gen_random_uuid(),
  program_id               uuid not null references public.programs (id) on delete cascade,
  name                     text not null,
  start_date               date not null,
  end_date                 date not null,
  days_of_week             smallint[] not null default '{1,2,3,4,5}',   -- ISO: 1 = Monday … 7 = Sunday
  start_time               time,
  end_time                 time,
  schedule_type            text not null default 'full_day'
                           check (schedule_type in ('full_day', 'half_day_am', 'half_day_pm', 'overnight')),
  capacity                 integer not null check (capacity >= 0),
  held_spots               integer not null default 0 check (held_spots >= 0),
  waitlist_capacity        integer not null default 0 check (waitlist_capacity >= 0),
  price_cents              integer not null check (price_cents >= 0),
  early_bird_price_cents   integer check (early_bird_price_cents >= 0),
  early_bird_deadline      date,
  registration_opens_at    timestamptz,
  registration_closes_at   timestamptz,
  status                   text not null default 'open' check (status in ('draft', 'open', 'closed', 'cancelled')),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  check (end_date >= start_date),
  check (days_of_week <@ '{1,2,3,4,5,6,7}'::smallint[]),
  check (early_bird_price_cents is null or early_bird_price_cents <= price_cents)
);
create index sessions_program_idx on public.sessions (program_id);
create index sessions_dates_idx on public.sessions (start_date, end_date);

create table public.session_addons (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.sessions (id) on delete cascade,
  kind         text not null check (kind in ('before_care', 'after_care', 'lunch', 'bus', 'other')),
  name         text not null,
  price_cents  integer not null check (price_cents >= 0),
  start_time   time,
  end_time     time,
  capacity     integer check (capacity >= 0),
  created_at   timestamptz not null default now()
);
create index session_addons_session_idx on public.session_addons (session_id);

-- ---------------------------------------------------------------------------
-- Pricing rules, questions, waivers
-- ---------------------------------------------------------------------------
create table public.discounts (
  id           uuid primary key default gen_random_uuid(),
  camp_org_id  uuid not null references public.camp_orgs (id) on delete cascade,
  type         text not null check (type in ('sibling', 'multi_week', 'promo_code', 'scholarship')),
  value_type   text not null check (value_type in ('pct', 'fixed')),
  value        numeric(10, 2) not null check (value > 0),
  code         text,
  rules        jsonb not null default '{}'::jsonb,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  check ((type in ('promo_code', 'scholarship')) = (code is not null)),
  check (value_type <> 'pct' or value <= 100)
);
create unique index discounts_code_idx on public.discounts (camp_org_id, upper(code)) where code is not null;

create table public.questions (
  id           uuid primary key default gen_random_uuid(),
  scope        text not null check (scope in ('common', 'camp')),
  camp_org_id  uuid references public.camp_orgs (id) on delete cascade,
  key          text,   -- stable key for common questions (answers reused across camps)
  label        text not null,
  type         text not null check (type in ('text', 'long_text', 'select', 'multi', 'checkbox', 'date', 'file', 'signature')),
  options      jsonb,
  required     boolean not null default false,
  created_at   timestamptz not null default now(),
  check ((scope = 'common') = (camp_org_id is null))
);
create unique index questions_common_key_idx on public.questions (key) where scope = 'common';

create table public.program_questions (
  program_id   uuid not null references public.programs (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete cascade,
  sort         integer not null default 0,
  required     boolean,   -- overrides question.required when set
  primary key (program_id, question_id)
);

create table public.waivers (
  id                  uuid primary key default gen_random_uuid(),
  camp_org_id         uuid not null references public.camp_orgs (id) on delete cascade,
  title               text not null,
  body_md             text not null,
  version             integer not null default 1 check (version >= 1),
  requires_signature  boolean not null default true,
  active              boolean not null default true,
  created_at          timestamptz not null default now(),
  unique (camp_org_id, title, version)
);

-- ---------------------------------------------------------------------------
-- Communications and statements
-- ---------------------------------------------------------------------------
create table public.messages (
  id            uuid primary key default gen_random_uuid(),
  camp_org_id   uuid not null references public.camp_orgs (id) on delete cascade,
  audience      text not null check (audience in ('session', 'program', 'all')),
  session_id    uuid references public.sessions (id) on delete set null,
  program_id    uuid references public.programs (id) on delete set null,
  subject       text not null,
  body          text not null,
  scheduled_for timestamptz,
  sent_at       timestamptz,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index messages_camp_idx on public.messages (camp_org_id, created_at desc);

create table public.commission_statements (
  id            uuid primary key default gen_random_uuid(),
  camp_org_id   uuid not null references public.camp_orgs (id) on delete cascade,
  period_start  date not null,
  period_end    date not null,
  gross_cents   bigint not null default 0,
  fee_cents     bigint not null default 0,
  status        text not null default 'draft' check (status in ('draft', 'issued', 'paid')),
  created_at    timestamptz not null default now(),
  unique (camp_org_id, period_start, period_end)
);

-- updated_at triggers
create trigger camp_orgs_touch before update on public.camp_orgs for each row execute function public.touch_updated_at();
create trigger camp_org_private_touch before update on public.camp_org_private for each row execute function public.touch_updated_at();
create trigger locations_touch before update on public.locations for each row execute function public.touch_updated_at();
create trigger programs_touch before update on public.programs for each row execute function public.touch_updated_at();
create trigger sessions_touch before update on public.sessions for each row execute function public.touch_updated_at();

-- Every camp gets a private row with the platform default commission.
create or replace function public.create_camp_org_private()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.camp_org_private (camp_org_id, commission_pct)
  select new.id,
         case when new.is_nonprofit then s.nonprofit_commission_pct else s.default_commission_pct end
  from public.platform_settings s
  on conflict (camp_org_id) do nothing;
  return new;
end;
$$;
create trigger camp_orgs_create_private after insert on public.camp_orgs
  for each row execute function public.create_camp_org_private();
