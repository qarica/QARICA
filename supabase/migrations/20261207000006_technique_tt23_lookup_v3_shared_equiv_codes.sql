-- Bộ DMKT TT23 v3: thêm Mã dùng chung (MA_DICH_VU, QĐ 2010) và Mã tương đương (cổng giám định BHYT) nối qua mã Phụ lục 1; tìm theo hai mã này.
-- Phụ lục 2 không nối trực tiếp với danh mục viện mà qua bảng ánh xạ PL1↔PL2: tình trạng duyệt = tình trạng tốt nhất của các kỹ thuật PL1 tương ứng.
drop function if exists public.qlcl_technique_tt23_lookup_v1(uuid, int, text, text, text, int, int);
drop function if exists public.qlcl_technique_tt23_base_v1(uuid);

create or replace function public.qlcl_technique_tt23_base_v1(p_organization_id uuid)
returns table(appendix smallint, ref_id uuid, code text, name text, name_norm text, chapter text, technique_class text,
  catalog_id uuid, catalog_code text, catalog_name text, catalog_active boolean,
  approved_count int, proposed_count int, approved_depts text, lookup_status text, pl1_codes text, shared_codes text, equiv_codes text)
language sql stable security invoker set search_path = public as $$
  with sc as (
    select lower(s.pl1_code) as k, string_agg(distinct s.ma_dich_vu, ', ') as shared, string_agg(distinct s.equiv_code, ', ') as equiv
    from public.technique_shared_codes s group by 1
  ), cat as (
    select lower(coalesce(nullif(btrim(c.tt23_code), ''), c.code)) as k,
      (array_agg(c.id order by c.is_active desc, c.code))[1] as id,
      (array_agg(c.code order by c.is_active desc, c.code))[1] as code,
      (array_agg(c.name order by c.is_active desc, c.code))[1] as name,
      bool_or(c.is_active) as is_active
    from public.technique_catalog_items c
    where c.organization_id = p_organization_id
    group by 1
  ), appr as (
    select lower(coalesce(nullif(btrim(c.tt23_code), ''), c.code)) as k,
      count(*) filter (where a.status = 'APPROVED')::int as ac,
      count(*) filter (where a.status = 'PROPOSED')::int as pc,
      string_agg(distinct coalesce(nullif(d.short_name, ''), d.name), ', ') filter (where a.status = 'APPROVED') as depts
    from public.technique_catalog_items c
    join public.technique_department_approvals a on a.technique_id = c.id
    join public.departments d on d.id = a.department_id
    where c.organization_id = p_organization_id
    group by 1
  ), p1 as (
    select r.id, r.code, r.name, r.name_norm, r.chapter, r.technique_class,
      cat.id as cid, cat.code as ccode, cat.name as cname, cat.is_active as cactive,
      coalesce(appr.ac, 0) as ac, coalesce(appr.pc, 0) as pc, appr.depts, sc.shared, sc.equiv,
      case when cat.id is null then 'NOT_IN_CATALOG' when coalesce(appr.ac, 0) > 0 then 'APPROVED'
           when coalesce(appr.pc, 0) > 0 then 'PROPOSED' else 'NOT_APPROVED' end as st
    from public.technique_reference_items r
    left join cat on cat.k = lower(r.code)
    left join appr on appr.k = lower(r.code)
    left join sc on sc.k = lower(r.code)
    where r.appendix = 1
  ), p2 as (
    select r.id, r.code, r.name, r.name_norm, r.chapter, r.technique_class,
      (array_agg(p1.cid order by p1.ac desc, p1.pc desc) filter (where p1.cid is not null))[1] as cid,
      (array_agg(p1.ccode order by p1.ac desc, p1.pc desc) filter (where p1.cid is not null))[1] as ccode,
      (array_agg(p1.cname order by p1.ac desc, p1.pc desc) filter (where p1.cid is not null))[1] as cname,
      bool_or(p1.cactive) as cactive,
      coalesce(sum(p1.ac), 0)::int as ac, coalesce(sum(p1.pc), 0)::int as pc,
      string_agg(distinct p1.depts, ', ') as depts,
      coalesce(max(case p1.st when 'APPROVED' then 4 when 'PROPOSED' then 3 when 'NOT_APPROVED' then 2 else 1 end), 1) as rk,
      string_agg(distinct p1.code, ', ') as pl1codes,
      (select string_agg(distinct v, ', ') from unnest(string_to_array(string_agg(p1.shared, ', '), ', ')) v) as shared,
      (select string_agg(distinct v, ', ') from unnest(string_to_array(string_agg(p1.equiv, ', '), ', ')) v) as equiv
    from public.technique_reference_items r
    left join public.technique_reference_mappings m on m.pl2_id = r.id
    left join p1 on p1.id = m.pl1_id
    where r.appendix = 2
    group by r.id, r.code, r.name, r.name_norm, r.chapter, r.technique_class
  )
  select 1::smallint, p1.id, p1.code, p1.name, p1.name_norm, p1.chapter, p1.technique_class, p1.cid, p1.ccode, p1.cname, p1.cactive,
    p1.ac, p1.pc, p1.depts, p1.st, null::text, p1.shared, p1.equiv from p1
  union all
  select 2::smallint, p2.id, p2.code, p2.name, p2.name_norm, p2.chapter, p2.technique_class, p2.cid, p2.ccode, p2.cname, p2.cactive,
    p2.ac, p2.pc, p2.depts,
    case p2.rk when 4 then 'APPROVED' when 3 then 'PROPOSED' when 2 then 'NOT_APPROVED' else 'NOT_IN_CATALOG' end, p2.pl1codes, p2.shared, p2.equiv from p2;
$$;

create or replace function public.qlcl_technique_tt23_lookup_v1(p_organization_id uuid, p_appendix int default 1, p_q text default null, p_chapter text default null,
  p_status text default null, p_limit int default 50, p_offset int default 0)
returns table(appendix smallint, ref_id uuid, code text, name text, chapter text, technique_class text,
  catalog_id uuid, catalog_code text, catalog_name text, catalog_active boolean,
  approved_count int, proposed_count int, approved_depts text, lookup_status text, pl1_codes text, shared_codes text, equiv_codes text, total_count bigint)
language sql stable security invoker set search_path = public as $$
  select b.appendix, b.ref_id, b.code, b.name, b.chapter, b.technique_class, b.catalog_id, b.catalog_code, b.catalog_name, b.catalog_active,
    b.approved_count, b.proposed_count, b.approved_depts, b.lookup_status, b.pl1_codes, b.shared_codes, b.equiv_codes, count(*) over() as total_count
  from public.qlcl_technique_tt23_base_v1(p_organization_id) b
  where b.appendix = case when p_appendix = 2 then 2 else 1 end
    and (nullif(btrim(p_q), '') is null
      or b.code ilike '%' || btrim(p_q) || '%'
      or b.catalog_code ilike '%' || btrim(p_q) || '%'
      or b.pl1_codes ilike '%' || btrim(p_q) || '%'
      or b.shared_codes ilike '%' || btrim(p_q) || '%'
      or b.equiv_codes ilike '%' || btrim(p_q) || '%'
      or b.name_norm like '%' || public.qlcl_norm_name_v1(btrim(p_q)) || '%')
    and (nullif(btrim(p_chapter), '') is null or b.chapter = p_chapter)
    and (nullif(btrim(p_status), '') is null or b.lookup_status = p_status)
  order by lpad(split_part(b.code, '.', 1), 6, '0'), lpad(split_part(b.code, '.', 2), 6, '0'), b.code
  limit greatest(1, least(p_limit, 200)) offset greatest(0, p_offset);
$$;

create or replace function public.qlcl_technique_tt23_stats_v1(p_organization_id uuid, p_appendix int default 1)
returns table(lookup_status text, total bigint)
language sql stable security invoker set search_path = public as $$
  select b.lookup_status, count(*) from public.qlcl_technique_tt23_base_v1(p_organization_id) b
  where b.appendix = case when p_appendix = 2 then 2 else 1 end group by 1;
$$;

create or replace function public.qlcl_technique_tt23_chapters_v1(p_appendix int default 1)
returns table(chapter text)
language sql stable security invoker set search_path = public as $$
  select distinct r.chapter from public.technique_reference_items r
  where r.appendix = case when p_appendix = 2 then 2 else 1 end and r.chapter is not null order by 1;
$$;

revoke all on function public.qlcl_technique_tt23_base_v1(uuid) from public, anon;
revoke all on function public.qlcl_technique_tt23_lookup_v1(uuid, int, text, text, text, int, int) from public, anon;
revoke all on function public.qlcl_technique_tt23_stats_v1(uuid, int) from public, anon;
revoke all on function public.qlcl_technique_tt23_chapters_v1(int) from public, anon;
grant execute on function public.qlcl_technique_tt23_base_v1(uuid) to authenticated, service_role;
grant execute on function public.qlcl_technique_tt23_lookup_v1(uuid, int, text, text, text, int, int) to authenticated, service_role;
grant execute on function public.qlcl_technique_tt23_stats_v1(uuid, int) to authenticated, service_role;
grant execute on function public.qlcl_technique_tt23_chapters_v1(int) to authenticated, service_role;
