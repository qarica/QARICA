-- Bổ sung cho bhyt_kcb_staff_registrations (migration 20261213000004, chưa áp production):
--  reg_kind: đăng ký thường xuyên hay ngoại lệ do bệnh viện khai (trực / tăng cường / luân chuyển) — hệ thống không suy diễn quy định, chỉ áp dụng dòng đã khai.
--  list_completeness: danh sách có ĐẦY ĐỦ nhân sự của cơ sở không (FULL) — chỉ FULL mới được kết luận "chưa đăng ký / sai khoa / ngoài giờ".
--  as_of_date: ngày chốt danh sách (thông tin tham khảo).
-- Thêm cột nullable/mặc định an toàn (UNKNOWN = không kết luận). KHÔNG áp production khi chưa nghiệm thu.
alter table public.bhyt_kcb_staff_registrations add column if not exists reg_kind text not null default 'REGISTERED';
alter table public.bhyt_kcb_staff_registrations add column if not exists list_completeness text not null default 'UNKNOWN';
alter table public.bhyt_kcb_staff_registrations add column if not exists as_of_date date;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bhyt_kcb_staff_reg_kind_chk') then
    alter table public.bhyt_kcb_staff_registrations add constraint bhyt_kcb_staff_reg_kind_chk check (reg_kind in ('REGISTERED','ON_CALL','REINFORCE','ROTATION'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'bhyt_kcb_staff_reg_complete_chk') then
    alter table public.bhyt_kcb_staff_registrations add constraint bhyt_kcb_staff_reg_complete_chk check (list_completeness in ('FULL','PARTIAL','UNKNOWN'));
  end if;
end $$;
comment on column public.bhyt_kcb_staff_registrations.reg_kind is 'REGISTERED | ON_CALL (trực) | REINFORCE (tăng cường) | ROTATION (luân chuyển) — do bệnh viện khai.';
comment on column public.bhyt_kcb_staff_registrations.list_completeness is 'FULL = danh sách đầy đủ nhân sự cơ sở; PARTIAL/UNKNOWN = không được kết luận "chưa đăng ký".';
