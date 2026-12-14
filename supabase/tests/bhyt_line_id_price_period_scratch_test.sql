-- Chạy trên Postgres CỤC BỘ/tạm (KHÔNG phải production): psql -f file. Dựng bảng tối thiểu giống production rồi áp 2 migration 20261213000002/3.
create table public.technique_source_records (id uuid primary key default gen_random_uuid(), organization_id uuid not null, source text not null, code text not null, name text, ref_code text, price_bhyt numeric, price_fee numeric, decision_ref text, decision_date date, department_name text, imported_by uuid, imported_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.bhyt_review_findings (id uuid primary key default gen_random_uuid(), organization_id uuid not null, review_date date not null, case_ref text not null, issue_type text not null default 'KHAC', risk_level text not null default 'LOW', description text not null default 'x', status text not null default 'OPEN', source text not null, rule_code text, item_code text, batch_id uuid);
create unique index bhyt_review_import_batch_uidx on public.bhyt_review_findings (batch_id, lower(case_ref), rule_code, coalesce(lower(item_code), ''::text), review_date) where source = 'IMPORT';
\echo '--- trước migration: hai dòng độc lập cùng MA_LK+mã+ngày bị chặn (bug cần sửa)'
insert into bhyt_review_findings(organization_id,review_date,case_ref,source,rule_code,item_code,batch_id) values ('00000000-0000-0000-0000-000000000001','2026-03-10','LK1','IMPORT','R1','X1','00000000-0000-0000-0000-0000000000b1');
\set ON_ERROR_STOP off
insert into bhyt_review_findings(organization_id,review_date,case_ref,source,rule_code,item_code,batch_id) values ('00000000-0000-0000-0000-000000000001','2026-03-10','LK1','IMPORT','R1','X1','00000000-0000-0000-0000-0000000000b1');
\set ON_ERROR_STOP on
\i /home/user/QARICA/supabase/migrations/20261213000002_technique_source_price_period_v1.sql
\i /home/user/QARICA/supabase/migrations/20261213000003_bhyt_findings_line_id_v1.sql
\echo '--- chạy lại migration (idempotent)'
\i /home/user/QARICA/supabase/migrations/20261213000002_technique_source_price_period_v1.sql
\i /home/user/QARICA/supabase/migrations/20261213000003_bhyt_findings_line_id_v1.sql
\echo '--- sau migration'
insert into bhyt_review_findings(organization_id,review_date,case_ref,source,rule_code,item_code,batch_id,line_id) values ('00000000-0000-0000-0000-000000000001','2026-03-10','LK1','IMPORT','R1','X1','00000000-0000-0000-0000-0000000000b1','R0.5-a'),('00000000-0000-0000-0000-000000000001','2026-03-10','LK1','IMPORT','R1','X1','00000000-0000-0000-0000-0000000000b1','R0.6-b');
\echo 'OK: hai dòng khác line_id được ghi'
\set ON_ERROR_STOP off
insert into bhyt_review_findings(organization_id,review_date,case_ref,source,rule_code,item_code,batch_id,line_id) values ('00000000-0000-0000-0000-000000000001','2026-03-10','LK1','IMPORT','R1','X1','00000000-0000-0000-0000-0000000000b1','R0.5-a');
\echo '^ phải lỗi: cùng line_id bị chặn (idempotent nhập lại)'
insert into bhyt_review_findings(organization_id,review_date,case_ref,source,rule_code,item_code,batch_id) values ('00000000-0000-0000-0000-000000000001','2026-03-10','LK1','IMPORT','R1','X1','00000000-0000-0000-0000-0000000000b1');
\echo '^ phải lỗi: dòng cũ (line_id null) giữ khóa cũ'
insert into technique_source_records(organization_id,source,code,effective_from,effective_to) values ('00000000-0000-0000-0000-000000000001','NQ_PRICE','C1','2026-05-01','2026-04-01');
\echo '^ phải lỗi: kỳ hiệu lực ngược'
\set ON_ERROR_STOP on
insert into technique_source_records(organization_id,source,code,price_bhyt,decision_date) values ('00000000-0000-0000-0000-000000000001','NQ_PRICE','C1',100,'2026-01-01');
select code, price_bhyt, effective_from, effective_to from technique_source_records;
