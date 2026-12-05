-- Danh mục kỹ thuật (DMKT) của bệnh viện: nguồn sự thật duy nhất cho "kỹ thuật nào, khoa nào được phép thực hiện,
-- bác sĩ nào được phân quyền". Generic theo tổ chức: mã/tên/nhóm/mã Phụ lục 2 TT23 là DỮ LIỆU cấu hình (nhập/import),
-- không hard-code theo bệnh viện hay năm. Ghi qua API service-role (technique_catalog.manage); RLS chỉ cho đọc trong tổ chức.

create table if not exists public.technique_catalog_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  code text not null check (char_length(btrim(code)) between 1 and 60),
  name text not null check (char_length(btrim(name)) between 1 and 500),
  group_name text,
  technique_class text,
  -- Chuẩn hóa theo Thông tư 23/2023/TT-BYT (Phụ lục 2): mã tương ứng + trạng thái chuyển đổi.
  tt23_code text,
  tt23_status text not null default 'NOT_CONVERTED' check (tt23_status in ('NOT_CONVERTED','CONVERTED','NOT_APPLICABLE')),
  tt23_note text,
  is_active boolean not null default true,
  note text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists technique_catalog_items_org_code_uidx on public.technique_catalog_items(organization_id, lower(code));
create index if not exists technique_catalog_items_org_group_idx on public.technique_catalog_items(organization_id, group_name);

-- Phê duyệt theo khoa/phòng: mỗi cặp (kỹ thuật, khoa) có đúng một dòng; đề xuất bổ sung = PROPOSED, được duyệt = APPROVED.
create table if not exists public.technique_department_approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  technique_id uuid not null references public.technique_catalog_items(id) on delete cascade,
  department_id uuid not null references public.departments(id),
  status text not null default 'PROPOSED' check (status in ('PROPOSED','APPROVED','SUSPENDED','REVOKED')),
  approval_ref text,
  effective_date date,
  proposed_by uuid references auth.users(id),
  proposed_at timestamptz not null default now(),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  note text,
  updated_at timestamptz not null default now(),
  unique (technique_id, department_id)
);
create index if not exists technique_department_approvals_org_status_idx on public.technique_department_approvals(organization_id, status);
create index if not exists technique_department_approvals_dept_idx on public.technique_department_approvals(department_id);

-- Phân quyền thực hiện kỹ thuật theo bác sĩ (hồ sơ năng lực): chỉ cấp được khi kỹ thuật đã APPROVED cho khoa của bác sĩ (kiểm ở API).
create table if not exists public.technique_practitioner_privileges (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  technique_id uuid not null references public.technique_catalog_items(id) on delete cascade,
  credential_id uuid not null references public.practitioner_credentials(id) on delete cascade,
  status text not null default 'GRANTED' check (status in ('GRANTED','REVOKED')),
  decision_ref text,
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  revoked_by uuid references auth.users(id),
  revoked_at timestamptz,
  note text,
  unique (technique_id, credential_id)
);
create index if not exists technique_practitioner_privileges_cred_idx on public.technique_practitioner_privileges(credential_id, status);

alter table public.technique_catalog_items enable row level security;
alter table public.technique_department_approvals enable row level security;
alter table public.technique_practitioner_privileges enable row level security;
drop policy if exists qlcl_authenticated_select on public.technique_catalog_items;
create policy qlcl_authenticated_select on public.technique_catalog_items for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
drop policy if exists qlcl_authenticated_select on public.technique_department_approvals;
create policy qlcl_authenticated_select on public.technique_department_approvals for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
drop policy if exists qlcl_authenticated_select on public.technique_practitioner_privileges;
create policy qlcl_authenticated_select on public.technique_practitioner_privileges for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

insert into public.permissions(code,name,description,module,is_active) values
('technique_catalog.view','Xem danh mục kỹ thuật','Xem danh mục kỹ thuật, phê duyệt theo khoa/phòng, tiến độ chuẩn hóa TT23 và phân quyền kỹ thuật trong phạm vi tổ chức.','technique_catalog',true),
('technique_catalog.manage','Quản lý danh mục kỹ thuật','Khai báo/import danh mục kỹ thuật, đề xuất và phê duyệt theo khoa/phòng, chuẩn hóa TT23, phân quyền kỹ thuật cho bác sĩ.','technique_catalog',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,module=excluded.module,is_active=true;

-- Cùng nhóm vai trò đang có quyền tương ứng của hồ sơ năng lực hành nghề (cùng mảng quản trị chuyên môn).
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.view'
join public.permissions p_new on p_new.code='technique_catalog.view'
on conflict(role_id,permission_id) do nothing;
insert into public.role_permissions(role_id,permission_id)
select distinct rp.role_id,p_new.id from public.role_permissions rp
join public.permissions p_old on p_old.id=rp.permission_id and p_old.code='practitioner_credentials.manage'
join public.permissions p_new on p_new.code='technique_catalog.manage'
on conflict(role_id,permission_id) do nothing;
