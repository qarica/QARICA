-- Chấm Đạt / Không đạt / Không áp dụng theo mức (TCCS 01:2026/BYT mục 5.2–5.3).
-- Thêm cột vào criterion_assessments và RPC bọc qlcl_save_criterion_assessment_v1 (giữ nguyên mọi kiểm tra quyền/trạng thái).
alter table public.criterion_assessments
  add column if not exists leveled_result text,
  add column if not exists sample_total integer,
  add column if not exists sample_pass integer,
  add column if not exists risk_frequency text,
  add column if not exists risk_consequence text,
  add column if not exists risk_level text;

alter table public.criterion_assessments drop constraint if exists criterion_assessments_leveled_check;
alter table public.criterion_assessments add constraint criterion_assessments_leveled_check check (
  (leveled_result is null or leveled_result in ('PASS','FAIL','NA'))
  and (sample_total is null or sample_total > 0)
  and (sample_pass is null or (sample_pass >= 0 and sample_total is not null and sample_pass <= sample_total))
  and (risk_frequency is null or risk_frequency in ('RARE','UNLIKELY','POSSIBLE','LIKELY','CERTAIN'))
  and (risk_consequence is null or risk_consequence in ('NONE','MINOR','MODERATE','MAJOR','SEVERE'))
  and (risk_level is null or risk_level in ('LOW','MEDIUM','HIGH','VERY_HIGH'))
);

create or replace function public.qlcl_save_leveled_assessment_v1(
  p_assessment_record_id uuid, p_actor_user_id uuid, p_criteria_item_id uuid, p_action text,
  p_leveled_result text, p_sample_total integer, p_sample_pass integer,
  p_risk_frequency text, p_risk_consequence text, p_note text
) returns jsonb
language plpgsql security definer set search_path to ''
as $function$
declare
  v_res text := upper(trim(coalesce(p_leveled_result,'')));
  v_text text;
  v_level text;
  v_matrix text[][] := array[
    array['LOW','LOW','MEDIUM','MEDIUM','HIGH'],
    array['LOW','LOW','MEDIUM','HIGH','VERY_HIGH'],
    array['LOW','MEDIUM','HIGH','HIGH','VERY_HIGH'],
    array['MEDIUM','MEDIUM','HIGH','VERY_HIGH','VERY_HIGH'],
    array['MEDIUM','MEDIUM','HIGH','VERY_HIGH','VERY_HIGH']];
  v_f int; v_c int; v_out jsonb; v_round uuid;
begin
  if v_res not in ('PASS','FAIL','NA') then raise exception 'Kết quả phải là Đạt, Không đạt hoặc Không áp dụng.'; end if;
  if p_sample_pass is not null and (p_sample_total is null or p_sample_total<=0 or p_sample_pass<0 or p_sample_pass>p_sample_total) then
    raise exception 'Số mẫu đạt không hợp lệ so với cỡ mẫu.';
  end if;
  -- Mẫu ≥ 80% => Đạt; < 80% => Không đạt (mục 5.2); không ghi đè lựa chọn Không áp dụng.
  if v_res<>'NA' and p_sample_total is not null and p_sample_pass is not null then
    v_res := case when p_sample_pass::numeric/p_sample_total >= 0.8 then 'PASS' else 'FAIL' end;
  end if;
  if v_res='FAIL' and p_risk_frequency is not null and p_risk_consequence is not null then
    v_f := array_position(array['RARE','UNLIKELY','POSSIBLE','LIKELY','CERTAIN'], upper(p_risk_frequency));
    v_c := array_position(array['NONE','MINOR','MODERATE','MAJOR','SEVERE'], upper(p_risk_consequence));
    if v_f is null or v_c is null then raise exception 'Tần suất hoặc hậu quả không hợp lệ.'; end if;
    v_level := v_matrix[v_f][v_c];
  end if;

  v_text := case v_res when 'PASS' then 'Đạt' when 'FAIL' then 'Không đạt' else 'Không áp dụng' end;
  v_out := public.qlcl_save_criterion_assessment_v1(p_assessment_record_id,p_actor_user_id,p_criteria_item_id,p_action,null,v_text,p_note);

  select id into v_round from public.assessment_rounds where record_id=p_assessment_record_id;
  update public.criterion_assessments set
    leveled_result=v_res, sample_total=p_sample_total, sample_pass=p_sample_pass,
    risk_frequency=case when v_res='FAIL' then upper(p_risk_frequency) end,
    risk_consequence=case when v_res='FAIL' then upper(p_risk_consequence) end,
    risk_level=case when v_res='FAIL' then v_level end
  where assessment_round_id=v_round and criteria_item_id=p_criteria_item_id;

  return v_out || jsonb_build_object('leveled_result',v_res,'risk_level',v_level);
end;
$function$;

revoke all on function public.qlcl_save_leveled_assessment_v1(uuid,uuid,uuid,text,text,integer,integer,text,text,text) from public, anon, authenticated;
grant execute on function public.qlcl_save_leveled_assessment_v1(uuid,uuid,uuid,text,text,integer,integer,text,text,text) to service_role;
