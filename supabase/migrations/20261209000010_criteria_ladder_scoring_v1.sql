-- Bộ 2.0 (bậc thang 1–5): file nguồn có cột ĐẠT/KHÔNG ĐẠT cho từng tiểu mục → cho chấm thật, không còn "tham chiếu".
-- scoring_model mới 'LADDER_1_5': mỗi tiểu mục chấm Đạt/Không đạt/Không áp dụng; mức (1–5) của tiêu chí được suy ra
-- từ bậc thang ở tầng ứng dụng (src/lib/ladder-scoring.ts) — không thêm cột điểm để tránh hai nguồn sự thật.
alter table public.criteria_sets drop constraint if exists criteria_sets_scoring_model_check;
alter table public.criteria_sets add constraint criteria_sets_scoring_model_check
  check (scoring_model in ('SCORE','LEVELED_PASS_FAIL','LADDER_1_5'));

update public.criteria_sets
   set scoring_model = 'LADDER_1_5', is_reference = false
 where code = 'BV2.0-2026' and (scoring_model <> 'LADDER_1_5' or is_reference);

-- Phạm vi đợt: bộ bậc thang cũng chỉ lấy tiểu mục (tiêu chí cha chỉ là nhóm hiển thị).
create or replace function public.qlcl_skip_leveled_parent_scope_v1()
returns trigger
language plpgsql security definer set search_path to ''
as $function$
declare v_leveled boolean;
begin
  select exists (
    select 1
    from public.criteria_items ci
    join public.criteria_set_versions v on v.id = ci.criteria_version_id
    join public.criteria_sets s on s.id = v.criteria_set_id
    where ci.id = coalesce(new.criteria_item_id, new.criterion_id)
      and s.scoring_model in ('LEVELED_PASS_FAIL','LADDER_1_5')
      and ci.parent_criteria_item_id is null
      and exists (select 1 from public.criteria_items ch where ch.parent_criteria_item_id = ci.id)
  ) into v_leveled;
  if v_leveled then return null; end if;
  return new;
end;
$function$;
