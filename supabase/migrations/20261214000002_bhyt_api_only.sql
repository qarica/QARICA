-- Chỉ truy cập qua API kiểm tra tổ chức, quyền và phạm vi khoa.
-- Giữ nguyên dữ liệu và policy cũ. Policy hạn chế bảo vệ cả khi cấp lại SELECT.
do $$
declare
  t text;
  tables text[] := array[
    'bhyt_review_findings','bhyt_import_batches','bhyt_department_codes','bhyt_review_rules',
    'bhyt_reference_items','bhyt_review_exclusions','bhyt_review_topics','bhyt_review_rule_settings',
    'bhyt_vtyt_catalog','bhyt_review_limits','bhyt_kcb_staff_registrations'
  ];
begin
  foreach t in array tables loop
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to service_role', t);
    execute format('drop policy if exists bhyt_api_only on public.%I', t);
    execute format('create policy bhyt_api_only on public.%I as restrictive for all to anon, authenticated using (false) with check (false)', t);
  end loop;
end $$;
