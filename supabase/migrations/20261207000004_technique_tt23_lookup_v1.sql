-- Tra cứu nhanh bộ DMKT đầy đủ theo Thông tư 23 (Phụ lục 1): mỗi kỹ thuật chuẩn TT23 -> viện đã đưa vào danh mục chưa,
-- đã được phê duyệt thực hiện ở khoa nào. Generic theo tổ chức: bảng tham chiếu TT23 dùng chung, phần "viện đã duyệt" lấy từ dữ liệu của tổ chức.
-- Khóa nối: mã TT23 của kỹ thuật trong danh mục viện (tt23_code, nếu trống thì dùng code) = mã Phụ lục 1.
create or replace function public.qlcl_technique_tt23_base_v1(p_organization_id uuid)
returns table(ref_id uuid, code text, name text, name_norm text, chapter text, technique_class text,
  catalog_id uuid, catalog_code text, catalog_name text, catalog_active boolean,
  approved_count int, proposed_count int, approved_depts text, lookup_status text)
language sql stable security invoker set search_path = public as $$
  with cat as (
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
  )
  select r.id, r.code, r.name, r.name_norm, r.chapter, r.technique_class,
    cat.id, cat.code, cat.name, cat.is_active,
    coalesce(appr.ac, 0), coalesce(appr.pc, 0), appr.depts,
    case when cat.id is null then 'NOT_IN_CATALOG'
         when coalesce(appr.ac, 0) > 0 then 'APPROVED'
         when coalesce(appr.pc, 0) > 0 then 'PROPOSED'
         else 'NOT_APPROVED' end
  from public.technique_reference_items r
  left join cat on cat.k = lower(r.code)
  left join appr on appr.k = lower(r.code)
  where r.appendix = 1;
$$;

create or replace function public.qlcl_technique_tt23_lookup_v1(p_organization_id uuid, p_q text default null, p_chapter text default null,
  p_status text default null, p_limit int default 50, p_offset int default 0)
returns table(ref_id uuid, code text, name text, chapter text, technique_class text,
  catalog_id uuid, catalog_code text, catalog_name text, catalog_active boolean,
  approved_count int, proposed_count int, approved_depts text, lookup_status text, total_count bigint)
language sql stable security invoker set search_path = public as $$
  select b.ref_id, b.code, b.name, b.chapter, b.technique_class, b.catalog_id, b.catalog_code, b.catalog_name, b.catalog_active,
    b.approved_count, b.proposed_count, b.approved_depts, b.lookup_status, count(*) over() as total_count
  from public.qlcl_technique_tt23_base_v1(p_organization_id) b
  where (nullif(btrim(p_q), '') is null
      or b.code ilike '%' || btrim(p_q) || '%'
      or b.catalog_code ilike '%' || btrim(p_q) || '%'
      or b.name_norm like '%' || public.qlcl_norm_name_v1(btrim(p_q)) || '%')
    and (nullif(btrim(p_chapter), '') is null or b.chapter = p_chapter)
    and (nullif(btrim(p_status), '') is null or b.lookup_status = p_status)
  order by lpad(split_part(b.code, '.', 1), 4, '0'), lpad(split_part(b.code, '.', 2), 6, '0'), b.code
  limit greatest(1, least(p_limit, 200)) offset greatest(0, p_offset);
$$;

create or replace function public.qlcl_technique_tt23_stats_v1(p_organization_id uuid)
returns table(lookup_status text, total bigint)
language sql stable security invoker set search_path = public as $$
  select b.lookup_status, count(*) from public.qlcl_technique_tt23_base_v1(p_organization_id) b group by 1;
$$;

create or replace function public.qlcl_technique_tt23_chapters_v1()
returns table(chapter text)
language sql stable security invoker set search_path = public as $$
  select distinct r.chapter from public.technique_reference_items r where r.appendix = 1 and r.chapter is not null order by 1;
$$;

revoke all on function public.qlcl_technique_tt23_base_v1(uuid) from public, anon;
revoke all on function public.qlcl_technique_tt23_lookup_v1(uuid, text, text, text, int, int) from public, anon;
revoke all on function public.qlcl_technique_tt23_stats_v1(uuid) from public, anon;
revoke all on function public.qlcl_technique_tt23_chapters_v1() from public, anon;
grant execute on function public.qlcl_technique_tt23_base_v1(uuid) to authenticated, service_role;
grant execute on function public.qlcl_technique_tt23_lookup_v1(uuid, text, text, text, int, int) to authenticated, service_role;
grant execute on function public.qlcl_technique_tt23_stats_v1(uuid) to authenticated, service_role;
grant execute on function public.qlcl_technique_tt23_chapters_v1() to authenticated, service_role;
