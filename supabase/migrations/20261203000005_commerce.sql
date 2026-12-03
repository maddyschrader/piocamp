-- Phase 1: cart, orders, registrations, waitlists, reviews (spec section 5).

create table public.carts (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete cascade,
  status        text not null default 'open' check (status in ('open', 'checked_out', 'abandoned')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index carts_one_open_idx on public.carts (household_id) where status = 'open';

create table public.cart_items (
  id           uuid primary key default gen_random_uuid(),
  cart_id      uuid not null references public.carts (id) on delete cascade,
  child_id     uuid not null references public.children (id) on delete cascade,
  session_id   uuid not null references public.sessions (id) on delete cascade,
  addon_ids    uuid[] not null default '{}',
  price_cents  integer not null check (price_cents >= 0),
  created_at   timestamptz not null default now(),
  unique (cart_id, child_id, session_id)
);

create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households (id) on delete restrict,
  total_cents   integer not null check (total_cents >= 0),
  status        text not null default 'pending' check (status in ('pending', 'paid', 'partially_refunded', 'refunded', 'failed', 'cancelled')),
  created_at    timestamptz not null default now()
);
create index orders_household_idx on public.orders (household_id, created_at desc);

create table public.registrations (
  id                        uuid primary key default gen_random_uuid(),
  order_id                  uuid references public.orders (id) on delete set null,
  child_id                  uuid not null references public.children (id) on delete restrict,
  session_id                uuid not null references public.sessions (id) on delete restrict,
  status                    text not null default 'pending'
                            check (status in ('pending', 'confirmed', 'waitlisted', 'cancelled', 'refunded')),
  addon_ids                 uuid[] not null default '{}',
  answers                   jsonb not null default '{}'::jsonb,
  waiver_signatures         jsonb not null default '[]'::jsonb,
  price_cents               integer not null default 0 check (price_cents >= 0),
  discount_cents            integer not null default 0 check (discount_cents >= 0),
  commission_cents          integer not null default 0 check (commission_cents >= 0),
  stripe_payment_intent_id  text,
  checked_in_dates          date[] not null default '{}',
  checked_out_dates         date[] not null default '{}',
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);
create index registrations_session_idx on public.registrations (session_id, status);
create index registrations_child_idx on public.registrations (child_id);
-- A child can hold only one live registration per session.
create unique index registrations_one_live_idx on public.registrations (child_id, session_id)
  where status in ('pending', 'confirmed', 'waitlisted');

create table public.waitlist_entries (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  child_id    uuid not null references public.children (id) on delete cascade,
  position    integer not null check (position >= 1),
  offered_at  timestamptz,
  expires_at  timestamptz,
  created_at  timestamptz not null default now(),
  unique (session_id, child_id)
);

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  program_id    uuid not null references public.programs (id) on delete cascade,
  household_id  uuid not null references public.households (id) on delete cascade,
  rating        smallint not null check (rating between 1 and 5),
  body          text,
  status        text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  created_at    timestamptz not null default now(),
  unique (program_id, household_id)
);

create trigger carts_touch before update on public.carts for each row execute function public.touch_updated_at();
create trigger registrations_touch before update on public.registrations for each row execute function public.touch_updated_at();
