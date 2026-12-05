-- Biến thể của kỹ thuật: một kỹ thuật TT23 (mã chương.số) có thể có nhiều mã tương đương CC.NNNN.XXXX, mỗi mã là một biến thể
-- ([đặt], [thay dây], [dưới hướng dẫn siêu âm]...) với giá thanh toán BHYT riêng và việc áp cổng riêng. Biến thể lấy từ: mã dùng chung QĐ 2010,
-- bảng giá NQ và dòng cổng BHYT; không khớp theo tên.
create index if not exists technique_source_records_codekey_idx on public.technique_source_records(organization_id, source, public.qlcl_technique_key_v1(code));

create or replace function public.qlcl_technique_variants_v1(p_organization_id uuid, p_code text default null)
returns table(code text, equiv_code text, variant_name text, in_shared boolean, price_bhyt numeric, on_portal boolean)
language sql stable security invoker set search_path = public as $$
  with b as (
    select r.code, public.qlcl_technique_key_v1(r.code) as k from public.technique_source_records r
    where r.organization_id = p_organization_id and r.source = 'BYT_APPROVED' and (p_code is null or lower(r.code) = lower(p_code))
  ),
  cand as (
    select b.code, n.code as eq, n.name as nm, 1 as prio, false as sh from b
      join public.technique_source_records n on n.organization_id = p_organization_id and n.source = 'NQ_PRICE' and public.qlcl_technique_key_v1(n.code) = b.k
    union all
    select b.code, s.equiv_code, s.name_price, 2, true from b
      join public.technique_shared_codes s on lower(s.pl1_code) = lower(b.code) where s.equiv_code is not null
    union all
    select b.code, p.code, p.name, 3, false from b
      join public.technique_source_records p on p.organization_id = p_organization_id and p.source = 'BHYT_PORTAL' and public.qlcl_technique_key_v1(p.code) = b.k
  ),
  v as (
    select c.code, min(c.eq) as equiv_code, (array_agg(c.nm order by c.prio) filter (where c.nm is not null))[1] as variant_name, bool_or(c.sh) as in_shared
    from cand c group by c.code, lower(c.eq)
  )
  select v.code, v.equiv_code, v.variant_name, v.in_shared,
    (select max(n.price_bhyt) from public.technique_source_records n where n.organization_id = p_organization_id and n.source = 'NQ_PRICE' and lower(n.code) = lower(v.equiv_code)),
    exists (select 1 from public.technique_source_records p where p.organization_id = p_organization_id and p.source = 'BHYT_PORTAL' and lower(p.code) = lower(v.equiv_code))
  from v;
$$;
revoke all on function public.qlcl_technique_variants_v1(uuid, text) from public, anon, authenticated;
grant execute on function public.qlcl_technique_variants_v1(uuid, text) to service_role;

-- Đối chiếu theo kỹ thuật TT23, kèm số biến thể và số biến thể đã áp cổng. Đã áp cổng = có ít nhất một biến thể trên cổng.
drop function if exists public.qlcl_technique_scope_rows_v1(uuid);
create or replace function public.qlcl_technique_scope_rows_v1(p_organization_id uuid)
returns table(id uuid, code text, name text, technique_class text, equiv_code text, his_code text, his_name text, his_price_bhyt numeric,
  nq_price_min numeric, nq_price_max numeric, nq_price_count int, variants_total int, variants_on_portal int, has_shared boolean,
  on_his boolean, on_portal boolean, not_portal_reason text, price_mismatch boolean)
language sql stable security invoker set search_path = public as $$
  with h as (
    select distinct on (x.k) x.k, x.code, x.name, x.price_bhyt from (
      select r.code, r.name, r.price_bhyt, public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) as k
      from public.technique_source_records r where r.organization_id = p_organization_id and r.source = 'HIS'
    ) x order by x.k, (coalesce(x.price_bhyt, 0) > 0) desc, x.price_bhyt desc nulls last
  ),
  vs as (
    select v.code, count(*)::int as total, count(*) filter (where v.on_portal)::int as on_portal,
      min(v.price_bhyt) filter (where coalesce(v.price_bhyt, 0) > 0) as pmin, max(v.price_bhyt) filter (where coalesce(v.price_bhyt, 0) > 0) as pmax,
      count(*) filter (where coalesce(v.price_bhyt, 0) > 0)::int as priced
    from public.qlcl_technique_variants_v1(p_organization_id) v group by v.code
  ),
  base as (
    select b.id, b.code, coalesce(i.name, b.name) as name, c.technique_class,
      (select min(s.equiv_code) from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code) and s.equiv_code is not null) as equiv_code,
      h.code as his_code, h.name as his_name, h.price_bhyt as his_price,
      vs.pmin, vs.pmax, coalesce(vs.priced, 0) as priced, coalesce(vs.total, 0) as vtotal, coalesce(vs.on_portal, 0) as von,
      exists (select 1 from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code)) as has_shared,
      h.k is not null as on_his
    from public.technique_source_records b
    left join public.technique_reference_items i on i.appendix = 1 and lower(i.code) = lower(b.code)
    left join h on h.k = public.qlcl_technique_key_v1(b.code)
    left join vs on vs.code = b.code
    left join public.technique_catalog_items c on c.organization_id = b.organization_id and lower(c.code) = lower(b.code)
    where b.organization_id = p_organization_id and b.source = 'BYT_APPROVED'
  )
  select id, code, name, technique_class, equiv_code, his_code, his_name, his_price, pmin, pmax, priced, vtotal, von, has_shared, on_his, von > 0,
    case when von > 0 then null when not has_shared then 'no_shared' when priced = 0 then 'no_price' else 'ready' end,
    (on_his and priced > 0 and coalesce(his_price, 0) > 0 and (his_price < pmin or his_price > pmax))
  from base;
$$;
revoke all on function public.qlcl_technique_scope_rows_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_scope_rows_v1(uuid) to service_role;

create or replace function public.qlcl_technique_scope_stats_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with s as (select * from public.qlcl_technique_scope_rows_v1(p_organization_id)),
  byt as (select distinct public.qlcl_technique_key_v1(code) as k from public.technique_source_records where organization_id = p_organization_id and source = 'BYT_APPROVED'),
  his_all as (select public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)) as k from public.technique_source_records where organization_id = p_organization_id and source = 'HIS')
  select jsonb_build_object(
    'scope_total', (select count(*) from s),
    'scope_on_portal', (select count(*) from s where on_portal),
    'scope_portal_priced', (select count(*) from s where on_portal and nq_price_count > 0),
    'scope_portal_no_price', (select count(*) from s where on_portal and nq_price_count = 0),
    'scope_not_portal', (select count(*) from s where not on_portal),
    'scope_no_shared', (select count(*) from s where not_portal_reason = 'no_shared'),
    'scope_no_price', (select count(*) from s where not_portal_reason = 'no_price'),
    'scope_ready', (select count(*) from s where not_portal_reason = 'ready'),
    'scope_on_his', (select count(*) from s where on_his),
    'scope_portal_not_his', (select count(*) from s where on_portal and not on_his),
    'scope_price_mismatch', (select count(*) from s where price_mismatch),
    'scope_multi_variant', (select count(*) from s where variants_total > 1),
    'scope_variants_total', (select coalesce(sum(variants_total), 0) from s),
    'scope_variants_on_portal', (select coalesce(sum(variants_on_portal), 0) from s),
    'scope_variants_partial', (select count(*) from s where variants_total > 1 and variants_on_portal > 0 and variants_on_portal < variants_total),
    'nq_total', (select count(*) from public.technique_source_records where organization_id = p_organization_id and source = 'NQ_PRICE'),
    'his_total', (select count(*) from his_all),
    'his_out_of_scope', (select count(*) from his_all h where not exists (select 1 from byt b where b.k = h.k))
  );
$$;
revoke all on function public.qlcl_technique_scope_stats_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_scope_stats_v1(uuid) to service_role;
