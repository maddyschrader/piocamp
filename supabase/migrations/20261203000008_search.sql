-- Phase 1: full-text search on programs (camp name, program name, types, description).
-- Fuzzy matching uses the trigram indexes created with the tables.

create or replace function public.program_search_document(p public.programs, camp_name text)
returns tsvector
language sql stable set search_path = ''
as $$
  select
    setweight(to_tsvector('english', extensions.unaccent(coalesce(camp_name, ''))), 'A') ||
    setweight(to_tsvector('english', extensions.unaccent(coalesce(p.name, ''))), 'A') ||
    setweight(to_tsvector('english', array_to_string(p.camp_types || p.sports, ' ')), 'B') ||
    setweight(to_tsvector('english', extensions.unaccent(coalesce(p.description, ''))), 'C') ||
    setweight(to_tsvector('english', extensions.unaccent(coalesce(p.inclusion_notes, '') || ' ' || coalesce(p.schedule_notes, ''))), 'D');
$$;

create or replace function public.programs_refresh_search()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.search_vector := public.program_search_document(
    new, (select name from public.camp_orgs where id = new.camp_org_id));
  return new;
end;
$$;
create trigger programs_search before insert or update on public.programs
  for each row execute function public.programs_refresh_search();

-- Renaming a camp re-indexes its programs.
create or replace function public.camp_orgs_refresh_program_search()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.programs p set search_vector = public.program_search_document(p, new.name)
  where p.camp_org_id = new.id;
  return null;
end;
$$;
create trigger camp_orgs_search after update of name on public.camp_orgs
  for each row execute function public.camp_orgs_refresh_program_search();
