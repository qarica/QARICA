-- Bảng/hàm NGOÀI BHYT mà migration BHYT phụ thuộc (dựng tối thiểu cho môi trường kiểm thử CỤC BỘ). KHÔNG chạy trên Supabase thật.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists auth; create schema if not exists private;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub',true),'')::uuid $$;
grant usage on schema auth, private, public to anon, authenticated, service_role;
create table public.organizations(id uuid primary key);
create table public.profiles(user_id uuid primary key, organization_id uuid, is_active boolean default true);
create table public.roles(id serial primary key, code text unique);
create table public.permissions(id serial primary key, code text unique not null, name text, description text, module text, is_active boolean default true);
create table public.role_permissions(role_id int, permission_id int, primary key(role_id, permission_id));
create table public.user_roles(user_id uuid, role_id int);
create table public.user_permissions(user_id uuid, permission_id int, is_allowed boolean);
create function private.current_organization_id() returns uuid language sql stable security definer set search_path='' as $$ select p.organization_id from public.profiles p where p.user_id=auth.uid() and p.is_active limit 1 $$;
create function public.has_permission(p_permission_code text) returns boolean language sql stable security definer set search_path to 'public' as $$
 select case when exists(select 1 from user_permissions up join permissions p on p.id=up.permission_id where up.user_id=auth.uid() and p.code=p_permission_code and up.is_allowed=false) then false
 when exists(select 1 from user_permissions up join permissions p on p.id=up.permission_id where up.user_id=auth.uid() and p.code=p_permission_code and up.is_allowed=true) then true
 when exists(select 1 from user_roles ur join role_permissions rp on rp.role_id=ur.role_id join permissions p on p.id=rp.permission_id where ur.user_id=auth.uid() and p.code=p_permission_code) then true else false end $$;
grant execute on function private.current_organization_id(), public.has_permission(text) to authenticated;
create table public.departments(id uuid primary key default gen_random_uuid(), organization_id uuid, name text, is_active boolean default true);
create table public.audit_logs(id uuid primary key default gen_random_uuid(), organization_id uuid);
create table public.technique_catalog_items(id uuid primary key default gen_random_uuid(), organization_id uuid);
create table public.technique_source_records(id uuid primary key default gen_random_uuid(), organization_id uuid);
create table public.technique_department_approvals(id uuid primary key default gen_random_uuid(), organization_id uuid);
create table public.practitioner_credentials(id uuid primary key default gen_random_uuid(), organization_id uuid);
