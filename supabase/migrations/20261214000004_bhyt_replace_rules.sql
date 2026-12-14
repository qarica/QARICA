-- Chỉ thay nhóm có trong file. Nguồn WORKBOOK cũ không xác định được tên file nên giữ nguyên.
-- NULL là danh sách khai tay, cho phép xóa bằng mảng rỗng có chủ đích.
create or replace function public.bhyt_replace_rules(
  p_organization_id uuid, p_actor uuid, p_source text, p_rules jsonb, p_pairs jsonb
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_organization_id is null or p_actor is null
    or jsonb_typeof(p_rules) is distinct from 'array'
    or jsonb_typeof(p_pairs) is distinct from 'array' then
    raise exception 'Invalid BHYT rules payload';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('bhyt_rules:' || p_organization_id::text, 0));
  if p_source is null then
    if p_pairs <> '[]' or jsonb_array_length(p_rules) > 5000 then
      raise exception 'Invalid manual rules';
    end if;
    delete from public.bhyt_review_rules
      where organization_id = p_organization_id and source_ref is null and item_code is not null;
    insert into public.bhyt_review_rules (organization_id, created_by, item_code, icd_prefix, note)
      select p_organization_id, p_actor, item_code, icd_prefix, note
      from jsonb_to_recordset(p_rules) as x(item_code text, icd_prefix text, note text);
    return;
  end if;
  if p_source not like 'WORKBOOK:_%' or (p_rules = '[]' and p_pairs = '[]') then
    raise exception 'Invalid workbook';
  end if;
  if p_rules <> '[]' then
    delete from public.bhyt_review_rules where organization_id = p_organization_id and source_ref = p_source;
    insert into public.bhyt_review_rules
      (organization_id, created_by, source_ref, item_code, item_name, item_name_key, rule_type, icd_prefix, basis)
      select p_organization_id, p_actor, p_source, item_code, item_name, item_name_key, rule_type, icd_prefix, basis
      from jsonb_to_recordset(p_rules) as x(item_code text, item_name text, item_name_key text,
        rule_type text, icd_prefix text, basis text);
  end if;
  if p_pairs <> '[]' then
    delete from public.bhyt_review_exclusions where organization_id = p_organization_id and source_ref = p_source;
    insert into public.bhyt_review_exclusions (organization_id, created_by, source_ref, code_a, code_b)
      select p_organization_id, p_actor, p_source, code_a, code_b
      from jsonb_to_recordset(p_pairs) as x(code_a text, code_b text);
  end if;
end $$;
revoke all on function public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb) to service_role;
