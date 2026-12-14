-- Kiểm thử RPC BHYT trên Postgres CỤC BỘ tạm (schema dựng từ migration thật). KHÔNG chạy trên production.
\set ON_ERROR_STOP off
delete from bhyt_review_findings; delete from bhyt_review_limits;
create temp table res(name text, ok boolean);
create or replace function pg_temp.t(name text, ok boolean) returns void language sql as $$ insert into res values (name, coalesce(ok,false)) $$;
\set A '\'aaaaaaaa-0000-0000-0000-000000000001\''
\set B '\'aaaaaaaa-0000-0000-0000-000000000002\''
\set U '\'00000000-0000-0000-0000-000000000001\''
insert into auth.users values (:U) on conflict do nothing;
insert into bhyt_review_limits(organization_id,scope,match_type,match_value,max_quantity) values (:A,'CASE','CODE','OLD1',1),(:A,'CASE','CODE','OLD2',1),(:B,'CASE','CODE','B1',1);

-- 1) thay thế hợp lệ chỉ đổi tổ chức A
select pg_temp.t('limits: hợp lệ trả 2 dòng', public.bhyt_replace_limits(:A,:U,'[{"scope":"CASE","match_type":"CODE","match_value":"N1","max_quantity":2},{"scope":"CASE","match_type":"CODE","match_value":"N2","max_quantity":3}]'::jsonb)=2);
select pg_temp.t('limits: tổ chức A có đúng N1,N2', (select array_agg(match_value order by match_value) from bhyt_review_limits where organization_id=:A)=array['N1','N2']);
select pg_temp.t('limits: tổ chức B không đổi', (select count(*) from bhyt_review_limits where organization_id=:B)=1);
-- 2) lỗi giữa chừng (dòng 2 vi phạm CHECK) → rollback toàn bộ, dữ liệu cũ còn nguyên
do $$ begin perform public.bhyt_replace_limits('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','[{"scope":"CASE","match_type":"CODE","match_value":"X1","max_quantity":1},{"scope":"CASE","match_type":"BAD","match_value":"X2","max_quantity":1}]'::jsonb); exception when others then null; end $$;
select pg_temp.t('limits: lỗi giữa chừng không mất dữ liệu cũ', (select array_agg(match_value order by match_value) from bhyt_review_limits where organization_id=:A)=array['N1','N2']);
-- 3) giới hạn kích thước 500
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_limits('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',(select jsonb_agg(jsonb_build_object('scope','CASE','match_type','CODE','match_value','M'||g,'max_quantity',1)) from generate_series(1,501) g)); exception when others then ok := true; end; insert into res values ('limits: 501 dòng bị từ chối', ok); end $$;
select pg_temp.t('limits: sau từ chối vẫn còn N1,N2', (select count(*) from bhyt_review_limits where organization_id=:A)=2);
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_limits(null,'00000000-0000-0000-0000-000000000001','[]'); exception when others then ok := true; end; insert into res values ('limits: org null bị từ chối', ok); end $$;
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_limits('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','{"a":1}'::jsonb); exception when others then ok := true; end; insert into res values ('limits: payload không phải mảng bị từ chối', ok); end $$;

-- 4) bulk_apply: tạo 3 phát hiện
insert into bhyt_review_findings(id,organization_id,review_date,case_ref,issue_type,description,status,risk_level,source)
 select ('10000000-0000-0000-0000-00000000000'||g)::uuid, :A, current_date, 'C'||g, 'KHAC', 'x', 'OPEN','LOW','IMPORT' from generate_series(1,3) g;
insert into bhyt_review_findings(id,organization_id,review_date,case_ref,issue_type,description,status,risk_level,source) values ('20000000-0000-0000-0000-000000000001',:B,current_date,'CB','KHAC','x','OPEN','LOW','IMPORT');
create temp table snap as select id, updated_at from bhyt_review_findings;
-- 4a) một dòng sai updated_at → cả lô bị hủy (không dòng nào đổi)
do $$ declare ok boolean := false; rows jsonb; begin
  select jsonb_agg(jsonb_build_object('id',id,'updated_at', case when id='10000000-0000-0000-0000-000000000003' then updated_at - interval '1 second' else updated_at end)) into rows from snap where id::text like '1000%';
  begin perform public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS',rows,'{"status":"EXPLAINED"}'); exception when others then ok := true; end;
  insert into res values ('bulk: lô lệch phiên bản bị hủy', ok and not exists (select 1 from bhyt_review_findings where id::text like '1000%' and status<>'OPEN')); end $$;
-- 4b) lô hợp lệ
select pg_temp.t('bulk: lô hợp lệ cập nhật 3 dòng', public.bhyt_bulk_apply(:A,:U,'SET_STATUS',(select jsonb_agg(jsonb_build_object('id',id,'updated_at',updated_at)) from snap where id::text like '1000%'),'{"status":"EXPLAINED"}'::jsonb)=3);
-- 4c) id của tổ chức khác → hủy
do $$ declare ok boolean := false; begin begin perform public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS',(select jsonb_agg(jsonb_build_object('id',id,'updated_at',updated_at)) from snap where id::text like '2000%'),'{"status":"EXPLAINED"}'::jsonb); exception when others then ok := true; end;
  insert into res values ('bulk: không đụng dữ liệu tổ chức khác', ok and (select status from bhyt_review_findings where id::text like '2000%')='OPEN'); end $$;
-- 4d) trạng thái đóng không có ghi chú → từ chối; > 5000 dòng → từ chối
do $$ declare ok boolean := false; begin begin perform public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS','[{"id":"10000000-0000-0000-0000-000000000001","updated_at":"2020-01-01T00:00:00Z"}]'::jsonb,'{"status":"CLOSED"}'); exception when others then ok := true; end; insert into res values ('bulk: CLOSED thiếu ghi chú bị từ chối', ok); end $$;
do $$ declare ok boolean := false; begin begin perform public.bhyt_bulk_apply('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SET_STATUS',(select jsonb_agg(jsonb_build_object('id',gen_random_uuid(),'updated_at',now())) from generate_series(1,5001)),'{"status":"OPEN"}'); exception when others then ok := true; end; insert into res values ('bulk: 5001 dòng bị từ chối', ok); end $$;

-- 5) quyền: anon/authenticated không gọi được RPC
select pg_temp.t('quyền: anon không EXECUTE', not has_function_privilege('anon','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute') and not has_function_privilege('anon','public.bhyt_bulk_apply(uuid,uuid,text,jsonb,jsonb)','execute'));
select pg_temp.t('quyền: authenticated không EXECUTE', not has_function_privilege('authenticated','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute') and not has_function_privilege('authenticated','public.bhyt_replace_rules(uuid,uuid,text,jsonb,jsonb)','execute'));
select pg_temp.t('quyền: service_role có EXECUTE', has_function_privilege('service_role','public.bhyt_replace_limits(uuid,uuid,jsonb)','execute'));
select pg_temp.t('quyền: authenticated không SELECT trực tiếp bảng', not has_table_privilege('authenticated','public.bhyt_review_findings','select') and not has_table_privilege('anon','public.bhyt_review_limits','select'));

-- 6) bhyt_replace_rules
delete from bhyt_review_exclusions; delete from bhyt_review_rules;
insert into bhyt_review_rules(organization_id,item_code,icd_prefix,rule_type,source_ref) values (:A,'KEEP1','J','ALLOW','WORKBOOK:khac'),(:A,'MAN1','I','ALLOW',null),(:B,'B1','K','ALLOW','WORKBOOK:f.xlsx');
-- 6a) workbook hợp lệ: chỉ thay nhóm cùng nguồn của tổ chức A; nguồn khác & tổ chức B giữ nguyên
select public.bhyt_replace_rules(:A,:U,'WORKBOOK:f.xlsx','[{"item_code":"N1","item_name":"x","item_name_key":"x","rule_type":"ALLOW","icd_prefix":"E10","basis":"b"}]'::jsonb,'[{"code_a":"a1","code_b":"b1"}]'::jsonb);
select pg_temp.t('rules: thay đúng nhóm WORKBOOK:f.xlsx', (select count(*) from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1 and (select count(*) from bhyt_review_exclusions where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1);
select pg_temp.t('rules: nguồn khác và danh sách tay không đổi', (select count(*) from bhyt_review_rules where organization_id=:A and item_code in ('KEEP1','MAN1'))=2);
select pg_temp.t('rules: tổ chức B không đổi', (select count(*) from bhyt_review_rules where organization_id=:B)=1);
-- 6b) lỗi giữa chừng (cặp code_a>code_b vi phạm CHECK) → rollback cả phần rules đã thay
do $$ begin begin perform public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','WORKBOOK:f.xlsx','[{"item_code":"N2","item_name":"y","item_name_key":"y","rule_type":"ALLOW","icd_prefix":"E11","basis":"b"}]'::jsonb,'[{"code_a":"z9","code_b":"a1"}]'::jsonb); exception when others then null; end; end $$;
select pg_temp.t('rules: lỗi giữa chừng không để trạng thái nửa vời', (select item_code from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')='N1');
-- 6c) payload không hợp lệ bị từ chối; workbook rỗng bị từ chối (không xóa nhầm)
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','WORKBOOK:f.xlsx','[]','[]'); exception when others then ok := true; end; insert into res values ('rules: workbook rỗng bị từ chối', ok and (select count(*) from bhyt_review_rules where organization_id='aaaaaaaa-0000-0000-0000-000000000001' and source_ref='WORKBOOK:f.xlsx')=1); end $$;
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','SAI','[{"item_code":"X"}]','[]'); exception when others then ok := true; end; insert into res values ('rules: nguồn sai định dạng bị từ chối', ok); end $$;
do $$ declare ok boolean := false; begin begin perform public.bhyt_replace_rules('aaaaaaaa-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',null,'[]','[{"code_a":"a","code_b":"b"}]'); exception when others then ok := true; end; insert into res values ('rules: danh sách tay kèm cặp bị từ chối', ok); end $$;
-- 6d) danh sách tay: thay thế danh sách tay, không đụng workbook
select public.bhyt_replace_rules(:A,:U,null,'[{"item_code":"M2","icd_prefix":"A","note":"n"}]'::jsonb,'[]'::jsonb);
select pg_temp.t('rules: danh sách tay thay đúng, workbook còn', (select count(*) from bhyt_review_rules where organization_id=:A and source_ref is null and item_code='M2')=1 and (select count(*) from bhyt_review_rules where organization_id=:A and item_code='MAN1')=0 and (select count(*) from bhyt_review_rules where organization_id=:A and source_ref='WORKBOOK:f.xlsx')=1);

select name, case when ok then 'PASS' else 'FAIL' end from res;
select 'TỔNG: ' || count(*) filter (where ok) || ' PASS / ' || count(*) filter (where not ok) || ' FAIL' from res;
