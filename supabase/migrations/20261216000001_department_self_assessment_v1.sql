-- Phiếu tự chấm theo khoa: khoa điền file Excel, QLCL nhập lại một lần cho cả khoa.
-- 1) Ghi nguồn "khoa tự chấm" trên từng kết quả (giữ nguyên giá trị khoa ghi, kể cả khi QLCL điều chỉnh sau).
-- 2) RPC nhập cả phiếu của một khoa trong MỘT giao dịch (lỗi một dòng thì không ghi dòng nào), dùng lại đúng RPC chấm hiện có.
-- 3) RPC lưu kết quả có kiểm tra: QLCL đổi khác kết quả khoa tự chấm thì bắt buộc ghi lý do (lưu + nhật ký).

alter table public.criterion_assessments
  add column if not exists self_department_id uuid references public.departments(id),
  add column if not exists self_value text,
  add column if not exists self_note text,
  add column if not exists self_evidence_url text,
  add column if not exists self_imported_at timestamptz,
  add column if not exists self_imported_by uuid,
  add column if not exists review_override_reason text;

comment on column public.criterion_assessments.self_value is 'Kết quả khoa tự chấm khi nhập từ phiếu Excel: PASS/FAIL/NA hoặc số điểm/mức. Không đổi khi QLCL điều chỉnh.';
comment on column public.criterion_assessments.review_override_reason is 'Lý do QLCL điều chỉnh khác với kết quả khoa tự chấm.';

create or replace function public.qlcl_import_department_self_assessment_v1(
  p_actor_user_id uuid,
  p_assessment_record_id uuid,
  p_department_id uuid,
  p_rows jsonb,
  p_file_name text default null
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_actor public.profiles%rowtype;
  v_round public.assessment_rounds%rowtype;
  v_row jsonb;
  v_item uuid;
  v_code text;
  v_scope public.assessment_round_criteria%rowtype;
  v_status text;
  v_leveled text;
  v_count int := 0;
begin
  if p_actor_user_id is null or p_assessment_record_id is null or p_department_id is null then
    raise exception 'Thiếu người thực hiện, đợt đánh giá hoặc khoa/phòng.';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'Phiếu không có dòng kết quả nào để nhập.';
  end if;
  if jsonb_array_length(p_rows) > 3000 then
    raise exception 'Phiếu quá lớn (tối đa 3.000 dòng).';
  end if;

  select * into v_actor from public.profiles where user_id = p_actor_user_id and is_active = true;
  if not found or v_actor.organization_id is null then
    raise exception 'Tài khoản không hợp lệ hoặc chưa gắn tổ chức.';
  end if;
  if not exists (
    select 1 from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions pe on pe.id = rp.permission_id
    where ur.user_id = p_actor_user_id and pe.code = 'criteria.manage' and pe.is_active = true
  ) then
    raise exception 'Chỉ người quản lý đánh giá tiêu chí mới được nhập phiếu của khoa.';
  end if;

  select ar.* into v_round
  from public.assessment_rounds ar
  join public.records r on r.id = ar.record_id
  where ar.record_id = p_assessment_record_id
    and r.record_type = 'ASSESSMENT'
    and r.organization_id = v_actor.organization_id
    and r.lifecycle_status = 'ACTIVE';
  if not found then raise exception 'Đợt tự đánh giá không thuộc phạm vi tổ chức hiện tại hoặc đã đóng.'; end if;
  if v_round.workflow_status <> 'IN_PROGRESS' then raise exception 'Chỉ nhập phiếu khi đợt đang ở giai đoạn tự đánh giá.'; end if;

  -- Kiểm tra trước để báo đúng mã tiêu chí bị vướng (RPC chấm chỉ báo lỗi chung).
  for v_row in select * from jsonb_array_elements(p_rows) loop
    v_item := nullif(v_row->>'item_id', '')::uuid;
    v_code := null;
    select coalesce(ci.code, '?') into v_code from public.criteria_items ci where ci.id = v_item;
    select * into v_scope from public.assessment_round_criteria
      where assessment_round_id = v_round.id and (criteria_item_id = v_item or criterion_id = v_item) limit 1;
    if not found then raise exception 'Tiêu chí % không thuộc phạm vi của đợt này.', coalesce(v_code, '?'); end if;
    if v_scope.lead_department_id is distinct from p_department_id then
      raise exception 'Tiêu chí % không do khoa/phòng này chủ trì trong đợt.', v_code;
    end if;
    if upper(coalesce(v_scope.applicability_status, 'APPLICABLE')) <> 'APPLICABLE' then
      raise exception 'Tiêu chí % đang được đánh dấu Không áp dụng trong đợt.', v_code;
    end if;
    select workflow_status into v_status from public.criterion_assessments
      where assessment_round_id = v_round.id and criteria_item_id = v_item;
    if v_status in ('REVIEWED', 'FINALIZED', 'COMPLETED', 'APPROVED') then
      raise exception 'Tiêu chí % đã được rà soát/chốt nên không nhập lại.', v_code;
    end if;
  end loop;

  for v_row in select * from jsonb_array_elements(p_rows) loop
    v_item := (v_row->>'item_id')::uuid;
    v_leveled := nullif(upper(trim(coalesce(v_row->>'leveled', ''))), '');
    if v_leveled is not null then
      perform public.qlcl_save_leveled_assessment_v1(
        p_assessment_record_id, p_actor_user_id, v_item, 'SUBMIT', v_leveled,
        nullif(v_row->>'sample_total', '')::int, nullif(v_row->>'sample_pass', '')::int,
        null, null, nullif(v_row->>'note', ''));
    else
      perform public.qlcl_save_criterion_assessment_v1(
        p_assessment_record_id, p_actor_user_id, v_item, 'SUBMIT',
        nullif(v_row->>'score', '')::numeric, nullif(v_row->>'result', ''), nullif(v_row->>'note', ''));
    end if;
    update public.criterion_assessments set
      self_department_id = p_department_id,
      self_value = nullif(v_row->>'norm', ''),
      self_note = nullif(v_row->>'note', ''),
      self_evidence_url = nullif(v_row->>'evidence_url', ''),
      self_imported_at = now(),
      self_imported_by = p_actor_user_id,
      review_override_reason = null
    where assessment_round_id = v_round.id and criteria_item_id = v_item;
    v_count := v_count + 1;
  end loop;

  insert into public.audit_logs(actor_user_id, record_id, table_name, row_id, action_type, old_value, new_value, reason, request_meta)
  values (p_actor_user_id, p_assessment_record_id, 'assessment_rounds', v_round.id, 'IMPORT_DEPARTMENT_SELF_ASSESSMENT', null,
    jsonb_build_object('department_id', p_department_id, 'imported_count', v_count, 'file_name', left(coalesce(p_file_name, ''), 200)),
    'Nhập phiếu khoa tự chấm',
    jsonb_build_object('source', 'department-excel-import', 'transaction', 'qlcl_import_department_self_assessment_v1'));

  return jsonb_build_object('ok', true, 'imported_count', v_count);
end;
$function$;

create or replace function public.qlcl_save_assessment_with_review_v1(
  p_assessment_record_id uuid,
  p_actor_user_id uuid,
  p_criteria_item_id uuid,
  p_action text,
  p_score numeric,
  p_result text,
  p_note text,
  p_leveled_result text,
  p_sample_total integer,
  p_sample_pass integer,
  p_risk_frequency text,
  p_risk_consequence text,
  p_override_reason text
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_round_id uuid;
  v_before public.criterion_assessments%rowtype;
  v_after public.criterion_assessments%rowtype;
  v_out jsonb;
  v_new text;
  v_reason text := nullif(trim(coalesce(p_override_reason, '')), '');
begin
  select id into v_round_id from public.assessment_rounds where record_id = p_assessment_record_id;
  select * into v_before from public.criterion_assessments
    where assessment_round_id = v_round_id and criteria_item_id = p_criteria_item_id;

  if nullif(trim(coalesce(p_leveled_result, '')), '') is not null then
    v_out := public.qlcl_save_leveled_assessment_v1(p_assessment_record_id, p_actor_user_id, p_criteria_item_id, p_action,
      p_leveled_result, p_sample_total, p_sample_pass, p_risk_frequency, p_risk_consequence, p_note);
  else
    v_out := public.qlcl_save_criterion_assessment_v1(p_assessment_record_id, p_actor_user_id, p_criteria_item_id, p_action,
      p_score, p_result, p_note);
  end if;

  if v_before.self_department_id is null then return v_out; end if;

  select * into v_after from public.criterion_assessments
    where assessment_round_id = v_round_id and criteria_item_id = p_criteria_item_id;
  v_new := case when v_after.leveled_result is not null then v_after.leveled_result
                else coalesce(trim_scale(v_after.score)::text, v_after.result) end;

  if v_new is distinct from v_before.self_value then
    if v_reason is null or length(v_reason) < 3 then
      raise exception 'Kết quả khác với khoa tự chấm: vui lòng ghi lý do điều chỉnh.';
    end if;
    update public.criterion_assessments set review_override_reason = v_reason where id = v_after.id;
    insert into public.audit_logs(actor_user_id, record_id, table_name, row_id, action_type, old_value, new_value, reason, request_meta)
    values (p_actor_user_id, p_assessment_record_id, 'criterion_assessments', v_after.id, 'OVERRIDE_DEPARTMENT_SELF_ASSESSMENT',
      jsonb_build_object('self_value', v_before.self_value, 'self_department_id', v_before.self_department_id),
      jsonb_build_object('value', v_new), v_reason,
      jsonb_build_object('source', 'qlcl-ui', 'transaction', 'qlcl_save_assessment_with_review_v1'));
  else
    update public.criterion_assessments set review_override_reason = null where id = v_after.id;
  end if;

  return v_out || jsonb_build_object('override', v_new is distinct from v_before.self_value);
end;
$function$;

revoke all on function public.qlcl_import_department_self_assessment_v1(uuid, uuid, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.qlcl_import_department_self_assessment_v1(uuid, uuid, uuid, jsonb, text) to service_role;
revoke all on function public.qlcl_save_assessment_with_review_v1(uuid, uuid, uuid, text, numeric, text, text, text, integer, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.qlcl_save_assessment_with_review_v1(uuid, uuid, uuid, text, numeric, text, text, text, integer, integer, text, text, text) to service_role;
