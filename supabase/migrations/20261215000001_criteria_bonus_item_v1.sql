-- 20261215000001_criteria_bonus_item_v1
-- Tiêu chí "điểm thưởng": cộng riêng, không tính vào tổng điểm chuẩn của bộ.
-- Ví dụ: bộ 48 tiêu chí KSK của Sở Y tế có 100 điểm chuẩn (nhóm A–H) và C1 là điểm thưởng tối đa +5.
-- 1) criteria_items.is_bonus (mặc định false, chỉ thêm cột, không đổi dữ liệu khác).
-- 2) Đánh dấu C1 của bộ 48TC-KSK-SYT (mọi phiên bản) là điểm thưởng.
-- Hai hàm tạo bản Nháp / phát hành được cập nhật ở 20261215000002_criteria_bonus_functions_v1.sql.

alter table public.criteria_items add column if not exists is_bonus boolean not null default false;
comment on column public.criteria_items.is_bonus is 'Tiêu chí điểm thưởng: cộng riêng, không tính vào tổng điểm chuẩn (mẫu số) của bộ.';

update public.criteria_items ci
set is_bonus = true, updated_at = now()
from public.criteria_set_versions v
join public.criteria_sets s on s.id = v.criteria_set_id
where ci.criteria_version_id = v.id
  and s.code = '48TC-KSK-SYT'
  and ci.code = 'C1'
  and ci.is_bonus = false;

-- Rollback (chạy tay nếu cần quay lại, sau khi đã rollback 20261215000002):
--   alter table public.criteria_items drop column if exists is_bonus;
