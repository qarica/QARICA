-- Dữ liệu GIẢ LẬP cho E2E cục bộ menu Nghiệm thu NCKH/SKCT (không phải dữ liệu thật).
insert into public.organizations(id,name,short_name,code) values ('00000000-0000-0000-0000-0000000000a1','Tổ chức thử nghiệm','TCTN','E2E'),('00000000-0000-0000-0000-0000000000a2','Tổ chức khác','TCK','E2E2');
insert into public.departments(id,organization_id,name,code,is_active) values ('00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000a1','Khoa Nội thử nghiệm','NOI',true),('00000000-0000-0000-0000-0000000000d2','00000000-0000-0000-0000-0000000000a1','Khoa Ngoại thử nghiệm','NGOAI',true),('00000000-0000-0000-0000-0000000000d3','00000000-0000-0000-0000-0000000000a2','Khoa của tổ chức khác','KHAC',true);
insert into public.permissions(code,name,module) values ('projects.view','Xem cải tiến','projects'),('projects.manage','Quản lý đề án cải tiến','projects'),('projects.propose','Đề xuất cải tiến','projects') on conflict (code) do nothing;
insert into public.roles(code,name) values ('E2E_MANAGER','QLCL'),('E2E_VIEWER','Ban giám đốc chỉ xem'),('E2E_MANAGE_ONLY','Chỉ quyền quản lý') on conflict (code) do nothing;
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r, public.permissions p where r.code='E2E_MANAGER';
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r, public.permissions p where r.code='E2E_VIEWER' and p.code='projects.view';
insert into public.role_permissions(role_id,permission_id) select r.id,p.id from public.roles r, public.permissions p where r.code='E2E_MANAGE_ONLY' and p.code='projects.manage';
insert into auth.users(id,email) values ('00000000-0000-0000-0000-0000000000b1','manager@e2e.local'),('00000000-0000-0000-0000-0000000000b2','viewer@e2e.local'),('00000000-0000-0000-0000-0000000000b3','nobody@e2e.local'),('00000000-0000-0000-0000-0000000000b4','manageonly@e2e.local'),('00000000-0000-0000-0000-0000000000b5','other@e2e.local');
insert into public.profiles(user_id,organization_id,email,full_name,primary_department_id,is_active) values
 ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000a1','manager@e2e.local','QLCL thử',null,true),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000a1','viewer@e2e.local','Người xem',null,true),
 ('00000000-0000-0000-0000-0000000000b3','00000000-0000-0000-0000-0000000000a1','nobody@e2e.local','Không quyền',null,true),
 ('00000000-0000-0000-0000-0000000000b4','00000000-0000-0000-0000-0000000000a1','manageonly@e2e.local','Chỉ quản lý',null,true),
 ('00000000-0000-0000-0000-0000000000b5','00000000-0000-0000-0000-0000000000a2','other@e2e.local','Tổ chức khác',null,true);
insert into public.user_roles(user_id,role_id) select '00000000-0000-0000-0000-0000000000b1',id from public.roles where code='E2E_MANAGER';
insert into public.user_roles(user_id,role_id) select '00000000-0000-0000-0000-0000000000b2',id from public.roles where code='E2E_VIEWER';
insert into public.user_roles(user_id,role_id) select '00000000-0000-0000-0000-0000000000b4',id from public.roles where code='E2E_MANAGE_ONLY';
insert into public.user_roles(user_id,role_id) select '00000000-0000-0000-0000-0000000000b5',id from public.roles where code='E2E_MANAGER';
