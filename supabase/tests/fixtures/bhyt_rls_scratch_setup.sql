do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if; end $$;
create schema auth; create schema private;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub',true),'')::uuid $$;
grant usage on schema auth, private, public to anon, authenticated, service_role;
alter default privileges in schema public grant select on tables to authenticated;
create table organizations(id uuid primary key);
create table profiles(user_id uuid primary key, organization_id uuid, is_active boolean default true);
create table roles(id int primary key); create table permissions(id int primary key, code text, is_active boolean default true);
create table role_permissions(role_id int, permission_id int); create table user_roles(user_id uuid, role_id int);
create table user_permissions(user_id uuid, permission_id int, is_allowed boolean);
create function private.current_organization_id() returns uuid language sql stable security definer set search_path='' as $$ select p.organization_id from public.profiles p where p.user_id=auth.uid() and p.is_active limit 1 $$;
create function public.has_permission(p_permission_code text) returns boolean language sql stable security definer set search_path to 'public' as $$
 select case when exists(select 1 from user_permissions up join permissions p on p.id=up.permission_id where up.user_id=auth.uid() and p.code=p_permission_code and up.is_allowed=false) then false
 when exists(select 1 from user_permissions up join permissions p on p.id=up.permission_id where up.user_id=auth.uid() and p.code=p_permission_code and up.is_allowed=true) then true
 when exists(select 1 from user_roles ur join role_permissions rp on rp.role_id=ur.role_id join permissions p on p.id=rp.permission_id where ur.user_id=auth.uid() and p.code=p_permission_code) then true else false end $$;
grant execute on function private.current_organization_id(), public.has_permission(text) to authenticated;
do $$ declare t text; begin foreach t in array array['bhyt_review_findings','bhyt_import_batches','bhyt_department_codes','bhyt_review_rules','bhyt_reference_items','bhyt_review_exclusions','bhyt_review_topics','bhyt_review_rule_settings','bhyt_vtyt_catalog','bhyt_review_limits','bhyt_kcb_staff_registrations'] loop
 execute format('create table public.%I(id serial primary key, organization_id uuid, v text)',t);
 execute format('alter table public.%I enable row level security',t);
 execute format('grant all on public.%I to anon, authenticated, service_role',t);
 execute format('create policy qlcl_authenticated_select on public.%I for select to authenticated using (organization_id=(select organization_id from profiles where user_id=auth.uid()))',t);
 execute format('insert into public.%I(organization_id,v) values (%L,%L),(%L,%L)',t,'aaaaaaaa-0000-0000-0000-000000000001','orgA','aaaaaaaa-0000-0000-0000-000000000002','orgB'); end loop; end $$;
insert into organizations values ('aaaaaaaa-0000-0000-0000-000000000001'),('aaaaaaaa-0000-0000-0000-000000000002');
insert into permissions values (1,'bhyt_review.view'),(2,'bhyt_review.manage'),(3,'bhyt_review.respond');
insert into roles values (1),(2); insert into role_permissions values (1,1),(2,3);
-- users: u1 orgA viewer(role1); u2 orgA no-view (role2 respond only); u3 orgB viewer; u4 orgA viewer but override deny; u5 orgA no role + override allow
insert into profiles values ('00000000-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000005','aaaaaaaa-0000-0000-0000-000000000001');
insert into user_roles values ('00000000-0000-0000-0000-000000000001',1),('00000000-0000-0000-0000-000000000002',2),('00000000-0000-0000-0000-000000000003',1),('00000000-0000-0000-0000-000000000004',1);
insert into user_permissions values ('00000000-0000-0000-0000-000000000004',1,false),('00000000-0000-0000-0000-000000000005',1,true);
grant select on profiles, user_roles, role_permissions, permissions, user_permissions to authenticated;
