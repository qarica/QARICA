-- BHYT V2 — siết quyền đọc trực tiếp (PostgREST) các bảng bhyt_*.
-- Trước đây: policy SELECT chỉ kiểm tra organization_id → mọi người đăng nhập cùng tổ chức đọc được
-- toàn bộ phát hiện (gồm patient_code) bỏ qua bhyt_review.view và phạm vi khoa của lớp API;
-- GRANT của anon/authenticated rộng hơn cần thiết (chỉ RLS chặn).
-- Mọi route BHYT dùng service role (createAdminClient) nên KHÔNG luồng hợp lệ nào cần GRANT ghi
-- hay SELECT cho anon. Migration này CHỈ THÊM (đổi policy + thu hồi GRANT), không đổi dữ liệu.
-- Rollback: xem cuối file.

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
    if to_regclass('public.'||t) is null then continue; end if;
    execute format('alter table public.%I enable row level security', t);
    -- thu hồi đặc quyền thừa: anon không có gì; authenticated chỉ SELECT (RLS quyết định hàng)
    execute format('revoke all on table public.%I from anon', t);
    execute format('revoke insert, update, delete, truncate, references, trigger on table public.%I from authenticated', t);
    execute format('grant select on table public.%I to authenticated', t);
    -- policy SELECT: cùng tổ chức (đang hoạt động) VÀ có quyền bhyt_review.view
    execute format('drop policy if exists qlcl_authenticated_select on public.%I', t);
    execute format(
      'create policy qlcl_authenticated_select on public.%I for select to authenticated '
      'using (organization_id = private.current_organization_id() and public.has_permission(%L))',
      t, 'bhyt_review.view');
  end loop;
end $$;

-- Phạm vi khoa: người chỉ có bhyt_review.respond (khoa) không đọc trực tiếp được bảng phát hiện;
-- họ đi qua API (đã lọc ca đã gửi về khoa mình). Không cấp thêm đường đọc trực tiếp.

-- ROLLBACK (thủ công, chỉ khi cần):
--   create policy lại với using (organization_id = (select organization_id from profiles where user_id = auth.uid()));
--   grant lại đặc quyền cũ nếu thật sự cần (không khuyến nghị).
