-- "Has scholarships" becomes "Financial aid available" (Tim, 2026-12-03): it covers scholarships
-- and childcare assistance such as Colorado's CCAP.
alter table public.camp_orgs rename column has_scholarships to has_financial_aid;
alter table public.camp_orgs rename column scholarships_note to financial_aid_note;
comment on column public.camp_orgs.has_financial_aid is 'Financial aid available: scholarships, sliding scale or childcare assistance (e.g. CCAP).';
comment on column public.camp_orgs.financial_aid_note is 'Free text, e.g. "yes (Access to Awe Fund)" or "CCAP — Daily option CCAP-approved".';
create index camp_orgs_financial_aid_idx on public.camp_orgs (has_financial_aid) where has_financial_aid;
