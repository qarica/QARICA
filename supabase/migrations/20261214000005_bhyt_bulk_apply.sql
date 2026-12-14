-- Toàn bộ danh sách đã xem trước được ghi trong một giao dịch hoặc không ghi dòng nào.
create or replace function public.bhyt_bulk_apply(
  p_organization_id uuid, p_actor uuid, p_action text, p_rows jsonb, p_patch jsonb
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  affected integer;
  target text := p_patch->>'status';
  note text := p_patch->>'resolution_note';
  assigned uuid := (p_patch->>'department_id')::uuid;
  deadline date := (p_patch->>'due_date')::date;
  stamp timestamptz := clock_timestamp();
begin
  if p_actor is null or p_organization_id is null or p_action is null
    or p_action not in ('ASSIGN_DEPARTMENT','SEND','SET_STATUS')
    or jsonb_typeof(p_rows) is distinct from 'array'
    or jsonb_array_length(p_rows) not between 1 and 5000 then
    raise exception 'Invalid bulk request';
  end if;
  if p_action = 'ASSIGN_DEPARTMENT' then
    perform 1 from public.departments where id = assigned and organization_id = p_organization_id and is_active for share;
    if not found then raise exception 'Department unavailable' using errcode = 'P0002'; end if;
  elsif p_action = 'SEND' then
    if deadline is null or deadline < (stamp at time zone 'Asia/Ho_Chi_Minh')::date then
      raise exception 'Invalid deadline';
    end if;
  elsif target is null or target not in ('OPEN','EXPLAINED','CORRECTED','REJECTED','CLOSED')
    or (target not in ('OPEN','EXPLAINED') and nullif(btrim(note),'') is null) then
    raise exception 'Invalid status';
  end if;

  update public.bhyt_review_findings as f set
    updated_at = stamp, updated_by = p_actor,
    department_id = case when p_action = 'ASSIGN_DEPARTMENT' then assigned else f.department_id end,
    sent_at = case when p_action = 'SEND' then stamp else f.sent_at end,
    sent_by = case when p_action = 'SEND' then p_actor else f.sent_by end,
    due_date = case when p_action = 'SEND' then deadline else f.due_date end,
    status = case when p_action = 'SET_STATUS' then target else f.status end,
    resolution_note = case when p_action = 'SET_STATUS' then note else f.resolution_note end,
    outcome_status = case when p_action = 'SET_STATUS' and target in ('EXPLAINED','CORRECTED','REJECTED')
      then target else f.outcome_status end
  from jsonb_to_recordset(p_rows) as x(id uuid, updated_at timestamptz)
  where f.id = x.id and f.organization_id = p_organization_id and f.updated_at = x.updated_at
    and f.status <> 'CLOSED'
    and (p_action <> 'ASSIGN_DEPARTMENT' or f.department_id is null)
    and (p_action <> 'SEND' or (f.status = 'OPEN' and f.department_id is not null))
    and (f.batch_id is null or exists (
      select 1 from public.bhyt_import_batches as b
      where b.id = f.batch_id and b.organization_id = p_organization_id
        and (p_action <> 'SET_STATUS' or target not in ('EXPLAINED','REJECTED') or b.kind not in ('SELF_CHECK','PRE_NOTICE'))
    ));
  get diagnostics affected = row_count;
  if affected <> jsonb_array_length(p_rows) then
    raise exception 'Selection changed' using errcode = 'P0002';
  end if;
  return affected;
end $$;
revoke all on function public.bhyt_bulk_apply(uuid,uuid,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.bhyt_bulk_apply(uuid,uuid,text,jsonb,jsonb) to service_role;
