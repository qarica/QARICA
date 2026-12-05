-- Gốc dữ liệu là mã + tên kỹ thuật theo TT23 (Phụ lục 1); từ đó ánh xạ ra mã tương đương, mã/tên HIS và giá, không làm ngược lại.
-- Dịch vụ HIS và giá NQ ngoài danh sách kỹ thuật BYT đã duyệt không đưa vào phần mềm: khi nhập sẽ bị bỏ qua (chỉ lọc khi bệnh viện đã có danh sách BYT).
create or replace function public.qlcl_technique_upsert_sources_v1(p_organization_id uuid, p_source text, p_rows jsonb, p_user uuid)
returns table(inserted bigint, updated bigint)
language sql security invoker set search_path = public as $$
  with src as (
    select distinct on (lower(btrim(r->>'code'))) btrim(r->>'code') as code, nullif(btrim(r->>'name'), '') as name,
      nullif(btrim(r->>'ref_code'), '') as ref_code, (r->>'price_bhyt')::numeric as price_bhyt, (r->>'price_fee')::numeric as price_fee,
      nullif(btrim(r->>'decision_ref'), '') as decision_ref, nullif(r->>'decision_date', '')::date as decision_date,
      nullif(btrim(r->>'department_name'), '') as department_name
    from jsonb_array_elements(p_rows) r where btrim(coalesce(r->>'code', '')) <> ''
  ), scoped as (
    select s.* from src s
    where p_source not in ('HIS', 'NQ_PRICE')
      or not exists (select 1 from public.technique_source_records b where b.organization_id = p_organization_id and b.source = 'BYT_APPROVED')
      or exists (select 1 from public.technique_source_records b where b.organization_id = p_organization_id and b.source = 'BYT_APPROVED'
        and public.qlcl_technique_key_v1(b.code) = public.qlcl_technique_key_v1(case when p_source = 'HIS' then coalesce(s.ref_code, s.code) else s.code end))
  ), up as (
    insert into public.technique_source_records(organization_id, source, code, name, ref_code, price_bhyt, price_fee, decision_ref, decision_date, department_name, imported_by)
    select p_organization_id, p_source, code, name, ref_code, price_bhyt, price_fee, decision_ref, decision_date, department_name, p_user from scoped
    on conflict (organization_id, source, lower(code)) do update
      set name = coalesce(excluded.name, public.technique_source_records.name), ref_code = coalesce(excluded.ref_code, public.technique_source_records.ref_code),
          price_bhyt = coalesce(excluded.price_bhyt, public.technique_source_records.price_bhyt), price_fee = coalesce(excluded.price_fee, public.technique_source_records.price_fee),
          decision_ref = coalesce(excluded.decision_ref, public.technique_source_records.decision_ref), decision_date = coalesce(excluded.decision_date, public.technique_source_records.decision_date),
          department_name = coalesce(excluded.department_name, public.technique_source_records.department_name), imported_by = excluded.imported_by, updated_at = now()
    returning (xmax = 0) as is_insert
  )
  select count(*) filter (where is_insert), count(*) filter (where not is_insert) from up;
$$;
revoke all on function public.qlcl_technique_upsert_sources_v1(uuid, text, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_upsert_sources_v1(uuid, text, jsonb, uuid) to service_role;

-- Đối chiếu: dòng gốc là kỹ thuật theo TT23 (mã + tên Phụ lục 1), kèm mã tương đương, mã/tên/giá HIS, giá theo NQ.
drop function if exists public.qlcl_technique_scope_rows_v1(uuid);
create or replace function public.qlcl_technique_scope_rows_v1(p_organization_id uuid)
returns table(id uuid, code text, name text, technique_class text, equiv_code text, his_code text, his_name text, his_price_bhyt numeric,
  nq_price_min numeric, nq_price_max numeric, nq_price_count int, has_shared boolean,
  on_his boolean, on_portal boolean, not_portal_reason text, price_mismatch boolean)
language sql stable security invoker set search_path = public as $$
  with h as (
    select distinct on (x.k) x.k, x.code, x.name, x.price_bhyt from (
      select r.code, r.name, r.price_bhyt, public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) as k
      from public.technique_source_records r where r.organization_id = p_organization_id and r.source = 'HIS'
    ) x order by x.k, (coalesce(x.price_bhyt, 0) > 0) desc, x.price_bhyt desc nulls last
  ),
  p as (
    select distinct public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)) as k
    from public.technique_source_records where organization_id = p_organization_id and source = 'BHYT_PORTAL'
  ),
  n as (
    select public.qlcl_technique_key_v1(code) as k, min(price_bhyt) as pmin, max(price_bhyt) as pmax, count(*)::int as cnt
    from public.technique_source_records where organization_id = p_organization_id and source = 'NQ_PRICE' and coalesce(price_bhyt, 0) > 0 group by 1
  ),
  base as (
    select b.id, b.code, coalesce(i.name, b.name) as name, c.technique_class,
      (select min(s.equiv_code) from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code) and s.equiv_code is not null) as equiv_code,
      h.code as his_code, h.name as his_name, h.price_bhyt as his_price,
      n.pmin, n.pmax, coalesce(n.cnt, 0) as cnt,
      exists (select 1 from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code)) as has_shared,
      h.k is not null as on_his, p.k is not null as on_portal
    from public.technique_source_records b
    left join public.technique_reference_items i on i.appendix = 1 and lower(i.code) = lower(b.code)
    left join h on h.k = public.qlcl_technique_key_v1(b.code)
    left join p on p.k = public.qlcl_technique_key_v1(b.code)
    left join n on n.k = public.qlcl_technique_key_v1(b.code)
    left join public.technique_catalog_items c on c.organization_id = b.organization_id and lower(c.code) = lower(b.code)
    where b.organization_id = p_organization_id and b.source = 'BYT_APPROVED'
  )
  select id, code, name, technique_class, equiv_code, his_code, his_name, his_price, pmin, pmax, cnt, has_shared, on_his, on_portal,
    case when on_portal then null when not has_shared then 'no_shared' when cnt = 0 then 'no_price' else 'ready' end,
    (on_his and cnt > 0 and coalesce(his_price, 0) > 0 and (his_price < pmin or his_price > pmax))
  from base;
$$;
revoke all on function public.qlcl_technique_scope_rows_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_scope_rows_v1(uuid) to service_role;
