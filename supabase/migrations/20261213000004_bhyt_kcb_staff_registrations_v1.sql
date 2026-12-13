-- Danh sách nhân sự đăng ký KCB BHYT với cơ quan BHXH (mã khoa, mã BHXH/CCHN, phạm vi chuyên môn, khung giờ/thứ làm việc, hiệu lực).
-- Chỉ lưu mã định danh nghề nghiệp, KHÔNG lưu họ tên/ngày sinh/số căn cước. Cấu hình theo tổ chức; không viết cứng cho một bệnh viện.
-- KHÔNG áp lên production khi chưa nghiệm thu. Thay thế danh sách bằng load_id mới rồi xóa load_id cũ (không có khoảng trống rỗng).
create table if not exists public.bhyt_kcb_staff_registrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  load_id uuid not null,
  staff_code text not null check (length(btrim(staff_code)) between 1 and 40),
  license_number text check (license_number is null or length(btrim(license_number)) <= 60),
  his_dept_code text not null check (length(btrim(his_dept_code)) between 1 and 50),
  scope_code text check (scope_code is null or length(btrim(scope_code)) <= 40),
  daily_from time,
  daily_to time,
  weekdays smallint[] not null default '{1,2,3,4,5,6,7}',
  valid_from date,
  valid_to date,
  created_at timestamptz not null default now(),
  constraint bhyt_kcb_staff_reg_period_chk check (valid_from is null or valid_to is null or valid_from <= valid_to),
  constraint bhyt_kcb_staff_reg_time_chk check ((daily_from is null) = (daily_to is null)),
  constraint bhyt_kcb_staff_reg_weekdays_chk check (weekdays <@ array[1,2,3,4,5,6,7]::smallint[])
);
create index if not exists bhyt_kcb_staff_reg_org_staff_idx on public.bhyt_kcb_staff_registrations (organization_id, lower(btrim(staff_code)));
alter table public.bhyt_kcb_staff_registrations enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_kcb_staff_registrations;
create policy qlcl_authenticated_select on public.bhyt_kcb_staff_registrations for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));
