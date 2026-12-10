-- Mã khoa trong dữ liệu HIS/XML (MA_KHOA, ví dụ K03) ↔ khoa trong QARICA. Cấu hình theo tổ chức, không viết cứng.
create table if not exists public.bhyt_department_codes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  his_code text not null check (length(btrim(his_code)) between 1 and 40),
  department_id uuid not null references public.departments(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists bhyt_department_codes_uidx on public.bhyt_department_codes (organization_id, lower(btrim(his_code)));
alter table public.bhyt_department_codes enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_department_codes;
create policy qlcl_authenticated_select on public.bhyt_department_codes for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
