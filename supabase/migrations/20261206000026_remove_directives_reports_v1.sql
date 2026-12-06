-- Gỡ module "Chỉ đạo / Yêu cầu" (DIRECTIVE) và "Nghĩa vụ báo cáo" (REPORT).
--
-- Quyết định sản phẩm: hai module không dùng (0 bản ghi nghiệp vụ thật; chức năng
-- trùng với "Quản lý công văn" và "Công việc định kỳ"). UI, API, thông báo, bảng điều
-- khiển, trợ lý, kế hoạch (căn cứ + đầu ra báo cáo) và lịch định kỳ đã được gỡ khỏi code.
--
-- CỐ Ý KHÔNG DROP các bảng external_directives / reporting_obligations / report_submissions /
-- directive_action_links / program_reference_links: view vw_work_items và các hàm
-- qlcl_approve_plan_bundle_v4..v10, qlcl_create_domain_record_v1,
-- qlcl_materialize_recurring_run_v3/v5... vẫn tham chiếu chúng. Bảng được để trống và
-- không còn đường vào từ ứng dụng. Việc drop hẳn cần viết lại view + hàm (làm riêng).
--
-- Migration này: (1) dọn dữ liệu còn sót của hai loại hồ sơ, (2) gỡ quyền.

begin;

-- 1. Dữ liệu con trước, rồi bảng chính, rồi hồ sơ gốc.
delete from public.program_reference_links;
delete from public.directive_action_links;
delete from public.report_submissions;
delete from public.external_directives;
delete from public.reporting_obligations;

delete from public.notifications
 where notification_type like 'DIRECTIVE\_%' escape '\'
    or notification_type like 'REPORT\_%' escape '\';

delete from public.records where record_type in ('DIRECTIVE', 'REPORT');

-- 2. Quyền của hai module.
delete from public.role_permissions
 where permission_id in (select id from public.permissions where code ~ '^(directives|reports)\.');
delete from public.user_permissions
 where permission_id in (select id from public.permissions where code ~ '^(directives|reports)\.');
delete from public.permissions where code ~ '^(directives|reports)\.';

commit;
