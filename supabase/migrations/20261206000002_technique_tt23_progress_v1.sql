-- Tiến độ chuyển đổi DMKT sang Phụ lục 2 TT23/2023/TT-BYT theo nhóm (chuyên khoa/chương) cho một tổ chức.
create or replace function public.qlcl_technique_tt23_progress_v1(p_organization_id uuid)
returns table(group_name text, total bigint, converted bigint, not_applicable bigint)
language sql stable security invoker set search_path = public as $$
  select coalesce(nullif(btrim(i.group_name), ''), 'Chưa phân nhóm') as group_name,
         count(*) as total,
         count(*) filter (where i.tt23_status = 'CONVERTED') as converted,
         count(*) filter (where i.tt23_status = 'NOT_APPLICABLE') as not_applicable
  from public.technique_catalog_items i
  where i.organization_id = p_organization_id and i.is_active
  group by 1
  order by 2 desc, 1;
$$;
revoke all on function public.qlcl_technique_tt23_progress_v1(uuid) from public, anon, authenticated;
grant execute on function public.qlcl_technique_tt23_progress_v1(uuid) to service_role;
