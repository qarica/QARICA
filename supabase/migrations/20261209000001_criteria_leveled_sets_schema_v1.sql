-- Bộ tiêu chí nhiều mức (TCCS 01:2026/BYT, Bộ 2.0): chỉ THÊM cột, không đổi hành vi hiện có.
-- criteria_sets.scoring_model: 'SCORE' (chấm điểm như 83 tiêu chí QĐ 6858) | 'LEVELED_PASS_FAIL' (Đạt/Không đạt/Không áp dụng theo mức).
alter table public.criteria_sets
  add column if not exists scoring_model text not null default 'SCORE',
  add column if not exists is_reference boolean not null default false,
  add column if not exists source_note text;

alter table public.criteria_sets drop constraint if exists criteria_sets_scoring_model_check;
alter table public.criteria_sets add constraint criteria_sets_scoring_model_check
  check (scoring_model in ('SCORE','LEVELED_PASS_FAIL'));

alter table public.criteria_items
  add column if not exists maturity_level smallint,
  add column if not exists item_no integer,
  add column if not exists standard_code text,
  add column if not exists standard_name text,
  add column if not exists part_name text,
  add column if not exists group_name text,
  add column if not exists assessment_method text,
  add column if not exists evidence_hint text,
  add column if not exists update_flag text,
  add column if not exists source_page integer,
  add column if not exists level_descriptions jsonb;

alter table public.criteria_items drop constraint if exists criteria_items_maturity_level_check;
alter table public.criteria_items add constraint criteria_items_maturity_level_check
  check (maturity_level is null or maturity_level between 1 and 5);

create index if not exists criteria_items_version_parent_idx
  on public.criteria_items(criteria_version_id, parent_criteria_item_id);
