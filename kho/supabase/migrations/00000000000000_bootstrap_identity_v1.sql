-- Kho xét nghiệm (ứng dụng riêng): nền danh tính/phân quyền tối thiểu, cùng tên bảng với QARICA
-- để mã Kho chuyển sang dùng lại nguyên vẹn. Không chứa dữ liệu của module nào khác.
create extension if not exists pgcrypto;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  code text, name text not null, short_name text, address text, website text,
  logo_path text, primary_color text, secondary_color text,
  record_code_prefix text default 'KHO', timezone text not null default 'Asia/Ho_Chi_Minh',
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id),
  full_name text, email text, phone text, job_title text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(), code text not null unique, name text not null,
  description text, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(), code text not null unique, name text not null,
  description text, module text, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(), unique (role_id, permission_id)
);
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid, created_at timestamptz not null default now(), unique (user_id, role_id)
);
create table if not exists public.user_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  is_allowed boolean not null, created_at timestamptz not null default now(), unique (user_id, permission_id)
);
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(), actor_user_id uuid, table_name text, row_id uuid, record_id uuid,
  action_type text not null, old_value jsonb, new_value jsonb, reason text, request_meta jsonb,
  created_at timestamptz not null default now()
);
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_permissions enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select_own_org on public.profiles for select to authenticated
  using (user_id = auth.uid() or organization_id = (select p.organization_id from public.profiles p where p.user_id = auth.uid()));
create policy organizations_select_own on public.organizations for select to authenticated
  using (id = (select p.organization_id from public.profiles p where p.user_id = auth.uid()));
create policy roles_select_all on public.roles for select to authenticated using (true);
create policy permissions_select_all on public.permissions for select to authenticated using (true);
create policy role_permissions_select_all on public.role_permissions for select to authenticated using (true);
create policy user_roles_select_own on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy user_permissions_select_own on public.user_permissions for select to authenticated using (user_id = auth.uid());

create or replace function public.has_permission(p_permission_code text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  with role_grants as (
    select p.code from public.user_roles ur
    join public.role_permissions rp on rp.role_id=ur.role_id
    join public.permissions p on p.id=rp.permission_id and p.is_active
    where ur.user_id=auth.uid()
  ), overrides as (
    select p.code, up.is_allowed from public.user_permissions up
    join public.permissions p on p.id=up.permission_id and p.is_active
    where up.user_id=auth.uid()
  )
  select case
    when exists(select 1 from overrides where code=p_permission_code and is_allowed=false) then false
    when exists(select 1 from overrides where code=p_permission_code and is_allowed=true) then true
    when exists(select 1 from role_grants where code=p_permission_code) then true
    else false end
$$;

-- Vai trò & quyền của Kho (cấu hình chung, không gắn tài khoản cụ thể)
insert into public.roles (code, name, description) values
  ('ADMIN','Quản trị Kho','Toàn quyền Kho và quản lý người dùng'),
  ('LAB_SUPPLIES_KEEPER','Thủ kho hóa chất & VTYT XN','Toàn quyền menu Kho')
on conflict (code) do nothing;
insert into public.permissions (code, name, description, module) values
  ('lab_supplies.view','Xem Kho','Xem kho hóa chất & VTYT xét nghiệm','lab_supplies'),
  ('lab_supplies.manage','Quản lý Kho','Nhập/xuất/kiểm kê/chốt kỳ','lab_supplies')
on conflict (code) do nothing;
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r join public.permissions p on p.code in ('lab_supplies.view','lab_supplies.manage')
on conflict do nothing;
