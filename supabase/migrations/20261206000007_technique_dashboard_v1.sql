-- Tổng quan danh mục kỹ thuật: số kỹ thuật BV được BYT duyệt trên tổng Phụ lục 1/2 TT23, theo chương.
-- Phụ lục 1: khớp trực tiếp mã. Phụ lục 2: tính qua ánh xạ mã cũ - mới (chỉ phản ánh phần đã ánh xạ).
create or replace function public.qlcl_technique_dashboard_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  with byt as (select lower(code) as c from public.technique_source_records where organization_id = p_organization_id and source = 'BYT_APPROVED'),
  p1 as (
    select i.id, i.code, i.chapter, coalesce(substring(i.code from '^(?:BS_)?(\d+)\.')::int, 0) as chapter_no,
      exists (select 1 from byt where byt.c = lower(i.code)) as approved
    from public.technique_reference_items i where i.appendix = 1
  ),
  pl1 as (
    select chapter_no, min(chapter) as chapter, count(*) as total, count(*) filter (where approved) as approved from p1 group by chapter_no
  ),
  p2 as (
    select i.id, i.chapter, coalesce(substring(i.chapter from '^\d+')::int, 0) as chapter_no,
      exists (select 1 from public.technique_reference_mappings m join p1 on p1.id = m.pl1_id where m.pl2_id = i.id and p1.approved) as approved
    from public.technique_reference_items i where i.appendix = 2
  ),
  pl2 as (
    select chapter_no, min(chapter) as chapter, count(*) as total, count(*) filter (where approved) as approved from p2 group by chapter_no
  )
  select jsonb_build_object(
    'pl1', coalesce((select jsonb_agg(to_jsonb(pl1) order by chapter_no) from pl1), '[]'::jsonb),
    'pl2', coalesce((select jsonb_agg(to_jsonb(pl2) order by chapter_no) from pl2), '[]'::jsonb),
    'totals', jsonb_build_object(
      'pl1_total', (select count(*) from p1), 'pl1_approved', (select count(*) from p1 where approved),
      'pl2_total', (select count(*) from p2), 'pl2_approved', (select count(*) from p2 where approved),
      'byt_total', (select count(*) from byt), 'byt_not_in_pl1', (select count(*) from byt where not exists (select 1 from p1 where lower(p1.code) = byt.c)))
  );
$$;
revoke all on function public.qlcl_technique_dashboard_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_dashboard_v1(uuid) to service_role;
