-- Kiểm thử cô lập BHYT trên DB TẠM CỤC BỘ (không dùng production).
-- Chạy bằng scripts/bhyt-rls-local-test.sh (dựng schema giả lập Supabase: 2 tổ chức A/B, 5 người dùng,
-- rồi áp migration 20261214000001). Người dùng:
--  u1 = tổ chức A, có bhyt_review.view; u2 = tổ chức A, chỉ có bhyt_review.respond (không view);
--  u3 = tổ chức B, có view; u4 = tổ chức A, có view nhưng bị override từ chối; u5 = tổ chức A, không có vai trò nhưng override cho phép.
\set ON_ERROR_STOP on
create or replace function pg_temp.probe(role_ text, uid text, tbl text, op text) returns text language plpgsql as $$
declare n int; begin
 execute 'set local role '||role_; perform set_config('request.jwt.sub',uid,true);
 begin
  if op='select' then execute format('select count(*) from public.%I',tbl) into n; return n::text;
  elsif op='insert' then execute format('insert into public.%I(organization_id,v) values (null,''x'')',tbl); return 'OK';
  elsif op='update' then execute format('update public.%I set v=v',tbl); get diagnostics n=row_count; return 'OK'||n;
  elsif op='delete' then execute format('delete from public.%I',tbl); get diagnostics n=row_count; return 'OK'||n;
  end if;
 exception when insufficient_privilege then return 'DENIED'; when others then return 'ERR:'||sqlstate; end; end $$;
create or replace function pg_temp.expect(label text, got text, want text) returns void language plpgsql as $$
begin if got is distinct from want then raise exception 'FAIL % got % want %', label, got, want; end if; raise notice 'PASS % = %', label, got; end $$;
do $$
declare t text; u1 text:='00000000-0000-0000-0000-000000000001'; u2 text:='00000000-0000-0000-0000-000000000002';
 u3 text:='00000000-0000-0000-0000-000000000003'; u4 text:='00000000-0000-0000-0000-000000000004'; u5 text:='00000000-0000-0000-0000-000000000005';
begin
 foreach t in array array['bhyt_review_findings','bhyt_import_batches','bhyt_review_rules','bhyt_vtyt_catalog','bhyt_kcb_staff_registrations'] loop
  perform pg_temp.expect(t||' viewer orgA sees only orgA', pg_temp.probe('authenticated',u1,t,'select'),'1'); reset role;
  perform pg_temp.expect(t||' viewer orgB sees only orgB', pg_temp.probe('authenticated',u3,t,'select'),'1'); reset role;
  perform pg_temp.expect(t||' same-org without view', pg_temp.probe('authenticated',u2,t,'select'),'0'); reset role;
  perform pg_temp.expect(t||' override deny', pg_temp.probe('authenticated',u4,t,'select'),'0'); reset role;
  perform pg_temp.expect(t||' override allow', pg_temp.probe('authenticated',u5,t,'select'),'1'); reset role;
  perform pg_temp.expect(t||' anon select', pg_temp.probe('anon','',t,'select'),'DENIED'); reset role;
  perform pg_temp.expect(t||' anon insert', pg_temp.probe('anon','',t,'insert'),'DENIED'); reset role;
  perform pg_temp.expect(t||' viewer insert', pg_temp.probe('authenticated',u1,t,'insert'),'DENIED'); reset role;
  perform pg_temp.expect(t||' viewer update', pg_temp.probe('authenticated',u1,t,'update'),'DENIED'); reset role;
  perform pg_temp.expect(t||' viewer delete', pg_temp.probe('authenticated',u1,t,'delete'),'DENIED'); reset role;
  perform pg_temp.expect(t||' service role sees both orgs', pg_temp.probe('service_role','',t,'select'),'2'); reset role;
  perform pg_temp.expect(t||' user without profile', pg_temp.probe('authenticated','00000000-0000-0000-0000-0000000000ff',t,'select'),'0'); reset role;
 end loop;
end $$;
