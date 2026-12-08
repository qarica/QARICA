-- Với bộ tiêu chí chấm theo mức (LEVELED_PASS_FAIL), phạm vi đợt đánh giá chỉ gồm tiêu chí con (tiểu mục);
-- tiêu chuẩn cha chỉ là nhóm hiển thị. Chặn ngay khi đưa vào phạm vi (BEFORE INSERT, trả NULL = bỏ qua dòng),
-- nên mọi đường tạo đợt (tạo trực tiếp, plan bundle) đều đúng mà không phải sửa các hàm lớn đang chạy.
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
      and s.scoring_model = 'LEVELED_PASS_FAIL'
      and ci.parent_criteria_item_id is null
      and exists (select 1 from public.criteria_items ch where ch.parent_criteria_item_id = ci.id)
  ) into v_leveled;
  if v_leveled then return null; end if;
  return new;
end;
$function$;

drop trigger if exists trg_leveled_parent_scope_skip_v1 on public.assessment_round_criteria;
create trigger trg_leveled_parent_scope_skip_v1
  before insert on public.assessment_round_criteria
  for each row execute function public.qlcl_skip_leveled_parent_scope_v1();
