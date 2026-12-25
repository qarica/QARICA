-- Nghiệm thu đề tài NCKH và sáng kiến cải tiến (SKCT), đặt trong menu "Cải tiến chất lượng".
-- Generic theo tổ chức/năm: mỗi đợt nghiệm thu là một dòng research_acceptance_rounds (mốc thời gian, khung giờ,
-- bộ tiêu chí sàng lọc lưu dạng jsonb ngay trên đợt nên năm sau đổi phiếu không cần sửa code).
-- Hồ sơ (research_acceptance_items) mang phiếu kiểm tra + kết luận sàng lọc + hội đồng phân bổ + khung giờ báo cáo.
-- Chỉ THÊM bảng mới, không đụng bảng/hàm có sẵn. Ghi qua API service-role (projects.manage); RLS chỉ cho đọc
-- trong tổ chức với projects.view/projects.manage.

create table if not exists public.research_acceptance_rounds (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  work_year integer not null check (work_year between 2000 and 2100),
  title text not null check (char_length(btrim(title)) between 1 and 300),
  plan_ref text,
  notice_ref text,
  registration_decision_ref text,
  submit_email text,
  target_nckh integer check (target_nckh is null or target_nckh >= 0),
  target_skct integer check (target_skct is null or target_skct >= 0),
  confirm_date date,
  submit_deadline date,
  submit_deadline_time time not null default '17:00',
  review_notice_date date,
  supplement_deadline date,
  supplement_deadline_time time not null default '17:00',
  official_list_date date,
  screening_cutoff_date date,
  session_date date,
  day_start time not null default '08:00',
  day_end time not null default '17:00',
  lunch_start time default '11:30',
  lunch_end time default '13:30',
  present_minutes integer not null default 15 check (present_minutes between 1 and 120),
  discuss_minutes integer not null default 15 check (discuss_minutes between 0 and 120),
  arrive_before_minutes integer not null default 15 check (arrive_before_minutes between 0 and 240),
  criteria jsonb not null default '[]'::jsonb check (jsonb_typeof(criteria) = 'array'),
  status text not null default 'OPEN' check (status in ('OPEN','CLOSED')),
  note text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (day_end > day_start),
  check ((lunch_start is null and lunch_end is null) or (lunch_start is not null and lunch_end is not null and lunch_end > lunch_start))
);
create index if not exists research_acceptance_rounds_org_year_idx on public.research_acceptance_rounds(organization_id, work_year desc);

create table if not exists public.research_acceptance_councils (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  round_id uuid not null references public.research_acceptance_rounds(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  location text,
  chair_name text,
  secretary_name text,
  members text,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists research_acceptance_councils_round_idx on public.research_acceptance_councils(round_id, sort_order);

create table if not exists public.research_acceptance_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  round_id uuid not null references public.research_acceptance_rounds(id) on delete cascade,
  item_type text not null check (item_type in ('NCKH','SKCT')),
  reg_code text,
  title text not null check (char_length(btrim(title)) between 1 and 500),
  department_id uuid references public.departments(id),
  department_text text,
  lead_name text,
  members text,
  submitted_at timestamptz,
  submit_email boolean not null default false,
  submit_paper boolean not null default false,
  checks jsonb not null default '{}'::jsonb check (jsonb_typeof(checks) = 'object'),
  check_note text,
  conclusion text check (conclusion in ('ELIGIBLE','NEEDS_SUPPLEMENT','INELIGIBLE')),
  supplement_request text,
  ineligible_reason text,
  checked_by_name text,
  checked_on date,
  council_id uuid references public.research_acceptance_councils(id) on delete set null,
  present_order integer,
  slot_start time,
  slot_end time,
  acceptance_result text check (acceptance_result in ('PASS','PASS_WITH_REVISION','FAIL')),
  acceptance_note text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (conclusion is distinct from 'NEEDS_SUPPLEMENT' or char_length(btrim(coalesce(supplement_request,''))) > 0),
  check (conclusion is distinct from 'INELIGIBLE' or char_length(btrim(coalesce(ineligible_reason,''))) > 0),
  check (council_id is null or conclusion = 'ELIGIBLE'),
  check (slot_start is null or slot_end is null or slot_end > slot_start)
);
create unique index if not exists research_acceptance_items_round_code_uidx on public.research_acceptance_items(round_id, lower(btrim(reg_code))) where reg_code is not null and btrim(reg_code) <> '';
create index if not exists research_acceptance_items_round_idx on public.research_acceptance_items(round_id, item_type);
create index if not exists research_acceptance_items_council_idx on public.research_acceptance_items(council_id, present_order);

alter table public.research_acceptance_rounds enable row level security;
alter table public.research_acceptance_councils enable row level security;
alter table public.research_acceptance_items enable row level security;

drop policy if exists research_acceptance_select on public.research_acceptance_rounds;
create policy research_acceptance_select on public.research_acceptance_rounds for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()) and (public.has_permission('projects.view') or public.has_permission('projects.manage')));
drop policy if exists research_acceptance_select on public.research_acceptance_councils;
create policy research_acceptance_select on public.research_acceptance_councils for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()) and (public.has_permission('projects.view') or public.has_permission('projects.manage')));
drop policy if exists research_acceptance_select on public.research_acceptance_items;
create policy research_acceptance_select on public.research_acceptance_items for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()) and (public.has_permission('projects.view') or public.has_permission('projects.manage')));

revoke insert, update, delete on public.research_acceptance_rounds, public.research_acceptance_councils, public.research_acceptance_items from anon, authenticated;
grant select on public.research_acceptance_rounds, public.research_acceptance_councils, public.research_acceptance_items to authenticated;
grant all on public.research_acceptance_rounds, public.research_acceptance_councils, public.research_acceptance_items to service_role;
