-- Upsert hàng loạt cho import nguồn đối chiếu (nhanh, nguyên tử theo lô). Chỉ service_role gọi, sau khi API đã kiểm quyền.
create or replace function public.qlcl_technique_upsert_reference_v1(p_appendix smallint, p_rows jsonb, p_user uuid)
returns table(inserted bigint, updated bigint)
language sql security invoker set search_path = public as $$
  with src as (
    select distinct on (lower(btrim(r->>'code'))) btrim(r->>'code') as code, btrim(r->>'name') as name,
      nullif(btrim(r->>'chapter'), '') as chapter, nullif(btrim(r->>'technique_class'), '') as technique_class
    from jsonb_array_elements(p_rows) r where btrim(coalesce(r->>'code', '')) <> '' and btrim(coalesce(r->>'name', '')) <> ''
  ), up as (
    insert into public.technique_reference_items(appendix, code, name, chapter, technique_class, created_by)
    select p_appendix, code, name, chapter, technique_class, p_user from src
    on conflict (appendix, lower(code)) do update
      set name = excluded.name, chapter = coalesce(excluded.chapter, public.technique_reference_items.chapter),
          technique_class = coalesce(excluded.technique_class, public.technique_reference_items.technique_class), updated_at = now()
    returning (xmax = 0) as is_insert
  )
  select count(*) filter (where is_insert), count(*) filter (where not is_insert) from up;
$$;

create or replace function public.qlcl_technique_upsert_mappings_v1(p_rows jsonb)
returns table(linked bigint, missing bigint)
language sql security invoker set search_path = public as $$
  with src as (
    select distinct lower(btrim(r->>'pl1_code')) as c1, lower(btrim(r->>'pl2_code')) as c2 from jsonb_array_elements(p_rows) r
  ), j as (
    select i1.id as pl1_id, i2.id as pl2_id from src
    left join public.technique_reference_items i1 on i1.appendix = 1 and lower(i1.code) = src.c1
    left join public.technique_reference_items i2 on i2.appendix = 2 and lower(i2.code) = src.c2
  ), ins as (
    insert into public.technique_reference_mappings(pl1_id, pl2_id)
    select pl1_id, pl2_id from j where pl1_id is not null and pl2_id is not null
    on conflict (pl1_id, pl2_id) do nothing returning 1
  )
  select (select count(*) from j where pl1_id is not null and pl2_id is not null), (select count(*) from j where pl1_id is null or pl2_id is null);
$$;

create or replace function public.qlcl_technique_upsert_sources_v1(p_organization_id uuid, p_source text, p_rows jsonb, p_user uuid)
returns table(inserted bigint, updated bigint)
language sql security invoker set search_path = public as $$
  with src as (
    select distinct on (lower(btrim(r->>'code'))) btrim(r->>'code') as code, nullif(btrim(r->>'name'), '') as name,
      nullif(btrim(r->>'ref_code'), '') as ref_code, (r->>'price_bhyt')::numeric as price_bhyt, (r->>'price_fee')::numeric as price_fee,
      nullif(btrim(r->>'decision_ref'), '') as decision_ref, nullif(r->>'decision_date', '')::date as decision_date,
      nullif(btrim(r->>'department_name'), '') as department_name
    from jsonb_array_elements(p_rows) r where btrim(coalesce(r->>'code', '')) <> ''
  ), up as (
    insert into public.technique_source_records(organization_id, source, code, name, ref_code, price_bhyt, price_fee, decision_ref, decision_date, department_name, imported_by)
    select p_organization_id, p_source, code, name, ref_code, price_bhyt, price_fee, decision_ref, decision_date, department_name, p_user from src
    on conflict (organization_id, source, lower(code)) do update
      set name = coalesce(excluded.name, public.technique_source_records.name), ref_code = coalesce(excluded.ref_code, public.technique_source_records.ref_code),
          price_bhyt = coalesce(excluded.price_bhyt, public.technique_source_records.price_bhyt), price_fee = coalesce(excluded.price_fee, public.technique_source_records.price_fee),
          decision_ref = coalesce(excluded.decision_ref, public.technique_source_records.decision_ref), decision_date = coalesce(excluded.decision_date, public.technique_source_records.decision_date),
          department_name = coalesce(excluded.department_name, public.technique_source_records.department_name), imported_by = excluded.imported_by, updated_at = now()
    returning (xmax = 0) as is_insert
  )
  select count(*) filter (where is_insert), count(*) filter (where not is_insert) from up;
$$;

revoke all on function public.qlcl_technique_upsert_reference_v1(smallint, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_upsert_mappings_v1(jsonb) from public, anon, authenticated;
revoke all on function public.qlcl_technique_upsert_sources_v1(uuid, text, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_upsert_reference_v1(smallint, jsonb, uuid) to service_role;
grant execute on function public.qlcl_technique_upsert_mappings_v1(jsonb) to service_role;
grant execute on function public.qlcl_technique_upsert_sources_v1(uuid, text, jsonb, uuid) to service_role;
