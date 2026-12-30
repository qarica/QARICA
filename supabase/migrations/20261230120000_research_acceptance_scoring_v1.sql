-- Nghiệm thu NCKH/SKCT, phần 2: thành phần hội đồng, phiếu chấm điểm của từng thành viên, biên bản họp và quyết định công nhận.
-- Một nguồn dữ liệu: thành phần hội đồng chuyển từ 3 cột chữ (chair_name, secretary_name, members) sang bảng thành viên;
-- điểm trung bình và xếp loại luôn tính từ các phiếu chấm, không lưu lại.

-- 1. Đợt: phiếu chấm điểm + thang xếp loại theo từng loại hình, quyết định thành lập hội đồng, mẫu quyết định công nhận.
alter table public.research_acceptance_rounds
  add column if not exists score_forms jsonb not null default '{}'::jsonb check (jsonb_typeof(score_forms) = 'object'),
  add column if not exists council_decision_ref text,
  add column if not exists council_decision_date date,
  add column if not exists decision_settings jsonb not null default '{}'::jsonb check (jsonb_typeof(decision_settings) = 'object');

-- 2. Thành viên hội đồng (Chủ tịch, Phó chủ tịch, Thành viên, Thư ký). Thư ký mặc định không chấm điểm.
create table if not exists public.research_acceptance_council_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  council_id uuid not null references public.research_acceptance_councils(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 160),
  role text not null default 'MEMBER' check (role in ('CHAIR','VICE_CHAIR','MEMBER','SECRETARY')),
  is_scorer boolean not null default true,
  sort_order integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists research_acceptance_council_members_council_idx on public.research_acceptance_council_members(council_id, sort_order);

-- Chuyển dữ liệu chữ cũ (nếu có) sang bảng thành viên rồi bỏ 3 cột chữ.
insert into public.research_acceptance_council_members (organization_id, council_id, full_name, role, is_scorer, sort_order)
select c.organization_id, c.id, btrim(c.chair_name), 'CHAIR', true, 1 from public.research_acceptance_councils c where btrim(coalesce(c.chair_name, '')) <> '';
insert into public.research_acceptance_council_members (organization_id, council_id, full_name, role, is_scorer, sort_order)
select c.organization_id, c.id, btrim(m.name), 'MEMBER', true, 1 + m.ord::integer
from public.research_acceptance_councils c
cross join lateral regexp_split_to_table(coalesce(c.members, ''), E'[,;\n]+') with ordinality as m(name, ord)
where btrim(m.name) <> '';
insert into public.research_acceptance_council_members (organization_id, council_id, full_name, role, is_scorer, sort_order)
select c.organization_id, c.id, btrim(c.secretary_name), 'SECRETARY', false, 100 from public.research_acceptance_councils c where btrim(coalesce(c.secretary_name, '')) <> '';
alter table public.research_acceptance_councils drop column if exists chair_name, drop column if exists secretary_name, drop column if exists members;

-- 3. Phiếu chấm điểm: mỗi thành viên chấm một phiếu cho mỗi hồ sơ.
create table if not exists public.research_acceptance_scores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  item_id uuid not null references public.research_acceptance_items(id) on delete cascade,
  member_id uuid not null references public.research_acceptance_council_members(id) on delete restrict,
  scores jsonb not null default '{}'::jsonb check (jsonb_typeof(scores) = 'object'),
  total numeric(6,2) not null check (total >= 0),
  comment text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_id, member_id)
);
create index if not exists research_acceptance_scores_member_idx on public.research_acceptance_scores(member_id);

-- 4. Biên bản họp và quyết định công nhận của từng hồ sơ.
alter table public.research_acceptance_items
  add column if not exists implement_period text,
  add column if not exists funding_source text,
  add column if not exists meeting_date date,
  add column if not exists meeting_time time,
  add column if not exists meeting_location text,
  add column if not exists presenter text,
  add column if not exists present_count integer check (present_count is null or present_count between 0 and 50),
  add column if not exists absent_count integer check (absent_count is null or absent_count between 0 and 50),
  add column if not exists council_comments text,
  add column if not exists council_conclusion text,
  add column if not exists minutes_saved_at timestamptz,
  add column if not exists decision_no text,
  add column if not exists decision_date date;

alter table public.research_acceptance_council_members enable row level security;
alter table public.research_acceptance_scores enable row level security;

drop policy if exists research_acceptance_select on public.research_acceptance_council_members;
create policy research_acceptance_select on public.research_acceptance_council_members for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()) and (public.has_permission('projects.view') or public.has_permission('projects.manage')));
drop policy if exists research_acceptance_select on public.research_acceptance_scores;
create policy research_acceptance_select on public.research_acceptance_scores for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()) and (public.has_permission('projects.view') or public.has_permission('projects.manage')));

revoke insert, update, delete on public.research_acceptance_council_members, public.research_acceptance_scores from anon, authenticated;
grant select on public.research_acceptance_council_members, public.research_acceptance_scores to authenticated;
grant all on public.research_acceptance_council_members, public.research_acceptance_scores to service_role;
