-- Kiểm thử bảo mật hai tổ chức (DỮ LIỆU GIẢ) trên PostgreSQL cục bộ đã áp các migration BHYT + stub auth/profiles.
-- Chạy: psql -v ON_ERROR_STOP=1 -d <db> -f scripts/bhyt-db/two-org-security.sql  (in ra PASS/FAIL từng kiểm tra)
\set ON_ERROR_STOP 1
begin;
drop table if exists public.zz_res; create table public.zz_res(name text, ok boolean); grant all on public.zz_res to public;
create or replace function public.zz_chk(n text, ok boolean) returns void language sql security definer as $$ insert into public.zz_res values (n, ok) $$; grant execute on function public.zz_chk(text, boolean) to public;
truncate public.bhyt_department_codes, public.bhyt_review_rules, public.bhyt_review_limits restart identity cascade;
delete from public.profiles; delete from auth.users; delete from public.departments; delete from public.organizations;
insert into public.organizations(id,name) values ('aaaaaaaa-0000-0000-0000-000000000001','ORG A'),('bbbbbbbb-0000-0000-0000-000000000002','ORG B');
insert into public.departments(id,organization_id,name) values ('aaaaaaaa-1000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Khoa A1'),('bbbbbbbb-1000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002','Khoa B1');
insert into auth.users(id,email) values ('aaaaaaaa-2000-0000-0000-000000000001','a@test.invalid'),('bbbbbbbb-2000-0000-0000-000000000002','b@test.invalid');
insert into public.profiles(user_id,organization_id) values ('aaaaaaaa-2000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001'),('bbbbbbbb-2000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002');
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
do $$
declare
  org_a uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  org_b uuid := 'bbbbbbbb-0000-0000-0000-000000000002';
  actor_a uuid := 'aaaaaaaa-2000-0000-0000-000000000001';
  actor_b uuid := 'bbbbbbbb-2000-0000-0000-000000000002';
  items jsonb := '[{"scope":"CASE_DAY","match_type":"CODE","match_value":"X","max_quantity":3}]';
begin
  perform public.bhyt_replace_limits(org_a, actor_a, items);
  perform public.bhyt_replace_limits(org_b, actor_b, items);
  begin
    perform public.bhyt_replace_limits(org_a, actor_a, items || items);
    raise exception 'expected duplicate rejection';
  exception when unique_violation then null;
  end;
  perform public.zz_chk('rollback giới hạn A', (select count(*)=1 from public.bhyt_review_limits where organization_id=org_a and max_quantity=3));
  perform public.bhyt_replace_limits(org_a, actor_a, '[]');
  perform public.zz_chk('xóa giới hạn A giữ nguyên B', (select count(*)=1 and bool_and(organization_id=org_b) from public.bhyt_review_limits));
end $$;
select public.zz_chk('RPC giới hạn chỉ dành cho service', not has_function_privilege('authenticated','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute') and not has_function_privilege('anon','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute'));
do $$
declare
  a uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  b uuid := 'bbbbbbbb-0000-0000-0000-000000000002';
  ua uuid := 'aaaaaaaa-2000-0000-0000-000000000001';
  ub uuid := 'bbbbbbbb-2000-0000-0000-000000000002';
  src text := 'WORKBOOK:test.xlsx';
  rules jsonb := '[{"item_code":"X","icd_prefix":"Z01","rule_type":"ALLOW"}]';
  pairs jsonb := '[{"code_a":"A","code_b":"B"}]';
begin
  perform public.bhyt_replace_rules(a,ua,src,rules,pairs);
  perform public.bhyt_replace_rules(b,ub,src,rules,pairs);
  perform public.bhyt_replace_rules(a,ua,null,'[{"item_code":"M","icd_prefix":"Z01"}]','[]');
  perform public.bhyt_replace_rules(a,ua,'WORKBOOK:other.xlsx','[{"item_code":"Y","icd_prefix":"Z02","rule_type":"DENY"}]','[]');
  perform public.bhyt_replace_rules(a,ua,src,'[]','[{"code_a":"C","code_b":"D"}]');
  perform public.zz_chk('chỉ nạp cặp giữ ICD', (select count(*)=3 from public.bhyt_review_rules where organization_id=a));
  perform public.bhyt_replace_rules(a,ua,src,rules,'[]');
  perform public.zz_chk('chỉ nạp ICD giữ cặp', (select count(*)=1 and bool_and(code_a='C') from public.bhyt_review_exclusions where organization_id=a));
  begin
    perform public.bhyt_replace_rules(a,ua,src,'[{"item_code":"W","icd_prefix":"Z02","rule_type":"DENY"}]',pairs || pairs);
    raise exception 'expected duplicate rejection';
  exception when unique_violation then null;
  end;
  perform public.zz_chk('rollback cả hai nhóm khi cặp lỗi',
    exists(select from public.bhyt_review_rules where organization_id=a and item_code='X' and source_ref=src)
    and exists(select from public.bhyt_review_exclusions where organization_id=a and code_a='C'));
  begin
    perform public.bhyt_replace_rules(a,ua,null,rules,'[]');
    raise exception 'expected manual conflict';
  exception when unique_violation then null;
  end;
  perform public.zz_chk('trùng nguồn giữ cấu hình tay', exists(select from public.bhyt_review_rules where organization_id=a and item_code='M'));
  perform public.bhyt_replace_rules(a,ua,null,'[]','[]');
  perform public.zz_chk('xóa tay giữ hai file', (select count(*)=2 and bool_and(source_ref is not null) from public.bhyt_review_rules where organization_id=a));
  perform public.zz_chk('tổ chức B không thay đổi',
    exists(select from public.bhyt_review_rules where organization_id=b and item_code='X' and created_by=ub)
    and exists(select from public.bhyt_review_exclusions where organization_id=b and code_a='A'));
end $$;
select public.zz_chk('RPC quy tắc chỉ dành cho service', not has_function_privilege('authenticated','public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb)','execute') and not has_function_privilege('anon','public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb)','execute'));
reset role;
-- 2) Kiểm tra quyền thực sau migration trước khi mô phỏng cấp nhầm SELECT.
select public.zz_chk('không có quyền trực tiếp', not exists (
  select from pg_tables cross join (values ('anon'), ('authenticated')) as roles(role_name)
  where schemaname='public' and left(tablename,5)='bhyt_'
  and has_table_privilege(role_name::name, 'public.' || tablename, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
));
grant select on public.bhyt_department_codes to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-2000-0000-0000-000000000001',false);
select public.zz_chk('A không đọc trực tiếp kể cả khi cấp lại SELECT', not exists (select from public.bhyt_department_codes));
do $$ declare ok boolean := false; begin begin insert into public.bhyt_department_codes(organization_id,his_code,department_id) values ('bbbbbbbb-0000-0000-0000-000000000002','X','bbbbbbbb-1000-0000-0000-000000000002'); exception when others then ok := true; end; perform public.zz_chk('A không chèn vào B', ok); end $$;
do $$ declare n int; begin begin delete from public.bhyt_department_codes; get diagnostics n = row_count; exception when others then n := 0; end; perform public.zz_chk('A không xóa được (authenticated không có policy ghi)', n = 0); end $$;
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_department_codes('bbbbbbbb-0000-0000-0000-000000000002','[]'::jsonb); exception when others then ok := true; end; perform public.zz_chk('authenticated không gọi được RPC', ok); end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-2000-0000-0000-000000000002',false);
select public.zz_chk('B không đọc trực tiếp kể cả khi cấp lại SELECT', not exists (select from public.bhyt_department_codes));
-- 3) mọi bảng bhyt_* có RLS bật
reset role;
select public.zz_chk('mọi bảng bhyt_* bật RLS', (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname like 'bhyt\_%' and not c.relrowsecurity)=0);
select name, case when ok then 'PASS' else 'FAIL' end from public.zz_res;
do $$ begin
  if exists (select from public.zz_res where ok is not true) then raise exception 'BHYT security failed'; end if;
end $$;
rollback;
