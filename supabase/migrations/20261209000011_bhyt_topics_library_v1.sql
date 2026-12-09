-- Thư viện chuyên đề giám định BHYT (dữ liệu tham chiếu theo tổ chức, nạp từ file Excel tổng hợp chuyên đề; không hard-code theo bệnh viện).
-- Mỗi chuyên đề: mã, nhóm, tên, mã chi phí áp dụng, căn cứ pháp lý/thanh toán, quy tắc giám định, mã giảm trừ (QĐ 3618), khoảng cách tối thiểu (ngày) nếu có.
create table if not exists public.bhyt_review_topics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  topic_key text not null check (char_length(btrim(topic_key)) between 1 and 200),
  code text check (code is null or char_length(code) <= 40),
  group_name text check (group_name is null or char_length(group_name) <= 80),
  name text not null check (char_length(btrim(name)) between 1 and 500),
  error_type text check (error_type is null or error_type in ('AG','CC','CN','DM','KC','KH','SC','SH','SQ','ST')),
  cost_codes text[] not null default '{}',
  legal_basis text,
  payment_basis text,
  audit_rule text,
  deduction_code text,
  deduction_reason text,
  min_interval_days integer check (min_interval_days is null or min_interval_days between 1 and 3650),
  source_ref text,
  is_active boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, topic_key)
);
create index if not exists bhyt_topics_org_group_idx on public.bhyt_review_topics(organization_id, group_name, code);
alter table public.bhyt_review_topics enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_review_topics;
create policy qlcl_authenticated_select on public.bhyt_review_topics for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

-- Mã người bệnh nội bộ của HIS (MA_BN) để dò lại trên HIS và nối các lượt của cùng người bệnh (chuyên đề khoảng cách). KHÔNG phải họ tên/số thẻ.
alter table public.bhyt_review_findings add column if not exists patient_code text check (patient_code is null or char_length(patient_code) <= 60);
create index if not exists bhyt_review_patient_idx on public.bhyt_review_findings(organization_id, patient_code) where patient_code is not null;
