-- Anh Vinh 25/12/2026: "Cho tự duyệt" vì phần mềm hiện chỉ có 1 người dùng.
-- Quy tắc "hai người" (người xác minh phải khác người được giao / người nộp) trở thành tùy chọn theo tổ chức,
-- mặc định TẮT. Bật lại: update public.organizations set require_two_person_approval = true where id = ...;
-- Phê duyệt CAPA đọc cùng cột này ở API (/api/capa/[id]/workflow).

alter table public.organizations
  add column if not exists require_two_person_approval boolean not null default false;

create or replace function public.qlcl_two_person_required_for_record(p_record_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce((
    select o.require_two_person_approval
    from public.records r
    join public.organizations o on o.id = r.organization_id
    where r.id = p_record_id
  ), false);
$$;

revoke all on function public.qlcl_two_person_required_for_record(uuid) from public, anon, authenticated;

do $mig$
declare
  v_def text;
  v_new text;
begin
  v_def := pg_get_functiondef('public.qlcl_verify_action_v1(uuid,uuid,text)'::regprocedure);
  v_new := replace(v_def,
    'if v_action.assignment_target_type=''USER'' and v_action.assignee_user_id=p_actor_user_id then',
    'if v_action.assignment_target_type=''USER'' and v_action.assignee_user_id=p_actor_user_id and public.qlcl_two_person_required_for_record(v_action.record_id) then');
  if v_new = v_def then raise exception 'Không tìm thấy điều kiện tự xác minh trong qlcl_verify_action_v1'; end if;
  execute v_new;

  v_def := pg_get_functiondef('public.qlcl_verify_action_department_execution_v1(uuid,uuid,text)'::regprocedure);
  v_new := replace(v_def,
    'if v_submitted_by is not null and v_submitted_by = p_actor_user_id then',
    'if v_submitted_by is not null and v_submitted_by = p_actor_user_id and public.qlcl_two_person_required_for_record((select a.record_id from public.actions a where a.id = v_action_id)) then');
  if v_new = v_def then raise exception 'Không tìm thấy điều kiện tự xác minh trong qlcl_verify_action_department_execution_v1'; end if;
  execute v_new;
end
$mig$;
