-- Thống kê danh mục kỹ thuật của BV theo phân loại PTTT (TT50): theo loại, theo nhóm P/T, chéo với chương và theo trạng thái áp cổng BHYT.
-- Chỉ tính kỹ thuật đang dùng của tổ chức; "NONE" là chưa phân loại. Tên chương lấy từ Phụ lục 1 TT23 (dữ liệu dùng chung).
create or replace function public.qlcl_technique_class_dashboard_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with portal as (
    select distinct public.qlcl_technique_key_v1(coalesce(nullif(btrim(ref_code), ''), code)) as k
    from public.technique_source_records where organization_id = p_organization_id and source = 'BHYT_PORTAL'
  ),
  chap as (
    select coalesce(substring(code from '^(?:BS_)?(\d+)\.')::int, 0) as chapter_no, min(chapter) as chapter
    from public.technique_reference_items where appendix = 1 group by 1
  ),
  it as (
    select i.id,
      coalesce(nullif(btrim(i.technique_class), ''), 'NONE') as cls,
      coalesce(substring(i.code from '^(\d+)\.')::int, 0) as chapter_no,
      exists (select 1 from portal p where p.k = public.qlcl_technique_key_v1(i.code)) as on_portal
    from public.technique_catalog_items i where i.organization_id = p_organization_id and i.is_active
  ),
  by_cls as (
    select cls, count(*) as total, count(*) filter (where on_portal) as on_portal from it group by cls
  ),
  by_chap as (
    select x.chapter_no, c.chapter, jsonb_object_agg(x.cls, x.n) as counts, sum(x.n) as total
    from (select chapter_no, cls, count(*) as n from it group by chapter_no, cls) x
    left join chap c on c.chapter_no = x.chapter_no
    group by x.chapter_no, c.chapter
  )
  select jsonb_build_object(
    'classes', coalesce((select jsonb_agg(to_jsonb(by_cls) order by cls) from by_cls), '[]'::jsonb),
    'chapters', coalesce((select jsonb_agg(to_jsonb(by_chap) order by chapter_no) from by_chap), '[]'::jsonb),
    'totals', jsonb_build_object(
      'total', (select count(*) from it),
      'surgery', (select count(*) from it where cls like 'P%'),
      'procedure', (select count(*) from it where cls like 'T%'),
      'unclassified', (select count(*) from it where cls = 'NONE'),
      'on_portal', (select count(*) from it where on_portal))
  );
$$;
revoke all on function public.qlcl_technique_class_dashboard_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_class_dashboard_v1(uuid) to service_role;
