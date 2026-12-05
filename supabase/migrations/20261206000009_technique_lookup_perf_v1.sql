-- Hiệu năng: đối chiếu từng quá 8 giây (statement timeout) vì nối theo hàm khóa mã trên ~28 nghìn dòng tham chiếu chưa có chỉ mục.
create index if not exists technique_reference_items_key_idx on public.technique_reference_items(appendix, public.qlcl_technique_key_v1(code));
create index if not exists technique_source_records_org_source_idx on public.technique_source_records(organization_id, source);
create index if not exists technique_source_records_key_idx on public.technique_source_records(organization_id, source, public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)));
create index if not exists technique_catalog_items_org_group_idx on public.technique_catalog_items(organization_id, group_name);

-- Danh sách nhóm kỹ thuật đầy đủ cho bộ lọc (PostgREST chỉ trả 1000 dòng nên đọc thẳng bảng chỉ thấy vài nhóm đầu).
-- security invoker: RLS của technique_catalog_items vẫn áp dụng cho người gọi.
create or replace function public.qlcl_technique_groups_v1(p_organization_id uuid)
returns table(group_name text) language sql stable security invoker set search_path = public as $$
  select distinct i.group_name from public.technique_catalog_items i
  where i.organization_id = p_organization_id and i.group_name is not null and btrim(i.group_name) <> '';
$$;
revoke all on function public.qlcl_technique_groups_v1(uuid) from public, anon;
grant execute on function public.qlcl_technique_groups_v1(uuid) to authenticated, service_role;

-- Tra cứu một lô mã kỹ thuật của danh mục: mã tương đương (QĐ 2010 mã dùng chung), giá BHYT và giá viện phí.
-- Giá lấy từ nguồn HIS (bản ghi nhập tay hoặc khớp mã tương đương trước), nếu HIS chưa có thì lấy giá cổng BHYT. Không có bảng giá riêng.
create or replace function public.qlcl_technique_lookup_v1(p_organization_id uuid, p_codes text[])
returns table(code text, equiv_code text, equiv_count int, price_bhyt numeric, price_fee numeric, price_source text)
language sql stable security invoker set search_path = public as $$
  select c.code,
    (select min(s.equiv_code) from public.technique_shared_codes s where lower(s.pl1_code) = lower(c.code) and s.equiv_code is not null) as equiv_code,
    (select count(distinct s.equiv_code)::int from public.technique_shared_codes s where lower(s.pl1_code) = lower(c.code) and s.equiv_code is not null) as equiv_count,
    h.price_bhyt,
    coalesce(h.price_fee, p.price_fee) as price_fee,
    case when h.id is not null then 'HIS' when p.id is not null then 'BHYT_PORTAL' end as price_source
  from unnest(p_codes) as c(code)
  left join lateral (
    select r.id, r.price_bhyt, r.price_fee from public.technique_source_records r
    where r.organization_id = p_organization_id and r.source = 'HIS'
      and (lower(r.code) = lower(c.code) or public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) in
        (select public.qlcl_technique_key_v1(s.equiv_code) from public.technique_shared_codes s where lower(s.pl1_code) = lower(c.code) and s.equiv_code is not null))
    order by (lower(r.code) = lower(c.code)) desc, r.updated_at desc limit 1
  ) h on true
  left join lateral (
    select r.id, r.price_fee from public.technique_source_records r
    where r.organization_id = p_organization_id and r.source = 'BHYT_PORTAL'
      and public.qlcl_technique_key_v1(coalesce(nullif(btrim(r.ref_code), ''), r.code)) in
        (select public.qlcl_technique_key_v1(s.equiv_code) from public.technique_shared_codes s where lower(s.pl1_code) = lower(c.code) and s.equiv_code is not null)
    order by r.updated_at desc limit 1
  ) p on true;
$$;
revoke all on function public.qlcl_technique_lookup_v1(uuid, text[]) from public, anon, authenticated;
grant execute on function public.qlcl_technique_lookup_v1(uuid, text[]) to service_role;
