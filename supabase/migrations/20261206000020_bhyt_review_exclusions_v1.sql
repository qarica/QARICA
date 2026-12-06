-- Cặp dịch vụ kỹ thuật không được thanh toán đồng thời (nạp từ file hướng dẫn giám định). Lưu một chiều có thứ tự code_a < code_b.
create table if not exists public.bhyt_review_exclusions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  code_a text not null check (char_length(btrim(code_a)) between 1 and 40),
  code_b text not null check (char_length(btrim(code_b)) between 1 and 40),
  source_ref text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  check (code_a < code_b),
  unique (organization_id, code_a, code_b)
);
alter table public.bhyt_review_exclusions enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_review_exclusions;
create policy qlcl_authenticated_select on public.bhyt_review_exclusions for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
