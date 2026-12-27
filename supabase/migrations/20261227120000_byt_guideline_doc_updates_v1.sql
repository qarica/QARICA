-- Văn bản phác đồ Bộ Y tế mới do quản trị viên nhập trên QARICA (tab Phác đồ BYT, Rà soát chi phí BHYT).
-- Một dòng = một văn bản mới; nếu thay văn bản cũ thì ghi số văn bản cũ và phạm vi thay (toàn bộ / một phần).
-- Màn hình tự gắn nhãn "văn bản đã bị thay" ở mọi nơi còn dẫn văn bản cũ. Ghi qua API bhyt_review.manage (service role).
create table if not exists public.byt_guideline_doc_updates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  doc_no text not null check (length(btrim(doc_no)) between 3 and 80),
  title text not null check (length(btrim(title)) between 3 and 400),
  issued_on date,
  replaces_no text check (replaces_no is null or length(btrim(replaces_no)) between 3 and 80),
  scope text not null default 'NEW' check (scope in ('FULL', 'PARTIAL', 'NEW')),
  scope_note text check (scope_note is null or length(scope_note) <= 1000),
  group_ids text[] not null default '{}',
  file_bucket text,
  file_path text,
  file_name text check (file_name is null or length(file_name) <= 300),
  note text check (note is null or length(note) <= 2000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index if not exists byt_guideline_doc_updates_org_idx on public.byt_guideline_doc_updates (organization_id, created_at desc) where archived_at is null;
alter table public.byt_guideline_doc_updates enable row level security;
drop policy if exists qlcl_authenticated_select on public.byt_guideline_doc_updates;
create policy qlcl_authenticated_select on public.byt_guideline_doc_updates for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
revoke insert, update, delete on public.byt_guideline_doc_updates from anon, authenticated;
