-- Một giao dịch cho mỗi lần thay thế. Không dùng quyền chủ sở hữu.
create or replace function public.bhyt_replace_limits(p_organization_id uuid, p_actor uuid, p_items jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if p_organization_id is null or p_actor is null or jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) > 500 then
    raise exception 'Invalid BHYT limits payload';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('bhyt_limits:' || p_organization_id::text, 0));
  delete from public.bhyt_review_limits where organization_id = p_organization_id;
  insert into public.bhyt_review_limits (organization_id, created_by, scope, match_type, match_value, max_quantity, note)
  select p_organization_id, p_actor, scope, match_type, match_value, max_quantity, note
    from jsonb_to_recordset(p_items) as x(scope text, match_type text, match_value text, max_quantity numeric, note text);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.bhyt_replace_limits(uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.bhyt_replace_limits(uuid,uuid,jsonb) to service_role;
