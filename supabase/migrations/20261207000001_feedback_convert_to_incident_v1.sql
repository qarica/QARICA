-- Chuyển phản ánh thành sự cố (nguyên tử): tạo hồ sơ INCIDENT qua đúng hàm tạo hồ sơ chung, nối 2 hồ sơ bằng
-- record_links(CONVERTED_TO_INCIDENT) và ghi audit_logs trong cùng một giao dịch. Phản ánh gốc KHÔNG bị đóng/đổi trạng thái.
create or replace function public.qlcl_convert_feedback_to_incident_v1(
  p_feedback_record_id uuid,
  p_actor_user_id uuid,
  p_reason text,
  p_location_department_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_record public.records%rowtype;
  v_feedback public.feedback_records%rowtype;
  v_actor_dept uuid;
  v_dept uuid;
  v_now timestamptz := now();
  v_reason text := trim(coalesce(p_reason,''));
  v_tx jsonb;
  v_incident_record_id uuid;
begin
  if p_feedback_record_id is null or p_actor_user_id is null then
    raise exception 'Thiếu phản ánh hoặc người thực hiện';
  end if;
  if v_reason = '' then
    raise exception 'Cần ghi lý do chuyển thành sự cố';
  end if;

  select r.* into v_record
  from public.records r
  join public.profiles p on p.organization_id=r.organization_id
  where r.id=p_feedback_record_id
    and r.record_type='FEEDBACK'
    and p.user_id=p_actor_user_id
    and p.is_active=true
  for update of r;
  if not found then
    raise exception 'Không tìm thấy phản ánh hoặc ngoài phạm vi tổ chức';
  end if;
  if v_record.lifecycle_status <> 'ACTIVE' then
    raise exception 'Phản ánh không còn hoạt động';
  end if;

  select * into v_feedback from public.feedback_records where record_id=p_feedback_record_id for update;
  if not found then
    raise exception 'Không tìm thấy dữ liệu phản ánh';
  end if;
  if v_feedback.workflow_status = 'CLOSED' then
    raise exception 'Phản ánh đã đóng, không chuyển thành sự cố';
  end if;
  if exists (select 1 from public.record_links where source_record_id=p_feedback_record_id and relation_type='CONVERTED_TO_INCIDENT') then
    raise exception 'Phản ánh này đã được chuyển thành sự cố';
  end if;

  select primary_department_id into v_actor_dept from public.profiles where user_id=p_actor_user_id;
  v_dept := coalesce(p_location_department_id, v_feedback.related_department_id, v_record.owner_department_id, v_actor_dept);
  if v_dept is null then
    raise exception 'Cần chọn khoa/phòng nơi xảy ra sự cố';
  end if;

  v_tx := public.qlcl_create_domain_record_v1(
    p_actor_user_id, 'INCIDENT', v_record.title, v_record.work_year, v_dept, null,
    jsonb_build_object(
      'report_type','VOLUNTARY',
      'incident_location_primary_department_id', v_dept,
      'occurred_at', coalesce(v_feedback.received_at, v_now),
      'reported_at', v_now,
      'initial_description', '[Chuyển từ phản ánh '||v_record.record_code||'] '||coalesce(nullif(trim(v_feedback.description),''), v_record.title)||E'\nLý do chuyển: '||v_reason
    )
  );
  v_incident_record_id := nullif(v_tx->>'record_id','')::uuid;
  if v_incident_record_id is null then
    raise exception 'Kết quả tạo sự cố không hợp lệ';
  end if;

  insert into public.record_links(source_record_id,target_record_id,relation_type,metadata,created_by)
  values (p_feedback_record_id, v_incident_record_id, 'CONVERTED_TO_INCIDENT',
          jsonb_build_object('reason',v_reason,'converted_by',p_actor_user_id), p_actor_user_id);

  insert into public.audit_logs(actor_user_id,record_id,table_name,row_id,action_type,new_value,reason,request_meta)
  values (p_actor_user_id,p_feedback_record_id,'feedback_records',v_feedback.id,'FEEDBACK_CONVERT_TO_INCIDENT',
          jsonb_build_object('incident_record_id',v_incident_record_id,'incident_code',v_tx->>'record_code'),
          v_reason,
          jsonb_build_object('source','qlcl-ui','transaction','qlcl_convert_feedback_to_incident_v1'));

  return jsonb_build_object('ok',true,'incident_record_id',v_incident_record_id,'incident_code',v_tx->>'record_code');
end;
$function$;

revoke all on function public.qlcl_convert_feedback_to_incident_v1(uuid,uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.qlcl_convert_feedback_to_incident_v1(uuid,uuid,text,uuid) to service_role;
