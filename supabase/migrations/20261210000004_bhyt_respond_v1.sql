-- Khoa tự trả lời ca BHYT được gửi về khoa mình: quyền mới + dấu vết người/giờ trả lời. Chỉ thêm.
alter table public.bhyt_review_findings add column if not exists responded_by uuid references auth.users(id);
alter table public.bhyt_review_findings add column if not exists responded_at timestamptz;

insert into public.permissions(code,name,description,module,is_active) values
('bhyt_review.respond','Khoa trả lời ca rủi ro BHYT','Xem và trả lời (giải trình / đã điều chỉnh) các ca rủi ro BHYT đã được gửi về khoa/phòng của mình; không thấy ca của khoa khác, không đóng ca, không ghi nhận xuất toán.','bhyt_review',true)
on conflict(code) do update set name=excluded.name,description=excluded.description,module=excluded.module,is_active=true;

insert into public.role_permissions(role_id,permission_id)
select r.id,p.id from public.roles r join public.permissions p on p.code='bhyt_review.respond'
where r.code in ('DEPARTMENT_HEAD','TRUONG_KHOA_PHONG','NGUOI_PHU_TRACH')
on conflict(role_id,permission_id) do nothing;
