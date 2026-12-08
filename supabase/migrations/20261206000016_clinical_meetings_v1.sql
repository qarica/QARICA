-- Sinh hoạt chuyên môn: bình bệnh án, bình đơn thuốc, kiểm thảo tử vong, hội chẩn liên khoa.
-- Generic theo tổ chức/năm (loại buổi là cấu trúc nghiệp vụ chung, nội dung là dữ liệu). KHÔNG lưu định danh người bệnh:
-- chỉ ghi mã ca/mã HSBA nội bộ trong case_ref, không họ tên/CCCD. Ghi qua API service-role (clinical_meeting.manage); RLS chỉ cho đọc trong tổ chức.

create table if not exists public.clinical_meetings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  meeting_type text not null check (meeting_type in ('BINH_BENH_AN','BINH_DON_THUOC','KIEM_THAO_TU_VONG','HOI_CHAN_LIEN_KHOA','KHAC')),
  title text not null check (char_length(btrim(title)) between 1 and 300),
  meeting_date date not null,
  location text,
  department_id uuid references public.departments(id),
  chair_name text,
  secretary_name text,
  attendee_count integer check (attendee_count is null or attendee_count >= 0),
  case_ref text,
  agenda text,
  conclusion text,
  status text not null default 'PLANNED' check (status in ('PLANNED','HELD','CLOSED','CANCELLED')),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clinical_meetings_org_date_idx on public.clinical_meetings(organization_id, meeting_date desc);
create index if not exists clinical_meetings_org_status_idx on public.clinical_meetings(organization_id, status);

-- Việc rút kinh nghiệm/kiến nghị sau buổi sinh hoạt, có người phụ trách và hạn.
create table if not exists public.clinical_meeting_actions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  meeting_id uuid not null references public.clinical_meetings(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  owner_department_id uuid references public.departments(id),
  owner_name text,
  due_date date,
  status text not null default 'OPEN' check (status in ('OPEN','DONE')),
  done_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clinical_meeting_actions_meeting_idx on public.clinical_meeting_actions(meeting_id);
create index if not exists clinical_meeting_actions_org_status_idx on public.clinical_meeting_actions(organization_id, status, due_date);

alter table public.clinical_meetings enable row level security;
alter table public.clinical_meeting_actions enable row level security;
drop policy if exists qlcl_authenticated_select on public.clinical_meetings;
create policy qlcl_authenticated_select on public.clinical_meetings for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
drop policy if exists qlcl_authenticated_select on public.clinical_meeting_actions;
create policy qlcl_authenticated_select on public.clinical_meeting_actions for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

insert into public.permissions(code,name,description,module,is_active) values
('clinical_meeting.view','Xem sinh hoạt chuyên môn','Xem lịch, biên bản và việc rút kinh nghiệm của các buổi bình bệnh án, bình đơn thuốc, kiểm thảo tử vong, hội chẩn liên khoa trong phạm vi tổ chức.','clinical_meeting',true),
('clinical_meeting.manage','Quản lý sinh hoạt chuyên môn','Lập lịch, ghi biên bản/kết luận, đóng buổi và theo dõi việc rút kinh nghiệm của sinh hoạt chuyên môn.','clinical_meeting',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,module=excluded.module,is_active=true;

-- Cùng nhóm vai trò đang có quyền tương ứng của hồ sơ năng lực hành nghề (cùng mảng quản trị chuyên môn).
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.view'
join public.permissions p_new on p_new.code='clinical_meeting.view'
on conflict(role_id,permission_id) do nothing;
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.manage'
join public.permissions p_new on p_new.code='clinical_meeting.manage'
on conflict(role_id,permission_id) do nothing;
