-- Gỡ hai sổ Kiến nghị tham mưu và Nghiên cứu khoa học (không dùng): bảng đã được kiểm tra trống, chưa có nhật ký kiểm toán.
-- Migration 20261206000024 giữ nguyên làm lịch sử, không chỉnh sửa.
delete from public.role_permissions where permission_id in (select id from public.permissions where code in ('advisory.view','advisory.manage','research.view','research.manage'));
delete from public.permissions where code in ('advisory.view','advisory.manage','research.view','research.manage');
drop table if exists public.advisory_recommendations;
drop table if exists public.research_projects;
