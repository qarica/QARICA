-- Giải trình BHYT: (1) câu giải trình mẫu dùng chung trên mọi máy, theo loại lỗi (rule_code) của tổ chức;
-- (2) hạn trả file giải trình cho BHXH của từng lô. Chỉ THÊM bảng/cột mới, không đổi hay xóa dữ liệu có sẵn.

alter table public.bhyt_import_batches
  add column if not exists response_due_date date;

create table if not exists public.bhyt_explain_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  rule_code text not null check (char_length(rule_code) between 1 and 80),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (organization_id, rule_code, body)
);
create index if not exists bhyt_explain_templates_org_rule_idx on public.bhyt_explain_templates (organization_id, rule_code, created_at desc);

-- Như các bảng BHYT khác: chỉ truy cập qua API (kiểm tổ chức + quyền), không đọc/ghi trực tiếp từ trình duyệt.
alter table public.bhyt_explain_templates enable row level security;
revoke all on table public.bhyt_explain_templates from public, anon, authenticated;
grant select, insert, update, delete on table public.bhyt_explain_templates to service_role;
drop policy if exists bhyt_api_only on public.bhyt_explain_templates;
create policy bhyt_api_only on public.bhyt_explain_templates as restrictive for all to anon, authenticated using (false) with check (false);
