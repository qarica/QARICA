-- Hai sổ theo dõi của Phòng QLCL: kiến nghị tham mưu cho lãnh đạo và nghiên cứu khoa học. Không lưu định danh người bệnh.
create table if not exists public.advisory_recommendations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  recommendation_date date not null,
  title text not null check (char_length(btrim(title)) between 1 and 300),
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  topic text not null default 'KHAC' check (topic in ('CHUYEN_MON','QUY_TRINH','NHAN_SU','TRANG_THIET_BI','AN_TOAN_NGUOI_BENH','BHYT_TAI_CHINH','KHAC')),
  priority text not null default 'MEDIUM' check (priority in ('LOW','MEDIUM','HIGH')),
  addressed_to text not null check (char_length(btrim(addressed_to)) between 1 and 200),
  response_due_date date,
  status text not null default 'DRAFT' check (status in ('DRAFT','SENT','ACCEPTED','PARTIALLY_ACCEPTED','DECLINED','IMPLEMENTED','WITHDRAWN')),
  response_note text,
  responded_at timestamptz,
  implemented_at timestamptz,
  implementation_note text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists advisory_org_date_idx on public.advisory_recommendations(organization_id, recommendation_date desc);
create index if not exists advisory_org_status_idx on public.advisory_recommendations(organization_id, status, response_due_date);

create table if not exists public.research_projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  title text not null check (char_length(btrim(title)) between 1 and 400),
  level text not null default 'CO_SO' check (level in ('CO_SO','THANH_PHO','BO','QUOC_GIA','KHAC')),
  lead_name text not null check (char_length(btrim(lead_name)) between 1 and 200),
  department_id uuid references public.departments(id),
  members text,
  involves_human_subjects boolean not null default true,
  start_date date,
  end_date date,
  status text not null default 'PROPOSED' check (status in ('PROPOSED','ETHICS_REVIEW','APPROVED','ONGOING','COMPLETED','PUBLISHED','CANCELLED')),
  ethics_decision_no text,
  ethics_approved_at date,
  funding_source text,
  result_summary text,
  publication_ref text,
  notes text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists research_org_status_idx on public.research_projects(organization_id, status);

alter table public.advisory_recommendations enable row level security;
drop policy if exists qlcl_authenticated_select on public.advisory_recommendations;
create policy qlcl_authenticated_select on public.advisory_recommendations for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
alter table public.research_projects enable row level security;
drop policy if exists qlcl_authenticated_select on public.research_projects;
create policy qlcl_authenticated_select on public.research_projects for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

insert into public.permissions(code,name,description,module,is_active) values
('advisory.view','Xem sổ kiến nghị tham mưu','Xem các kiến nghị tham mưu cho lãnh đạo và tình trạng phản hồi trong phạm vi tổ chức.','advisory',true),
('advisory.manage','Quản lý sổ kiến nghị tham mưu','Soạn, trình, ghi nhận phản hồi của lãnh đạo và theo dõi việc thực hiện kiến nghị.','advisory',true),
('research.view','Xem sổ nghiên cứu khoa học','Xem đề tài, sáng kiến và tiến độ nghiên cứu khoa học trong phạm vi tổ chức.','research',true),
('research.manage','Quản lý sổ nghiên cứu khoa học','Đăng ký đề tài, ghi nhận hội đồng đạo đức, tiến độ, nghiệm thu và công bố.','research',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,module=excluded.module,is_active=true;
-- Cùng nhóm vai trò đang có quyền tương ứng của hồ sơ năng lực hành nghề (cùng mảng quản trị chuyên môn).
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.view'
join public.permissions p_new on p_new.code in ('advisory.view','research.view')
on conflict(role_id,permission_id) do nothing;
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.manage'
join public.permissions p_new on p_new.code in ('advisory.manage','research.manage')
on conflict(role_id,permission_id) do nothing;
