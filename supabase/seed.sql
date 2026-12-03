-- Local development seed (runs on `supabase db reset`).
-- Lets you sign up as an admin locally with this email. Never used in production.
insert into public.admin_allowlist (email) values ('admin@piocamp.test')
on conflict do nothing;
