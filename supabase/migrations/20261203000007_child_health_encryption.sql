-- Phase 1: encrypted child health records (spec section 10).
--
-- The record is stored as one pgcrypto-encrypted JSON blob. The key is a random secret kept
-- in Supabase Vault (itself encrypted at rest). App users can't touch the table; they go
-- through the two functions below, which apply the same access rules as children and write
-- an audit_log entry whenever a camp or admin reads a child's health record.

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'child_health_key') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'child_health_key',
      'Encrypts public.child_health records. Rotating it requires re-encrypting every row.'
    );
  end if;
end $$;

create or replace function public.child_health_key()
returns text
language sql stable security definer set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'child_health_key';
$$;
revoke execute on function public.child_health_key() from public, anon, authenticated;

-- Fields a health record may contain (spec section 5).
create or replace function public.child_health_fields()
returns text[]
language sql immutable set search_path = ''
as $$
  select array[
    'allergies', 'medications', 'dietary_needs', 'medical_conditions', 'accessibility_needs',
    'physician_name', 'physician_phone', 'insurance_provider', 'insurance_policy'
  ];
$$;

create or replace function public.upsert_child_health(p_child uuid, p_data jsonb, p_mark_reviewed boolean default true)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  bad_keys text[];
begin
  if not (public.is_service_role()
          or exists (select 1 from public.children c where c.id = p_child and public.is_household_member(c.household_id))) then
    raise exception 'Only the child''s family can update health information.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_data) <> 'object' then
    raise exception 'Health data must be a JSON object.' using errcode = '22023';
  end if;
  select array_agg(k) into bad_keys from jsonb_object_keys(p_data) k where k <> all (public.child_health_fields());
  if bad_keys is not null then
    raise exception 'Unknown health fields: %', array_to_string(bad_keys, ', ') using errcode = '22023';
  end if;

  insert into public.child_health (child_id, data_encrypted, last_reviewed_at, updated_at)
  values (p_child,
          extensions.pgp_sym_encrypt(p_data::text, public.child_health_key()),
          case when p_mark_reviewed then now() end,
          now())
  on conflict (child_id) do update
    set data_encrypted = excluded.data_encrypted,
        last_reviewed_at = coalesce(excluded.last_reviewed_at, public.child_health.last_reviewed_at),
        updated_at = now();
end;
$$;

-- Returns {"data": {...}, "last_reviewed_at": ...} or null if there's no record.
create or replace function public.get_child_health(p_child uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  is_family boolean;
  rec public.child_health%rowtype;
begin
  is_family := exists (select 1 from public.children c where c.id = p_child and public.is_household_member(c.household_id));

  if not (is_family or public.is_service_role() or public.is_admin() or public.camp_can_view_child(p_child)) then
    raise exception 'You don''t have access to this child''s health information.' using errcode = '42501';
  end if;

  if not is_family and not public.is_service_role() then
    perform public.write_audit('view', 'child_health', p_child::text,
      jsonb_build_object('as', case when public.is_admin() then 'admin' else 'camp' end));
  end if;

  select * into rec from public.child_health where child_id = p_child;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'data', extensions.pgp_sym_decrypt(rec.data_encrypted, public.child_health_key())::jsonb,
    'last_reviewed_at', rec.last_reviewed_at
  );
end;
$$;

revoke execute on function public.upsert_child_health(uuid, jsonb, boolean) from public, anon;
revoke execute on function public.get_child_health(uuid) from public, anon;
grant execute on function public.upsert_child_health(uuid, jsonb, boolean) to authenticated, service_role;
grant execute on function public.get_child_health(uuid) to authenticated, service_role;
