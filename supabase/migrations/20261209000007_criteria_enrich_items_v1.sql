-- Bổ sung/sửa dữ liệu tiểu mục của bộ tiêu chí đã nhập (phương pháp, minh chứng, mức) theo mã tiểu mục.
-- Chỉ service_role gọi (qua route nhập bộ chuẩn). Không đổi tiêu chí, chỉ cập nhật các cột nêu trên.
create or replace function public.qlcl_enrich_criteria_items_v1(p_organization_id uuid, p_set_code text, p_rows jsonb)
returns integer
language plpgsql security definer set search_path to ''
as $function$
declare v_count integer;
begin
  with src as (
    select * from jsonb_to_recordset(p_rows) as x(code text, level int, method text, evidence text)
  ), upd as (
    update public.criteria_items ci set
      maturity_level = coalesce(src.level, ci.maturity_level),
      assessment_method = coalesce(src.method, ci.assessment_method),
      evidence_hint = coalesce(src.evidence, ci.evidence_hint),
      updated_at = now()
    from src, public.criteria_items t
    join public.criteria_set_versions v on v.id = t.criteria_version_id
    join public.criteria_sets s on s.id = v.criteria_set_id
    where ci.id = t.id and t.code = src.code and t.parent_criteria_item_id is not null
      and s.organization_id = p_organization_id and s.code = p_set_code
    returning ci.id
  )
  select count(*) into v_count from upd;
  return v_count;
end;
$function$;
revoke all on function public.qlcl_enrich_criteria_items_v1(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.qlcl_enrich_criteria_items_v1(uuid,text,jsonb) to service_role;
