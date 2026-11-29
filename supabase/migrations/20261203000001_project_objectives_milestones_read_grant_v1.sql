-- Trang Đề án cải tiến báo "permission denied for table project_objectives" khi có đề án: 2 bảng project_objectives và
-- project_milestones đã bật RLS và có policy qlcl_authenticated_select (giới hạn theo tổ chức) nhưng thiếu GRANT SELECT cho
-- authenticated — khác với các bảng cùng nhóm (improvement_projects, project_closure_reviews) đã có. Chỉ cấp quyền ĐỌC;
-- ghi vẫn đi qua RPC/API admin như cũ. RLS vẫn giới hạn đúng tổ chức.
grant select on public.project_objectives to authenticated;
grant select on public.project_milestones to authenticated;
