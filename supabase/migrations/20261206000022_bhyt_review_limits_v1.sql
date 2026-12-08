-- Giới hạn số lượng theo ngày/ca (cấu hình theo dịch vụ hoặc nhóm dịch vụ), dùng chung cho nhiều chuyên đề giám định:
-- CASE_DAY = tổng số lượng trong một ca trong một ngày; CASE = tổng trong một ca; FACILITY_DAY = số ca có dịch vụ trong một ngày toàn cơ sở (vd công suất chạy thận).
-- Khớp dịch vụ: CODE (đúng mã), PREFIX (đầu mã, vd 17. = PHCN), NAME (tên chứa cụm từ).
create table if not exists public.bhyt_review_limits (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  scope text not null check (scope in ('CASE_DAY','CASE','FACILITY_DAY')),
  match_type text not null check (match_type in ('CODE','PREFIX','NAME')),
  match_value text not null check (char_length(btrim(match_value)) between 1 and 120),
  max_quantity numeric(10,2) not null check (max_quantity >= 0),
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (organization_id, scope, match_type, match_value)
);
alter table public.bhyt_review_limits enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_review_limits;
create policy qlcl_authenticated_select on public.bhyt_review_limits for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
