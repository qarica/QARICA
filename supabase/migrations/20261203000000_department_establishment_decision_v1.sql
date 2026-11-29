-- Sơ đồ tổ chức: ghi Quyết định thành lập của từng khoa/phòng (số QĐ, ngày ký, cơ quan ban hành, ghi chú).
-- Field cấu hình chung cho mọi tổ chức (nhập ở trang Khoa/Phòng), không hard-code văn bản của 1 bệnh viện.
alter table public.departments
  add column if not exists establishment_decision_no text,
  add column if not exists establishment_decision_date date,
  add column if not exists establishment_issuer text,
  add column if not exists establishment_note text;
