-- Chia danh mục kỹ thuật (DVKT) cho khoa/phòng theo chương (nhóm): tính trong database, một lần cho cả chương (hàng nghìn kỹ thuật), không hard-code theo bệnh viện.
-- Chỉ thêm mục chưa có (technique_id, department_id); mục đã tồn tại ở bất kỳ trạng thái nào được giữ nguyên.

create or replace function public.qlcl_technique_group_summary_v1(p_organization_id uuid)
returns jsonb language sql stable security invoker set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(g) order by g.group_name), '[]'::jsonb) from (
    select coalesce(i.group_name, '') as group_name, count(*)::int as techniques,
      count(*) filter (where exists (select 1 from public.technique_department_approvals a where a.technique_id = i.id and a.status = 'APPROVED'))::int as approved_any,
      count(*) filter (where exists (select 1 from public.technique_department_approvals a where a.technique_id = i.id and a.status = 'PROPOSED'))::int as proposed_any
    from public.technique_catalog_items i
    where i.organization_id = p_organization_id and i.is_active
    group by coalesce(i.group_name, '')
  ) g;
$$;

-- p_dry = true: chỉ đếm (xem trước). approval_ref có giá trị => ghi APPROVED (kèm số quyết định); để trống => ghi PROPOSED (chờ phê duyệt).
create or replace function public.qlcl_technique_assign_group_v1(
  p_organization_id uuid, p_user_id uuid, p_group_name text, p_department_ids uuid[],
  p_approval_ref text, p_effective_date date, p_dry boolean)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  v_depts uuid[];
  v_status text := case when nullif(btrim(coalesce(p_approval_ref, '')), '') is null then 'PROPOSED' else 'APPROVED' end;
  v_techniques int;
  v_pairs int;
  v_existing int;
  v_inserted int := 0;
begin
  select coalesce(array_agg(d.id), '{}') into v_depts from public.departments d
    where d.id = any(p_department_ids) and d.organization_id = p_organization_id and d.is_active;
  select count(*) into v_techniques from public.technique_catalog_items i
    where i.organization_id = p_organization_id and i.is_active and coalesce(i.group_name, '') = coalesce(p_group_name, '');
  v_pairs := v_techniques * coalesce(array_length(v_depts, 1), 0);
  select count(*) into v_existing from public.technique_catalog_items i
    join public.technique_department_approvals a on a.technique_id = i.id and a.department_id = any(v_depts)
    where i.organization_id = p_organization_id and i.is_active and coalesce(i.group_name, '') = coalesce(p_group_name, '');
  if not p_dry and v_pairs > 0 then
    with ins as (
      insert into public.technique_department_approvals
        (organization_id, technique_id, department_id, status, approval_ref, effective_date, proposed_by, proposed_at, decided_by, decided_at, note)
      select p_organization_id, i.id, d, v_status,
        case when v_status = 'APPROVED' then btrim(p_approval_ref) end, case when v_status = 'APPROVED' then p_effective_date end,
        p_user_id, now(), case when v_status = 'APPROVED' then p_user_id end, case when v_status = 'APPROVED' then now() end,
        'Chia theo chương: ' || coalesce(nullif(p_group_name, ''), '(không có chương)')
      from public.technique_catalog_items i cross join unnest(v_depts) d
      where i.organization_id = p_organization_id and i.is_active and coalesce(i.group_name, '') = coalesce(p_group_name, '')
      on conflict (technique_id, department_id) do nothing
      returning 1)
    select count(*) into v_inserted from ins;
  end if;
  return jsonb_build_object('techniques', v_techniques, 'departments', coalesce(array_length(v_depts, 1), 0), 'pairs', v_pairs,
    'existing', v_existing, 'new', case when p_dry then v_pairs - v_existing else v_inserted end, 'status', v_status);
end;
$$;
revoke all on function public.qlcl_technique_group_summary_v1(uuid) from public, anon, authenticated;
revoke all on function public.qlcl_technique_assign_group_v1(uuid, uuid, text, uuid[], text, date, boolean) from public, anon, authenticated;
grant execute on function public.qlcl_technique_group_summary_v1(uuid) to service_role;
grant execute on function public.qlcl_technique_assign_group_v1(uuid, uuid, text, uuid[], text, date, boolean) to service_role;
