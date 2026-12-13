-- Kiểm thử bảo mật hai tổ chức (DỮ LIỆU GIẢ) trên PostgreSQL cục bộ đã áp các migration BHYT + stub auth/profiles.
-- Chạy: psql -v ON_ERROR_STOP=1 -d <db> -f scripts/bhyt-db/two-org-security.sql  (in ra PASS/FAIL từng kiểm tra)
\set ON_ERROR_STOP 0
drop table if exists public.zz_res; create table public.zz_res(name text, ok boolean); grant all on public.zz_res to public;
create or replace function public.zz_chk(n text, ok boolean) returns void language sql security definer as $$ insert into public.zz_res values (n, ok) $$; grant execute on function public.zz_chk(text, boolean) to public;
truncate public.bhyt_department_codes, public.bhyt_review_rules, public.bhyt_review_limits restart identity cascade;
delete from public.profiles; delete from auth.users; delete from public.departments; delete from public.organizations;
insert into public.organizations(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','ORG A'),('bbbbbbbb-0000-0000-0000-000000000002','ORG B');
insert into public.departments(id,organization_id,name) values ('aaaaaaaa-1000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Khoa A1'),('bbbbbbbb-1000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002','Khoa B1');
insert into auth.users(id,email) values ('aaaaaaaa-2000-0000-0000-000000000001','a@test.invalid'),('bbbbbbbb-2000-0000-0000-000000000002','b@test.invalid');
insert into public.profiles(user_id,organization_id) values ('aaaaaaaa-2000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001'),('bbbbbbbb-2000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002');
grant select on all tables in schema public to authenticated; grant select on all tables in schema auth to authenticated;
-- 1) RPC nguyên tử chạy bằng service_role
set role service_role;
select public.zz_chk('rpc A ghi 2 mã', public.bhyt_replace_department_codes('aaaaaaaa-0000-0000-0000-000000000001', '[{"his_code":"K1","department_id":"aaaaaaaa-1000-0000-0000-000000000001"},{"his_code":"K2","department_id":"aaaaaaaa-1000-0000-0000-000000000001"}]'::jsonb) = 2);
select public.zz_chk('rpc B ghi 1 mã', public.bhyt_replace_department_codes('bbbbbbbb-0000-0000-0000-000000000002', '[{"his_code":"K1","department_id":"bbbbbbbb-1000-0000-0000-000000000002"}]'::jsonb) = 1);
-- thay thế A lỗi giữa chừng (his_code rỗng vi phạm check) → cấu hình cũ của A giữ nguyên, B không bị ảnh hưởng
do $$ begin perform public.bhyt_replace_department_codes('aaaaaaaa-0000-0000-0000-000000000001','[{"his_code":"K9","department_id":"aaaaaaaa-1000-0000-0000-000000000001"},{"his_code":"","department_id":"aaaaaaaa-1000-0000-0000-000000000001"}]'::jsonb); exception when others then null; end $$;
select public.zz_chk('rollback: A vẫn 2 mã cũ', (select count(*) from public.bhyt_department_codes where organization_id='aaaaaaaa-0000-0000-0000-000000000001' and his_code in ('K1','K2'))=2 and (select count(*) from public.bhyt_department_codes where his_code='K9')=0);
select public.zz_chk('B không bị ảnh hưởng khi thay A', (select count(*) from public.bhyt_department_codes where organization_id='bbbbbbbb-0000-0000-0000-000000000002')=1);
select public.zz_chk('thay A bằng rỗng không chạm B', public.bhyt_replace_department_codes('aaaaaaaa-0000-0000-0000-000000000001','[]'::jsonb)=0 and (select count(*) from public.bhyt_department_codes where organization_id='bbbbbbbb-0000-0000-0000-000000000002')=1);
select public.bhyt_replace_department_codes('aaaaaaaa-0000-0000-0000-000000000001', '[{"his_code":"K1","department_id":"aaaaaaaa-1000-0000-0000-000000000001"}]'::jsonb);
reset role;
-- 2) người dùng tổ chức A (authenticated): chỉ đọc dữ liệu A; không ghi/xóa; không gọi RPC
set role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-2000-0000-0000-000000000001',false);
select public.zz_chk('A thấy đúng dữ liệu A', (select count(*) from public.bhyt_department_codes)=1 and (select count(*) from public.bhyt_department_codes where organization_id='bbbbbbbb-0000-0000-0000-000000000002')=0);
do $$ declare ok boolean := false; begin begin insert into public.bhyt_department_codes(organization_id,his_code,department_id) values ('bbbbbbbb-0000-0000-0000-000000000002','X','bbbbbbbb-1000-0000-0000-000000000002'); exception when others then ok := true; end; perform public.zz_chk('A không chèn vào B', ok); end $$;
do $$ declare n int; begin begin delete from public.bhyt_department_codes; get diagnostics n = row_count; exception when others then n := 0; end; perform public.zz_chk('A không xóa được (authenticated không có policy ghi)', n = 0); end $$;
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_department_codes('bbbbbbbb-0000-0000-0000-000000000002','[]'::jsonb); exception when others then ok := true; end; perform public.zz_chk('authenticated không gọi được RPC', ok); end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-2000-0000-0000-000000000002',false);
select public.zz_chk('B chỉ thấy dữ liệu B', (select count(*) from public.bhyt_department_codes where organization_id='aaaaaaaa-0000-0000-0000-000000000001')=0 and (select count(*) from public.bhyt_department_codes)=1);
-- 3) mọi bảng bhyt_* có RLS bật
reset role;
select public.zz_chk('mọi bảng bhyt_* bật RLS', (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname like 'bhyt\_%' and not c.relrowsecurity)=0);
select name, case when ok then 'PASS' else 'FAIL' end from public.zz_res;
drop table public.zz_res; drop function public.zz_chk(text, boolean);
