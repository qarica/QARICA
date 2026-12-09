-- Phân công khoa/phòng theo ĐỢT đánh giá (bộ tiêu chí chỉ là mẫu, không phải phát hành lại để đổi người).
-- Khoá nhóm = standard_code của tiêu chí (nếu có) hoặc chính mã tiêu chí (bộ phẳng như 83TC).
-- Cho phép khi đợt ở DRAFT hoặc IN_PROGRESS; đổi giữa đợt bắt buộc có lý do; luôn ghi audit_logs.
create or replace function public.qlcl_assign_round_departments_v1(
  p_actor_user_id uuid,
  p_assessment_round_id uuid,
  p_assignments jsonb,
  p_reason text default null
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_org uuid;
  v_round public.assessment_rounds%rowtype;
  v_item jsonb;
  v_key text;
  v_lead uuid;
  v_support uuid[];
  v_updated integer := 0;
  v_n integer;
  v_changes jsonb := '[]'::jsonb;
begin
  if p_actor_user_id is null then raise exception 'Thiếu người thực hiện'; end if;
  if jsonb_typeof(p_assignments) is distinct from 'array' or jsonb_array_length(p_assignments) = 0 then
    raise exception 'Chưa có dòng phân công nào';
  end if;

  select organization_id into v_org from public.profiles where user_id = p_actor_user_id and is_active = true;
  if v_org is null then raise exception 'Tài khoản chưa gắn tổ chức hoặc đã ngưng hoạt động'; end if;

  select ar.* into v_round from public.assessment_rounds ar
  join public.records r on r.id = ar.record_id
  where ar.id = p_assessment_round_id and r.organization_id = v_org;
  if not found then raise exception 'Không tìm thấy đợt tự đánh giá hoặc ngoài phạm vi truy cập'; end if;
  if v_round.workflow_status not in ('DRAFT','IN_PROGRESS') then
    raise exception 'Chỉ phân công lại khi đợt đang ở trạng thái Chuẩn bị hoặc Đang thực hiện';
  end if;
  if v_round.workflow_status = 'IN_PROGRESS' and length(trim(coalesce(p_reason,''))) < 3 then
    raise exception 'Đổi phân công khi đợt đang chạy cần ghi lý do';
  end if;

  for v_item in select * from jsonb_array_elements(p_assignments) loop
    v_key := nullif(trim(v_item->>'key'), '');
    if v_key is null then raise exception 'Thiếu mã tiêu chuẩn/tiêu chí cần phân công'; end if;
    v_lead := nullif(v_item->>'lead_department_id','')::uuid;
    select coalesce(array_agg(x::uuid), '{}'::uuid[]) into v_support
    from jsonb_array_elements_text(coalesce(v_item->'support_department_ids','[]'::jsonb)) x;
    if v_lead is not null and not exists (select 1 from public.departments d where d.id = v_lead and d.organization_id = v_org) then
      raise exception 'Khoa/phòng chủ trì không thuộc tổ chức';
    end if;
    if exists (select 1 from unnest(v_support) s where not exists (select 1 from public.departments d where d.id = s and d.organization_id = v_org)) then
      raise exception 'Khoa/phòng hỗ trợ không thuộc tổ chức';
    end if;
    v_support := array(select distinct s from unnest(v_support) s where s is distinct from v_lead);

    update public.assessment_round_criteria arc
    set lead_department_id = v_lead, support_department_ids = v_support
    from public.criteria_items ci
    where arc.assessment_round_id = p_assessment_round_id
      and ci.id = arc.criteria_item_id
      and coalesce(ci.standard_code, ci.code) = v_key
      and (arc.lead_department_id is distinct from v_lead or arc.support_department_ids is distinct from v_support);
    get diagnostics v_n = row_count;
    v_updated := v_updated + v_n;
    if v_n > 0 then
      v_changes := v_changes || jsonb_build_object('key', v_key, 'lead', v_lead, 'support', to_jsonb(v_support), 'rows', v_n);
    end if;
  end loop;

  insert into public.audit_logs(actor_user_id, record_id, table_name, row_id, action_type, new_value, reason, request_meta)
  values (p_actor_user_id, v_round.record_id, 'assessment_round_criteria', p_assessment_round_id,
    'ASSESSMENT_ROUND_ASSIGN_DEPARTMENTS',
    jsonb_build_object('assessment_round_id', p_assessment_round_id, 'updated_count', v_updated, 'changes', v_changes, 'round_status', v_round.workflow_status),
    coalesce(nullif(trim(p_reason),''), 'Phân công khoa/phòng phụ trách theo đợt.'),
    jsonb_build_object('source','qlcl-ui','transaction','qlcl_assign_round_departments_v1'));

  return jsonb_build_object('ok', true, 'updated_count', v_updated);
end;
$function$;

revoke all on function public.qlcl_assign_round_departments_v1(uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.qlcl_assign_round_departments_v1(uuid, uuid, jsonb, text) to service_role;
