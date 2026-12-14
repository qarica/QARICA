-- Kiểm thử RPC BHYT trên Postgres CỤC BỘ (schema dựng từ migration thật + stub). Mọi assertion sai → EXCEPTION → psql thoát mã ≠ 0 (ON_ERROR_STOP).
-- Mỗi assertion thành công in "PASS: <tên>"; script kiểm số dòng PASS bằng EXPECTED_PASS để không bỏ sót im lặng.
\set ON_ERROR_STOP on
\set A '\'aaaaaaaa-0000-0000-0000-000000000001\''
\set B '\'aaaaaaaa-0000-0000-0000-000000000002\''
\set U '\'00000000-0000-0000-0000-000000000001\''
create or replace function pg_temp.assert(name text, ok boolean) returns void language plpgsql as $$ begin
  if ok is not true then raise exception 'FAIL: %', name; end if; raise notice 'PASS: %', name; end $$;
-- Gọi câu lệnh và PHẢI lỗi đúng mẫu (so khớp SQLERRM); lỗi khác mẫu hoặc không lỗi → FAIL (không bắt chung chung).
create or replace function pg_temp.raises(name text, stmt text, pattern text) returns void language plpgsql as $$ declare m text; begin
  begin execute stmt; exception when others then m := sqlerrm; end;
  if m is null then raise exception 'FAIL: % (không phát sinh lỗi)', name; end if;
  if m !~ pattern then raise exception 'FAIL: % (lỗi sai mẫu: %)', name, m; end if;
  raise notice 'PASS: %', name; end $$;

delete from bhyt_review_findings; delete from bhyt_review_limits; delete from bhyt_review_exclusions; delete from bhyt_review_rules;
insert into auth.users values (:U) on conflict do nothing;
insert into organizations values (:A),(:B) on conflict do nothing;
insert into bhyt_review_limits(organization_id,scope,match_type,match_value,max_quantity) values (:A,'CASE','CODE','OLD1',1),(:A,'CASE','CODE','OLD2',1),(:B,'CASE','CODE','B1',1);

-- 1) bhyt_replace_limits
select pg_temp.assert('limits: hợp lệ trả 2', public.bhyt_replace_limits(:A,:U,'[{"scope":"CASE","match_type":"CODE","match_value":"N1","max_quantity":2},{"scope":"CASE","match_type":"CODE","match_value":"N2","max_quantity":3}]'::jsonb)=2);
select pg_temp.assert('limits: A đúng N1,N2', (select array_agg(match_value order by match_value) from bhyt_review_limits where organization_id=:A)=array['N1','N2']);
select pg_temp.assert('limits: B không đổi', (select array_agg(match_value) from bhyt_review_limits where organization_id=:B)=array['B1']);
select pg_temp.raises('limits: lỗi CHECK giữa chừng bị từ chối', $q$select public.bhyt_replace_limits('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','[{"scope":"CASE","match_type":"CODE","match_value":"X1","max_quantity":1},{"scope":"CASE","match_type":"BAD","match_value":"X2","max_quantity":1}]'::jsonb)$q$, 'violates check constraint');
select pg_temp.assert('limits: rollback — dữ liệu cũ còn nguyên', (select array_agg(match_value order by match_value) from bhyt_review_limits where organization_id=:A)=array['N1','N2']);
select pg_temp.raises('limits: 501 dòng', $q$select public.bhyt_replace_limits('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',(select jsonb_agg(jsonb_build_object('scope','CASE','match_type','CODE','match_value','M'||g,'max_quantity',1)) from generate_series(1,501) g))$q$, 'Invalid BHYT limits payload');
select pg_temp.raises('limits: org null', $q$select public.bhyt_replace_limits(null,'00000000-0000-0000-0000-000000000001','[]')$q$, 'Invalid BHYT limits payload');
select pg_temp.raises('limits: payload không phải mảng', $q$select public.bhyt_replace_limits('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','{"a":1}'::jsonb)$q$, 'Invalid BHYT limits payload');
select pg_temp.assert('limits: sau các lần từ chối vẫn N1,N2', (select count(*) from bhyt_review_limits where organization_id=:A)=2);

-- 2) bhyt_bulk_apply
insert into bhyt_review_findings(id,organization_id,review_date,case_ref,issue_type,description,status,risk_level,source)
 select ('10000000-0000-0000-0000-00000000000'||g)::uuid, :A, current_date, 'C'||g, 'KHAC', 'x', 'OPEN','LOW','IMPORT' from generate_series(1,3) g;
insert into bhyt_review_findings(id,organization_id,review_date,case_ref,issue_type,description,status,risk_level,source) values ('20000000-0000-0000-0000-000000000001',:B,current_date,'CB','KHAC','x','OPEN','LOW','IMPORT');
create temp table snap as select id, updated_at from bhyt_review_findings;
select pg_temp.raises('bulk: lô lệch phiên bản', format($q$select public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS',%L::jsonb,'{"status":"EXPLAINED"}')$q$,
  (select jsonb_agg(jsonb_build_object('id',id,'updated_at', case when id='10000000-0000-0000-0000-000000000003' then updated_at - interval '1 second' else updated_at end)) from snap where id::text like '1000%')::text), 'Selection changed');
select pg_temp.assert('bulk: rollback — không dòng nào đổi', not exists (select 1 from bhyt_review_findings where id::text like '1000%' and status<>'OPEN'));
select pg_temp.assert('bulk: lô hợp lệ cập nhật đúng 3 dòng', public.bhyt_bulk_apply(:A,:U,'SET_STATUS',(select jsonb_agg(jsonb_build_object('id',id,'updated_at',updated_at)) from snap where id::text like '1000%'),'{"status":"EXPLAINED"}'::jsonb)=3);
select pg_temp.assert('bulk: 3 dòng thành EXPLAINED, dòng B còn OPEN', (select count(*) from bhyt_review_findings where id::text like '1000%' and status='EXPLAINED')=3 and (select status from bhyt_review_findings where id::text like '2000%')='OPEN');
select pg_temp.raises('bulk: id của tổ chức khác', format($q$select public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS',%L::jsonb,'{"status":"EXPLAINED"}')$q$,
  (select jsonb_agg(jsonb_build_object('id',id,'updated_at',updated_at)) from snap where id::text like '2000%')::text), 'Selection changed');
select pg_temp.assert('bulk: dòng tổ chức B không bị đổi', (select status from bhyt_review_findings where id::text like '2000%')='OPEN');
select pg_temp.raises('bulk: CLOSED thiếu ghi chú', $q$select public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS','[{"id":"10000000-0000-0000-0000-000000000001","updated_at":"2020-01-01T00:00:00Z"}]'::jsonb,'{"status":"CLOSED"}')$q$, 'Invalid status');
select pg_temp.raises('bulk: 5001 dòng', $q$select public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS',(select jsonb_agg(jsonb_build_object('id',gen_random_uuid(),'updated_at',now())) from generate_series(1,5001)),'{"status":"OPEN"}')$q$, 'Invalid bulk request');
select pg_temp.raises('bulk: action lạ', $q$select public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','DELETE','[{"id":"10000000-0000-0000-0000-000000000001","updated_at":"2020-01-01T00:00:00Z"}]'::jsonb,'{}')$q$, 'Invalid bulk request');

-- 3) bhyt_replace_rules
insert into bhyt_review_rules(organization_id,item_code,icd_prefix,rule_type,source_ref) values (:A,'KEEP1','J','ALLOW','WORKBOOK:khac'),(:A,'MAN1','I','ALLOW',null),(:B,'B1','K','ALLOW','WORKBOOK:f.xlsx');
select public.bhyt_replace_rules(:A,:U,'WORKBOOK:f.xlsx','[{"item_code":"N1","item_name":"x","item_name_key":"x","rule_type":"ALLOW","icd_prefix":"E10","basis":"b"}]'::jsonb,'[{"code_a":"a1","code_b":"b1"}]'::jsonb);
select pg_temp.assert('rules: thay đúng nhóm workbook (1 rule + 1 cặp)', (select count(*) from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1 and (select count(*) from bhyt_review_exclusions where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1);
select pg_temp.assert('rules: nguồn khác và danh sách tay không đổi', (select array_agg(item_code order by item_code) from bhyt_review_rules where organization_id=:A and item_code in ('KEEP1','MAN1'))=array['KEEP1','MAN1']);
select pg_temp.assert('rules: tổ chức B không đổi', (select array_agg(item_code) from bhyt_review_rules where organization_id=:B)=array['B1']);
select pg_temp.raises('rules: cặp code_a>code_b vi phạm CHECK', $q$select public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','WORKBOOK:f.xlsx','[{"item_code":"N2","item_name":"y","item_name_key":"y","rule_type":"ALLOW","icd_prefix":"E11","basis":"b"}]'::jsonb,'[{"code_a":"z9","code_b":"a1"}]'::jsonb)$q$, 'violates check constraint');
select pg_temp.assert('rules: rollback — vẫn N1, không có N2', (select array_agg(item_code) from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=array['N1']);
select pg_temp.raises('rules: workbook rỗng', $q$select public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','WORKBOOK:f.xlsx','[]','[]')$q$, 'Invalid workbook');
select pg_temp.raises('rules: nguồn sai định dạng', $q$select public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SAI','[{"item_code":"X"}]','[]')$q$, 'Invalid workbook');
select pg_temp.raises('rules: danh sách tay kèm cặp', $q$select public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',null,'[]','[{"code_a":"a","code_b":"b"}]')$q$, 'Invalid manual rules');
select pg_temp.assert('rules: workbook còn nguyên sau các lần từ chối', (select count(*) from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1);
select public.bhyt_replace_rules(:A,:U,null,'[{"item_code":"M2","icd_prefix":"A","note":"n"}]'::jsonb,'[]'::jsonb);
select pg_temp.assert('rules: danh sách tay thay đúng (M2), MAN1 mất, workbook còn', (select array_agg(item_code) from bhyt_review_rules where organization_id=:A and source_ref is null and item_code is not null)=array['M2'] and (select count(*) from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1);

-- 4) quyền (anon/authenticated không gọi RPC, không đọc/ghi trực tiếp bảng; service_role có)
select pg_temp.assert('quyền: anon/authenticated không EXECUTE 3 RPC', not exists (select 1 from (values ('anon'),('authenticated')) r(n), (values ('public.bhyt_replace_limits(uuid,uuid,jsonb)'),('public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb)'),('public.bhyt_bulk_apply(uuid,uuid,text,jsonb,jsonb)')) f(s) where has_function_privilege(r.n, f.s, 'execute')));
select pg_temp.assert('quyền: service_role có EXECUTE 3 RPC', (select bool_and(has_function_privilege('service_role', f.s, 'execute')) from (values ('public.bhyt_replace_limits(uuid,uuid,jsonb)'),('public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb)'),('public.bhyt_bulk_apply(uuid,uuid,text,jsonb,jsonb)')) f(s)));
select pg_temp.assert('quyền: anon/authenticated không SELECT/INSERT/UPDATE/DELETE 11 bảng bhyt_*', not exists (select 1 from information_schema.tables t, (values ('anon'),('authenticated')) r(n), (values ('select'),('insert'),('update'),('delete')) p(x) where t.table_schema='public' and t.table_name like 'bhyt\_%' and t.table_type='BASE TABLE' and has_table_privilege(r.n, format('public.%I', t.table_name), p.x)));
select pg_temp.assert('quyền: có đủ 11 bảng bhyt_*', (select count(*) from information_schema.tables where table_schema='public' and table_name like 'bhyt\_%' and table_type='BASE TABLE')=11);
select pg_temp.assert('RLS bật trên 11 bảng bhyt_*', (select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relname like 'bhyt\_%' and relkind='r'));
