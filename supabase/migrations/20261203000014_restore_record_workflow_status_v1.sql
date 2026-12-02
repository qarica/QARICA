-- Sửa lỗi: khôi phục hồ sơ đã hủy chỉ đưa records.lifecycle_status về ACTIVE, còn workflow_status của bảng nghiệp vụ
-- vẫn là CANCELLED → hồ sơ "sống" nhưng không còn nút thao tác nào (Báo cáo, Chỉ đạo, Finding, CAPA, ...).
-- Cách sửa: khi HỦY ghi lại workflow_status trước đó vào audit_logs.old_value; khi KHÔI PHỤC trả đúng trạng thái đó
-- (hồ sơ hủy từ trước bản vá không có ghi nhớ → dùng trạng thái khởi tạo của từng loại).
create or replace function public.qlcl_domain_workflow_status(p_record_id uuid, p_type text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare v text;
begin
  if p_type = 'ACTION' then select workflow_status into v from public.actions where record_id = p_record_id;
  elsif p_type = 'PROGRAM' then select workflow_status into v from public.work_programs where record_id = p_record_id;
  elsif p_type = 'REPORT' then select workflow_status into v from public.reporting_obligations where record_id = p_record_id;
  elsif p_type = 'MONITORING' then select workflow_status into v from public.monitoring_rounds where record_id = p_record_id;
  elsif p_type = 'FINDING' then select workflow_status into v from public.findings where record_id = p_record_id;
  elsif p_type = 'CAPA' then select workflow_status into v from public.capas where record_id = p_record_id;
  elsif p_type = 'INCIDENT' then select workflow_status into v from public.incidents where record_id = p_record_id;
  elsif p_type = 'AUDIT' then select workflow_status into v from public.audits where record_id = p_record_id;
  elsif p_type = 'FEEDBACK' then select workflow_status into v from public.feedback_records where record_id = p_record_id;
  elsif p_type = 'DIRECTIVE' then select workflow_status into v from public.external_directives where record_id = p_record_id;
  end if;
  return v;
end $$;

create or replace function public.qlcl_restore_domain_workflow_status(p_record_id uuid, p_type text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_prev text; v_status text;
begin
  select old_value ->> 'workflow_status' into v_prev
  from public.audit_logs
  where record_id = p_record_id and action_type = 'CANCEL_RECORD' and old_value ? 'workflow_status'
  order by created_at desc limit 1;
  v_status := coalesce(nullif(v_prev, 'CANCELLED'), case p_type
    when 'ACTION' then 'NOT_STARTED' when 'PROGRAM' then 'DRAFT' when 'REPORT' then 'NOT_DUE'
    when 'MONITORING' then 'SCHEDULED' when 'FINDING' then 'OPEN' when 'CAPA' then 'DRAFT'
    when 'INCIDENT' then 'REPORTED' when 'AUDIT' then 'DRAFT' when 'FEEDBACK' then 'RECEIVED'
    when 'DIRECTIVE' then 'OPEN' end);
  if v_status is null then return; end if;
  if p_type = 'ACTION' then update public.actions set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'PROGRAM' then update public.work_programs set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'REPORT' then update public.reporting_obligations set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'MONITORING' then update public.monitoring_rounds set workflow_status = v_status where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'FINDING' then update public.findings set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'CAPA' then update public.capas set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'INCIDENT' then update public.incidents set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'AUDIT' then update public.audits set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'FEEDBACK' then update public.feedback_records set workflow_status = v_status where record_id = p_record_id and workflow_status = 'CANCELLED';
  elsif p_type = 'DIRECTIVE' then update public.external_directives set workflow_status = v_status, updated_at = now() where record_id = p_record_id and workflow_status = 'CANCELLED';
  end if;
end $$;
revoke all on function public.qlcl_domain_workflow_status(uuid, text) from public, anon, authenticated;
revoke all on function public.qlcl_restore_domain_workflow_status(uuid, text) from public, anon, authenticated;

do $$
declare v_def text; v_new text;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'qlcl_change_record_lifecycle_v1';
  if v_def is null then raise exception 'Không có hàm qlcl_change_record_lifecycle_v1'; end if;
  if position('v_prev_wf' in v_def) > 0 then return; end if;
  v_new := replace(v_def, E'v_child_record_id uuid;\nbegin', E'v_child_record_id uuid;\n  v_prev_wf text;\nbegin');
  v_new := replace(v_new, E'v_target:=''CANCELLED'';\n', E'v_target:=''CANCELLED'';\n    v_prev_wf:=public.qlcl_domain_workflow_status(p_record_id,v_record.record_type);\n');
  v_new := replace(v_new, E'v_target:=''ACTIVE'';\n', E'v_target:=''ACTIVE'';\n    perform public.qlcl_restore_domain_workflow_status(p_record_id,v_record.record_type);\n');
  v_new := replace(v_new, E'jsonb_build_object(''lifecycle_status'',v_record.lifecycle_status),\n    jsonb_build_object(''lifecycle_status'',v_target),', E'jsonb_build_object(''lifecycle_status'',v_record.lifecycle_status,''workflow_status'',v_prev_wf),\n    jsonb_build_object(''lifecycle_status'',v_target),');
  if position('v_prev_wf:=public' in v_new) = 0 or position('qlcl_restore_domain_workflow_status' in v_new) = 0 or position('''workflow_status'',v_prev_wf' in v_new) = 0 then
    raise exception 'Không chèn đủ 3 điểm vào qlcl_change_record_lifecycle_v1';
  end if;
  execute v_new;
end $$;
