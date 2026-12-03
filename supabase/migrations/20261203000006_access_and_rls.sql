-- Phase 1: access helpers + row level security for every table.
--
-- Rules (spec sections 4 and 10):
--   * A camp never reads another camp's private data.
--   * A camp sees a child (and that child's household contacts) only while the child has a
--     confirmed or waitlisted registration with that camp, until N months after the session
--     ends (platform_settings.camp_child_access_months, default 12).
--   * Families see only their own household.
--   * Anonymous visitors see only live camps and published programs.
--   * Admins see everything.

-- ---------------------------------------------------------------------------
-- Lock down anon by default; grant back only the public catalog below.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- ---------------------------------------------------------------------------
-- Helpers (security definer so policies can call them without RLS recursion)
-- ---------------------------------------------------------------------------
create or replace function public.my_household_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select household_id from public.household_members where user_id = auth.uid();
$$;

create or replace function public.is_household_member(p_household uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.household_members where household_id = p_household and user_id = auth.uid());
$$;

create or replace function public.is_household_owner(p_household uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.household_members
                 where household_id = p_household and user_id = auth.uid() and role = 'owner');
$$;

create or replace function public.has_camp_role(p_camp uuid, p_roles text[] default array['owner', 'manager', 'staff'])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.camp_staff
                 where camp_org_id = p_camp and user_id = auth.uid() and role = any (p_roles));
$$;

create or replace function public.camp_of_program(p_program uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select camp_org_id from public.programs where id = p_program;
$$;

create or replace function public.camp_of_session(p_session uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select p.camp_org_id from public.sessions s join public.programs p on p.id = s.program_id where s.id = p_session;
$$;

create or replace function public.camp_is_live(p_camp uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.camp_orgs where id = p_camp and status = 'live');
$$;

create or replace function public.program_is_public(p_program uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.programs p join public.camp_orgs c on c.id = p.camp_org_id
                 where p.id = p_program and p.status = 'published' and c.status = 'live');
$$;

-- Does the current user's camp have an active registration for this child?
create or replace function public.camp_can_view_child(p_child uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.registrations r
    join public.sessions s on s.id = r.session_id
    join public.programs p on p.id = s.program_id
    join public.camp_staff cs on cs.camp_org_id = p.camp_org_id and cs.user_id = auth.uid()
    cross join public.platform_settings ps
    where r.child_id = p_child
      and r.status in ('confirmed', 'waitlisted')
      and s.end_date >= (current_date - make_interval(months => ps.camp_child_access_months))::date
  );
$$;

create or replace function public.camp_can_view_household(p_household uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.children c where c.household_id = p_household and public.camp_can_view_child(c.id));
$$;

create or replace function public.can_view_child(p_child uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin()
      or exists (select 1 from public.children c where c.id = p_child and public.is_household_member(c.household_id))
      or public.camp_can_view_child(p_child);
$$;

create or replace function public.is_family_user()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select role in ('family_owner', 'family_member') from public.profiles where id = auth.uid()), false);
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'my_household_ids()', 'is_household_member(uuid)', 'is_household_owner(uuid)', 'has_camp_role(uuid, text[])',
    'camp_of_program(uuid)', 'camp_of_session(uuid)', 'camp_can_view_child(uuid)', 'camp_can_view_household(uuid)',
    'can_view_child(uuid)', 'is_family_user()'
  ] loop
    -- Callable by anon too: every helper answers about the *current* user (false for anon),
    -- and policies shared with anon call them.
    execute format('revoke execute on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
-- Used by anon-visible policies.
grant execute on function public.camp_is_live(uuid) to anon, authenticated;
grant execute on function public.program_is_public(uuid) to anon, authenticated;
grant execute on function public.is_admin() to anon;  -- returns false for anon; lets shared policies run

-- ---------------------------------------------------------------------------
-- Guard columns only admins (or trusted server code) may change.
-- ---------------------------------------------------------------------------
create or replace function public.guard_camp_org_admin_columns()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_admin() or public.is_service_role() then
    return new;
  end if;
  if new.status is distinct from old.status
     or new.listing_status is distinct from old.listing_status
     or new.is_demo is distinct from old.is_demo
     or new.is_featured is distinct from old.is_featured
     or new.slug is distinct from old.slug
     or new.claimed_by_user_id is distinct from old.claimed_by_user_id
     or new.claimed_at is distinct from old.claimed_at
     or new.data_confidence is distinct from old.data_confidence
     or new.source_url is distinct from old.source_url
     or new.last_verified_at is distinct from old.last_verified_at then
    raise exception 'Only PioCamp admins can change a camp''s status, listing or verification fields.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger camp_orgs_guard before update on public.camp_orgs
  for each row execute function public.guard_camp_org_admin_columns();

create or replace function public.guard_camp_private_admin_columns()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if public.is_admin() or public.is_service_role() then
    return new;
  end if;
  if new.commission_pct is distinct from old.commission_pct
     or new.stripe_account_id is distinct from old.stripe_account_id then
    raise exception 'Commission and Stripe account can only be changed by PioCamp.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger camp_org_private_guard before update on public.camp_org_private
  for each row execute function public.guard_camp_private_admin_columns();

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'camp_orgs', 'camp_org_private', 'camp_staff', 'locations', 'programs', 'sessions', 'session_addons',
    'discounts', 'questions', 'program_questions', 'waivers', 'messages', 'commission_statements',
    'households', 'household_members', 'guardians', 'emergency_contacts', 'authorized_pickups', 'children',
    'child_health', 'child_documents', 'interest_flags', 'saved_camps', 'saved_searches',
    'carts', 'cart_items', 'orders', 'registrations', 'waitlist_entries', 'reviews'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Public catalog: anon may read (rows still filtered by policies).
grant select on public.camp_orgs, public.locations, public.programs, public.sessions, public.session_addons,
  public.discounts, public.questions, public.program_questions, public.waivers, public.reviews to anon;

-- child_health: no direct access at all. Use the RPCs in migration 000007.
revoke all on public.child_health from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Camp-side policies
-- ---------------------------------------------------------------------------
create policy "camp_orgs: public reads live camps" on public.camp_orgs for select to anon, authenticated
  using (status = 'live' or public.has_camp_role(id) or public.is_admin());
create policy "camp_orgs: admins create" on public.camp_orgs for insert to authenticated
  with check ((select public.is_admin()));
create policy "camp_orgs: owners/managers update" on public.camp_orgs for update to authenticated
  using (public.has_camp_role(id, array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(id, array['owner', 'manager']) or (select public.is_admin()));
create policy "camp_orgs: admins delete" on public.camp_orgs for delete to authenticated
  using ((select public.is_admin()));

-- Billing/payout data: owners only (managers have no payout access, spec section 4).
create policy "camp_private: owners read" on public.camp_org_private for select to authenticated
  using (public.has_camp_role(camp_org_id, array['owner']) or (select public.is_admin()));
create policy "camp_private: owners update" on public.camp_org_private for update to authenticated
  using (public.has_camp_role(camp_org_id, array['owner']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner']) or (select public.is_admin()));

create policy "camp_staff: team reads team" on public.camp_staff for select to authenticated
  using (user_id = (select auth.uid()) or public.has_camp_role(camp_org_id) or (select public.is_admin()));
create policy "camp_staff: owners manage" on public.camp_staff for all to authenticated
  using (public.has_camp_role(camp_org_id, array['owner']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner']) or (select public.is_admin()));

create policy "locations: public reads live" on public.locations for select to anon, authenticated
  using (public.camp_is_live(camp_org_id) or public.has_camp_role(camp_org_id) or public.is_admin());
create policy "locations: owners/managers write" on public.locations for all to authenticated
  using (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()));

create policy "programs: public reads published" on public.programs for select to anon, authenticated
  using ((status = 'published' and public.camp_is_live(camp_org_id)) or public.has_camp_role(camp_org_id) or public.is_admin());
create policy "programs: owners/managers write" on public.programs for all to authenticated
  using (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()));

create policy "sessions: public reads published" on public.sessions for select to anon, authenticated
  using ((status <> 'draft' and public.program_is_public(program_id))
         or public.has_camp_role(public.camp_of_program(program_id)) or public.is_admin());
create policy "sessions: owners/managers write" on public.sessions for all to authenticated
  using (public.has_camp_role(public.camp_of_program(program_id), array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(public.camp_of_program(program_id), array['owner', 'manager']) or (select public.is_admin()));

create policy "addons: public reads published" on public.session_addons for select to anon, authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id));  -- inherits sessions' RLS
create policy "addons: owners/managers write" on public.session_addons for all to authenticated
  using (public.has_camp_role(public.camp_of_session(session_id), array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(public.camp_of_session(session_id), array['owner', 'manager']) or (select public.is_admin()));

-- Promo and scholarship codes are never listed publicly; they're checked server-side at checkout.
create policy "discounts: public reads automatic discounts" on public.discounts for select to anon, authenticated
  using ((active and type in ('sibling', 'multi_week') and public.camp_is_live(camp_org_id))
         or public.has_camp_role(camp_org_id, array['owner', 'manager']) or public.is_admin());
create policy "discounts: owners/managers write" on public.discounts for all to authenticated
  using (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()));

create policy "questions: read" on public.questions for select to anon, authenticated
  using (scope = 'common' or public.camp_is_live(camp_org_id) or public.has_camp_role(camp_org_id) or public.is_admin());
create policy "questions: admins write common, camps write own" on public.questions for all to authenticated
  using ((scope = 'common' and (select public.is_admin()))
         or (scope = 'camp' and (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))))
  with check ((scope = 'common' and (select public.is_admin()))
              or (scope = 'camp' and (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))));

create policy "program_questions: read" on public.program_questions for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id));  -- inherits programs' RLS
create policy "program_questions: owners/managers write" on public.program_questions for all to authenticated
  using (public.has_camp_role(public.camp_of_program(program_id), array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(public.camp_of_program(program_id), array['owner', 'manager']) or (select public.is_admin()));

create policy "waivers: read" on public.waivers for select to anon, authenticated
  using (public.camp_is_live(camp_org_id) or public.has_camp_role(camp_org_id) or public.is_admin());
create policy "waivers: owners/managers write" on public.waivers for all to authenticated
  using (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()));

create policy "messages: camp team reads" on public.messages for select to authenticated
  using (public.has_camp_role(camp_org_id) or (select public.is_admin()));
create policy "messages: camp team sends" on public.messages for insert to authenticated
  with check (public.has_camp_role(camp_org_id) or (select public.is_admin()));
create policy "messages: owners/managers edit" on public.messages for update to authenticated
  using (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()));
create policy "messages: owners/managers delete" on public.messages for delete to authenticated
  using (public.has_camp_role(camp_org_id, array['owner', 'manager']) or (select public.is_admin()));

create policy "statements: owners read" on public.commission_statements for select to authenticated
  using (public.has_camp_role(camp_org_id, array['owner']) or (select public.is_admin()));
create policy "statements: admins write" on public.commission_statements for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Family-side policies
-- ---------------------------------------------------------------------------
create policy "households: members, registered camps, admins read" on public.households for select to authenticated
  using (public.is_household_member(id) or public.camp_can_view_household(id) or (select public.is_admin()));
create policy "households: family users create their own" on public.households for insert to authenticated
  with check (created_by = (select auth.uid()) and (select public.is_family_user()));
create policy "households: members update" on public.households for update to authenticated
  using (public.is_household_member(id)) with check (public.is_household_member(id));
create policy "households: owners delete" on public.households for delete to authenticated
  using (public.is_household_owner(id) or (select public.is_admin()));

create policy "household_members: members read" on public.household_members for select to authenticated
  using (public.is_household_member(household_id) or (select public.is_admin()));
create policy "household_members: owners manage" on public.household_members for all to authenticated
  using (public.is_household_owner(household_id)) with check (public.is_household_owner(household_id));

-- Contacts: household members manage; camps with a registered child (and admins) can read.
do $$
declare t text;
begin
  foreach t in array array['guardians', 'emergency_contacts', 'authorized_pickups'] loop
    execute format($p$
      create policy "%1$s: members manage" on public.%1$I for all to authenticated
        using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
      create policy "%1$s: registered camps and admins read" on public.%1$I for select to authenticated
        using (public.camp_can_view_household(household_id) or (select public.is_admin()));
    $p$, t);
  end loop;
end $$;

create policy "children: members manage" on public.children for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy "children: registered camps and admins read" on public.children for select to authenticated
  using (public.camp_can_view_child(id) or (select public.is_admin()));

create policy "child_documents: members manage" on public.child_documents for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and public.is_household_member(c.household_id)))
  with check (exists (select 1 from public.children c where c.id = child_id and public.is_household_member(c.household_id)));
create policy "child_documents: registered camps and admins read" on public.child_documents for select to authenticated
  using (public.camp_can_view_child(child_id) or (select public.is_admin()));

do $$
declare t text;
begin
  foreach t in array array['interest_flags', 'saved_camps', 'saved_searches', 'carts'] loop
    execute format($p$
      create policy "%1$s: members manage" on public.%1$I for all to authenticated
        using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
    $p$, t);
  end loop;
end $$;
create policy "interest_flags: admins read" on public.interest_flags for select to authenticated using ((select public.is_admin()));
create policy "saved_camps: admins read" on public.saved_camps for select to authenticated using ((select public.is_admin()));

create policy "cart_items: members manage" on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and public.is_household_member(c.household_id)))
  with check (
    exists (select 1 from public.carts c where c.id = cart_id and public.is_household_member(c.household_id))
    and exists (select 1 from public.children ch join public.carts c on c.household_id = ch.household_id
                where ch.id = child_id and c.id = cart_id)
  );

-- Orders and registrations are created by trusted server code at checkout (service role), not by browsers.
create policy "orders: members and admins read" on public.orders for select to authenticated
  using (public.is_household_member(household_id) or (select public.is_admin()));

create policy "registrations: family, camp team, admins read" on public.registrations for select to authenticated
  using (
    exists (select 1 from public.children c where c.id = child_id and public.is_household_member(c.household_id))
    or public.has_camp_role(public.camp_of_session(session_id))
    or (select public.is_admin())
  );
-- Camp team (incl. staff) can record check-in/out; column grants below limit what can change.
create policy "registrations: camp team updates attendance" on public.registrations for update to authenticated
  using (public.has_camp_role(public.camp_of_session(session_id)) or (select public.is_admin()))
  with check (public.has_camp_role(public.camp_of_session(session_id)) or (select public.is_admin()));
revoke insert, update, delete on public.registrations from authenticated;
grant update (checked_in_dates, checked_out_dates) on public.registrations to authenticated;
revoke insert, update, delete on public.orders from authenticated;

create policy "waitlist: family, camp team, admins read" on public.waitlist_entries for select to authenticated
  using (
    exists (select 1 from public.children c where c.id = child_id and public.is_household_member(c.household_id))
    or public.has_camp_role(public.camp_of_session(session_id))
    or (select public.is_admin())
  );
create policy "waitlist: owners/managers manage" on public.waitlist_entries for all to authenticated
  using (public.has_camp_role(public.camp_of_session(session_id), array['owner', 'manager']) or (select public.is_admin()))
  with check (public.has_camp_role(public.camp_of_session(session_id), array['owner', 'manager']) or (select public.is_admin()));

create policy "reviews: published, own, admins read" on public.reviews for select to anon, authenticated
  using (status = 'published' or public.is_household_member(household_id) or public.is_admin());
create policy "reviews: families submit" on public.reviews for insert to authenticated
  with check (public.is_household_member(household_id) and status = 'pending');
create policy "reviews: admins moderate" on public.reviews for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "reviews: families or admins delete" on public.reviews for delete to authenticated
  using (public.is_household_member(household_id) or (select public.is_admin()));
