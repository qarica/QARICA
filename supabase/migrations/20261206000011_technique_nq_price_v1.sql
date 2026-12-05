-- Bảng giá thanh toán BHYT theo Nghị quyết HĐND (Phụ lục III.1): thêm nguồn NQ_PRICE (theo tổ chức, cấu hình được, không nhúng sẵn trong code).
-- Mỗi dòng: code = mã tương đương CC.NNNN.XXXX, ref_code = mã kỹ thuật TT23 trong file, price_bhyt = "Mức giá".
alter table public.technique_source_records drop constraint if exists technique_source_records_source_check;
alter table public.technique_source_records add constraint technique_source_records_source_check
  check (source in ('BYT_APPROVED', 'BHYT_PORTAL', 'HIS', 'NQ_PRICE'));

-- Phạm vi quản trị lâm sàng = kỹ thuật BYT đã duyệt. Với mỗi kỹ thuật: đã áp cổng BHYT chưa, giá thanh toán BHYT theo NQ (không xét giá viện phí),
-- giá BHYT trên HIS để đối chiếu, và nếu chưa áp cổng thì vì sao: chưa có mã dùng chung QĐ 2010, chưa có giá BHYT theo NQ, hay đủ điều kiện nhưng chưa đẩy.
drop function if exists public.qlcl_technique_scope_rows_v1(uuid);
create or replace function public.qlcl_technique_scope_rows_v1(p_organization_id uuid)
returns table(id uuid, code text, name text, technique_class text, his_code text, his_name text, his_price_bhyt numeric,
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
    select b.id, b.code, b.name, c.technique_class, h.code as his_code, h.name as his_name, h.price_bhyt as his_price,
      n.pmin, n.pmax, coalesce(n.cnt, 0) as cnt,
      exists (select 1 from public.technique_shared_codes s where lower(s.pl1_code) = lower(b.code)) as has_shared,
      h.k is not null as on_his, p.k is not null as on_portal
    from public.technique_source_records b
    left join h on h.k = public.qlcl_technique_key_v1(b.code)
    left join p on p.k = public.qlcl_technique_key_v1(b.code)
    left join n on n.k = public.qlcl_technique_key_v1(b.code)
    left join public.technique_catalog_items c on c.organization_id = b.organization_id and lower(c.code) = lower(b.code)
    where b.organization_id = p_organization_id and b.source = 'BYT_APPROVED'
  )
  select id, code, name, technique_class, his_code, his_name, his_price, pmin, pmax, cnt, has_shared, on_his, on_portal,
    case when on_portal then null when not has_shared then 'no_shared' when cnt = 0 then 'no_price' else 'ready' end,
    (on_his and cnt > 0 and coalesce(his_price, 0) > 0 and (his_price < pmin or his_price > pmax))
  from base;
$$;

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
    'nq_total', (select count(*) from public.technique_source_records where organization_id = p_organization_id and source = 'NQ_PRICE'),
    'his_total', (select count(*) from his_all),
    'his_out_of_scope', (select count(*) from his_all h where not exists (select 1 from byt b where b.k = h.k))
  );
$$;
revoke all on function public.qlcl_technique_scope_rows_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_scope_stats_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_scope_rows_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_scope_stats_v1(uuid) to service_role;

-- Tra cứu danh mục: thêm giá thanh toán BHYT theo NQ (khoảng giá nếu một kỹ thuật có nhiều mã tương đương) và bỏ giá viện phí khỏi kết quả.
drop function if exists public.qlcl_technique_lookup_v1(uuid, text[]);
create or replace function public.qlcl_technique_lookup_v1(p_organization_id uuid, p_codes text[])
returns table(code text, equiv_code text, equiv_count int, price_bhyt numeric, nq_price_min numeric, nq_price_max numeric, nq_price_count int,
  his_code text, his_name text, pl1_name text, pl2_code text, pl2_name text, pl2_count int)
language sql stable security invoker set search_path = public as $$
  select c.code,
    (select min(s.equiv_code) from public.technique_shared_codes s where lower(s.pl1_code) = lower(c.code) and s.equiv_code is not null) as equiv_code,
    (select count(distinct s.equiv_code)::int from public.technique_shared_codes s where lower(s.pl1_code) = lower(c.code) and s.equiv_code is not null) as equiv_count,
    h.price_bhyt, n.pmin, n.pmax, coalesce(n.cnt, 0),
    h.code as his_code, h.name as his_name,
    (select i.name from public.technique_reference_items i where i.appendix = 1 and lower(i.code) = lower(c.code) limit 1) as pl1_name,
    m.pl2_code, m.pl2_name, coalesce(m.pl2_count, 0) as pl2_count
  from unnest(p_codes) as c(code)
  left join lateral (
    select r.code, r.name, r.price_bhyt from public.technique_source_records r
    where r.organization_id = p_organization_id and r.source = 'HIS'
      and (lower(r.code) = lower(c.code) or public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) = public.qlcl_technique_key_v1(c.code))
    order by (lower(r.code) = lower(c.code)) desc, (coalesce(r.price_bhyt, 0) > 0) desc, r.updated_at desc limit 1
  ) h on true
  left join lateral (
    select min(r.price_bhyt) as pmin, max(r.price_bhyt) as pmax, count(*)::int as cnt from public.technique_source_records r
    where r.organization_id = p_organization_id and r.source = 'NQ_PRICE' and coalesce(r.price_bhyt, 0) > 0
      and public.qlcl_technique_key_v1(r.code) = public.qlcl_technique_key_v1(c.code)
  ) n on true
  left join lateral (
    select min(i2.code) as pl2_code, (array_agg(i2.name order by i2.code))[1] as pl2_name, count(*)::int as pl2_count
    from public.technique_reference_items i1
    join public.technique_reference_mappings mp on mp.pl1_id = i1.id
    join public.technique_reference_items i2 on i2.id = mp.pl2_id
    where i1.appendix = 1 and lower(i1.code) = lower(c.code)
  ) m on true;
$$;
revoke all on function public.qlcl_technique_lookup_v1(uuid, text[]) from public, anon, authenticated;
grant execute on function public.qlcl_technique_lookup_v1(uuid, text[]) to service_role;
