-- Phase 1: extensions, platform settings, audit log.

create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Single-row platform settings, editable by admins.
create table public.platform_settings (
  id                         boolean primary key default true check (id),
  default_commission_pct     numeric(5, 2) not null default 10.00 check (default_commission_pct between 0 and 100),
  nonprofit_commission_pct   numeric(5, 2) not null default 10.00 check (nonprofit_commission_pct between 0 and 100),
  -- Camps keep access to a registered child's data this long after the session ends (spec section 10).
  camp_child_access_months   integer not null default 12 check (camp_child_access_months between 0 and 120),
  updated_at                 timestamptz not null default now()
);
insert into public.platform_settings (id) values (true);

alter table public.platform_settings enable row level security;
create policy "settings: anyone signed in can read" on public.platform_settings
  for select to authenticated using (true);
create policy "settings: admins update" on public.platform_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.platform_settings from anon, authenticated;
grant select, update on public.platform_settings to authenticated;

-- Append-only audit log. Written through public.write_audit(); never updated or deleted.
create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references auth.users (id) on delete set null,
  action      text not null,
  entity      text not null,
  entity_id   text,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id);
create index audit_log_actor_idx on public.audit_log (actor_id, created_at desc);

alter table public.audit_log enable row level security;
create policy "audit: admins read" on public.audit_log
  for select to authenticated using ((select public.is_admin()));
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.write_audit(p_action text, p_entity text, p_entity_id text, p_metadata jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_log (actor_id, action, entity, entity_id, metadata)
  values (auth.uid(), p_action, p_entity, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
$$;
revoke execute on function public.write_audit(text, text, text, jsonb) from public, anon;

-- True when the request is made with the service role key (seed scripts, trusted server code).
create or replace function public.is_service_role()
returns boolean
language sql
stable
set search_path = ''
as $$
  -- Use the JWT claim (set by PostgREST, can't be forged by clients) and session_user (a direct
  -- psql/migration connection). NOT current_user: inside a security definer function that is the
  -- function owner (postgres) for every caller.
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role' or session_user = 'postgres';
$$;

-- URL-safe slug: "Denver Zoo – Safari Camp" -> "denver-zoo-safari-camp", "Kate's" -> "kates".
-- Must match slugify() in src/lib/slug.ts.
create or replace function public.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(
    regexp_replace(lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(value, ''))), '[''’]', '', 'g'),
    '[^a-z0-9]+', '-', 'g'));
$$;
