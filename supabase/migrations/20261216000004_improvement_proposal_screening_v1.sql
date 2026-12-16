-- Sàng lọc đề xuất cải tiến: người đề xuất, lợi ích, chi phí, chấm điểm ưu tiên
-- và lưu lý do trả lại / không phê duyệt ngay trên đề xuất.
-- Chỉ thêm cột cho phép NULL; không đổi dữ liệu cũ.
alter table public.improvement_proposals
  add column if not exists proposer_name text,
  add column if not exists expected_benefit text,
  add column if not exists estimated_cost text,
  add column if not exists priority_impact smallint,
  add column if not exists priority_feasibility smallint,
  add column if not exists priority_urgency smallint,
  add column if not exists priority_note text,
  add column if not exists prioritized_at timestamptz,
  add column if not exists prioritized_by uuid,
  add column if not exists review_note text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'improvement_proposals_priority_scores_chk') then
    alter table public.improvement_proposals
      add constraint improvement_proposals_priority_scores_chk check (
        (priority_impact is null or priority_impact between 1 and 5)
        and (priority_feasibility is null or priority_feasibility between 1 and 5)
        and (priority_urgency is null or priority_urgency between 1 and 5)
      );
  end if;
end $$;

comment on column public.improvement_proposals.review_note is 'Lý do trả lại bổ sung hoặc không phê duyệt gần nhất';
comment on column public.improvement_proposals.priority_impact is 'Điểm tác động 1-5 khi sàng lọc';
comment on column public.improvement_proposals.priority_feasibility is 'Điểm khả thi 1-5 khi sàng lọc';
comment on column public.improvement_proposals.priority_urgency is 'Điểm cấp thiết 1-5 khi sàng lọc';
