-- Lô nhập sổ rà soát BHYT: mỗi file nhập là một lô thuộc một loại (tự kiểm tra / chuyên đề / giám định quý / khác).
-- Ca gắn với lô và số thứ tự dòng trong file để xem lại đúng như Excel; cùng một ca ở file khác vẫn là dòng riêng của lô đó.
create table if not exists public.bhyt_import_batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  kind text not null check (kind in ('SELF_CHECK','TOPIC','QUARTERLY','OTHER')),
  label text not null check (char_length(btrim(label)) between 1 and 120),
  period text check (period is null or period ~ '^\d{4}-Q[1-4]$'),
  source_file text,
  object_type text check (object_type is null or object_type in ('DRUG','TECHNIQUE','SUPPLY','OTHER')),
  rows_checked integer check (rows_checked is null or rows_checked >= 0),
  finding_count integer not null default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists bhyt_batches_org_idx on public.bhyt_import_batches (organization_id, kind, period, created_at desc);
alter table public.bhyt_import_batches enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_import_batches;
create policy qlcl_authenticated_select on public.bhyt_import_batches for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

alter table public.bhyt_review_findings
  add column if not exists batch_id uuid references public.bhyt_import_batches(id) on delete cascade,
  add column if not exists source_row_no integer,
  add column if not exists result_date date;
create index if not exists bhyt_review_batch_idx on public.bhyt_review_findings (batch_id, source_row_no);

-- Chống trùng theo lô (không còn theo cả sổ): nhập lại cùng file vào cùng lô không tạo dòng đôi.
drop index if exists public.bhyt_review_import_uidx;
create unique index if not exists bhyt_review_import_batch_uidx
  on public.bhyt_review_findings (batch_id, lower(case_ref), rule_code, coalesce(lower(item_code), ''), review_date)
  where source = 'IMPORT';
