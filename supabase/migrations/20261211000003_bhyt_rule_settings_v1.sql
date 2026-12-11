-- Cấu hình bật/tắt và mức nguy cơ từng quy tắc rà soát BHYT, theo tổ chức. Không có dòng = quy tắc chạy mặc định (bật, giữ mức nguy cơ do quy tắc tự tính).
-- Chỉ lưu cấu hình; logic quy tắc nằm trong mã (src/lib/bhyt-*-rules.ts). Ghi qua API bhyt_review.manage (service role).
create table if not exists public.bhyt_review_rule_settings (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  rule_code text not null check (length(btrim(rule_code)) between 1 and 120),
  enabled boolean not null default true,
  risk_override text check (risk_override is null or risk_override in ('LOW', 'MEDIUM', 'HIGH')),
  note text check (note is null or length(note) <= 500),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (organization_id, rule_code)
);
alter table public.bhyt_review_rule_settings enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_review_rule_settings;
create policy qlcl_authenticated_select on public.bhyt_review_rule_settings for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
