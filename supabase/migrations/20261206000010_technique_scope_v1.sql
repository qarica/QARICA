-- Phạm vi quản trị lâm sàng = danh sách kỹ thuật BYT đã phê duyệt cho bệnh viện (BYT_APPROVED). Dịch vụ trên HIS ngoài danh sách này
-- (danh mục thu phí không theo TT23) là việc của kế toán, không đưa vào đối chiếu. Với mỗi kỹ thuật được duyệt: đã có trên HIS chưa,
-- đã áp cổng BHYT chưa, giá BHYT/viện phí trên HIS. Khớp theo khóa mã CC.NNNN qua mã tương đương, không so tên (tên mỗi hệ thống một khác).
create or replace function public.qlcl_technique_scope_rows_v1(p_organization_id uuid)
returns table(id uuid, code text, name text, technique_class text, his_code text, his_name text, price_bhyt numeric, price_fee numeric,
  on_his boolean, on_portal boolean, missing_price boolean, fee_below_bhyt boolean)
language sql stable security invoker set search_path = public as $$
  with h as (
    select distinct on (x.k) x.k, x.code, x.name, x.price_bhyt, x.price_fee from (
      select r.code, r.name, r.price_bhyt, r.price_fee, public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) as k
      from public.technique_source_records r where r.organization_id = p_organization_id and r.source = 'HIS'
    ) x order by x.k, (coalesce(x.price_bhyt, 0) > 0) desc, x.price_fee desc nulls last
  ),
  p as (
    select distinct public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)) as k
    from public.technique_source_records where organization_id = p_organization_id and source = 'BHYT_PORTAL'
  )
  select b.id, b.code, b.name, c.technique_class, h.code, h.name, h.price_bhyt, h.price_fee,
    h.k is not null, p.k is not null,
    (h.k is not null and (coalesce(h.price_bhyt, 0) <= 0 or coalesce(h.price_fee, 0) <= 0)),
    (h.k is not null and coalesce(h.price_fee, 0) > 0 and coalesce(h.price_bhyt, 0) > 0 and h.price_fee < h.price_bhyt)
  from public.technique_source_records b
  left join h on h.k = public.qlcl_technique_key_v1(b.code)
  left join p on p.k = public.qlcl_technique_key_v1(b.code)
  left join public.technique_catalog_items c on c.organization_id = b.organization_id and lower(c.code) = lower(b.code)
  where b.organization_id = p_organization_id and b.source = 'BYT_APPROVED';
$$;

create or replace function public.qlcl_technique_scope_stats_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with s as (select * from public.qlcl_technique_scope_rows_v1(p_organization_id)),
  byt as (select distinct public.qlcl_technique_key_v1(code) as k from public.technique_source_records where organization_id = p_organization_id and source = 'BYT_APPROVED'),
  his_all as (select public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)) as k from public.technique_source_records where organization_id = p_organization_id and source = 'HIS')
  select jsonb_build_object(
    'scope_total', (select count(*) from s),
    'scope_on_his', (select count(*) from s where on_his),
    'scope_on_portal', (select count(*) from s where on_portal),
    'scope_done', (select count(*) from s where on_his and on_portal),
    'scope_his_not_portal', (select count(*) from s where on_his and not on_portal),
    'scope_portal_not_his', (select count(*) from s where on_portal and not on_his),
    'scope_not_his', (select count(*) from s where not on_his),
    'scope_missing_price', (select count(*) from s where missing_price),
    'scope_fee_below_bhyt', (select count(*) from s where fee_below_bhyt),
    'his_total', (select count(*) from his_all),
    'his_out_of_scope', (select count(*) from his_all h where not exists (select 1 from byt b where b.k = h.k))
  );
$$;
revoke all on function public.qlcl_technique_scope_rows_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_scope_stats_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_scope_rows_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_scope_stats_v1(uuid) to service_role;
