-- Danh mục khoa theo hồ sơ cơ sở KCB gửi BHXH (Mẫu 01 HD3): mã khoa, tên khoa trong file, số giường phê duyệt/thực kê, bàn khám.
-- Mã chưa nối khoa của tổ chức vẫn được lưu (department_id để trống) để rà soát giường/công suất.
alter table public.bhyt_department_codes alter column department_id drop not null;
alter table public.bhyt_department_codes
  add column if not exists his_name text,
  add column if not exists kind text not null default 'KHOA' check (kind in ('KHOA','CHUYEN_KHOA')),
  add column if not exists exam_tables int,
  add column if not exists beds_approved int,
  add column if not exists beds_actual int,
  add column if not exists beds_hstc int,
  add column if not exists beds_hscc int,
  add column if not exists effective_from date,
  add column if not exists effective_to date,
  add column if not exists facility_code text;
