-- ROLLBACK (chỉ dùng khi cần quay lui sau khi áp 20261213000003–000007 và 20261214000001–000005). CHƯA chạy trên production.
-- Trạng thái "trước khi áp" được đọc chỉ-đọc từ production ngày 14/12/2026 (metadata, không dữ liệu): RLS bật trên 10 bảng bhyt_*;
-- anon/authenticated/service_role/postgres có đủ quyền bảng; mỗi bảng có policy SELECT `qlcl_authenticated_select` (organization_id = org của profile).
-- Không có câu lệnh nào xóa dữ liệu hàng. Chạy trong một transaction.
begin;
do $$
declare t text;
  tables text[] := array['bhyt_review_findings','bhyt_import_batches','bhyt_department_codes','bhyt_review_rules','bhyt_reference_items','bhyt_review_exclusions','bhyt_review_topics','bhyt_review_rule_settings','bhyt_vtyt_catalog','bhyt_review_limits'];
begin
  foreach t in array tables loop
    execute format('drop policy if exists bhyt_api_only on public.%I', t);
    execute format('grant all on table public.%I to anon, authenticated', t);
    execute format('drop policy if exists qlcl_authenticated_select on public.%I', t);
    execute format('create policy qlcl_authenticated_select on public.%I for select to authenticated using (organization_id = (select p.organization_id from public.profiles p where p.user_id = auth.uid()))', t);
  end loop;
end $$;
drop policy if exists bhyt_api_only on public.bhyt_kcb_staff_registrations;
-- Bảng/hàm/cột mới (chỉ gỡ nếu chắc chắn không còn dùng; cột/bảng mới rỗng hoặc chỉ chứa dữ liệu phát sinh sau phát hành):
do $$ declare r record; begin
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('bhyt_bulk_apply','bhyt_replace_rules','bhyt_replace_limits','bhyt_replace_department_codes') loop
    execute 'drop function if exists ' || r.sig;
  end loop;
end $$;
-- KHÔNG tự động drop: bhyt_kcb_staff_registrations, bhyt_review_findings.line_id, bhyt_import_batches.run_report (có thể chứa dữ liệu mới).
commit;
