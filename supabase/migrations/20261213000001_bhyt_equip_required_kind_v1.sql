-- Thêm loại dữ liệu tham chiếu EQUIP_REQUIRED: danh sách DVKT bắt buộc gửi kèm mã máy (theo tổ chức, có hiệu lực từ/đến).
-- Dùng chung bảng bhyt_reference_items (một nguồn sự thật: cùng RLS, nhập file xem trước, nhật ký). Chỉ mở rộng check kind, không đổi dữ liệu.
alter table public.bhyt_reference_items drop constraint if exists bhyt_reference_items_kind_check;
alter table public.bhyt_reference_items add constraint bhyt_reference_items_kind_check
  check (kind in ('HOSPITAL_PROFILE','DRUG_CATALOG','VTYT_CATALOG','EQUIPMENT','FILM_STOCK','STAFF_OTHER_SITE','NO_ANESTHESIA_PRICE','ANESTHESIA_GT_TWIN','EQUIP_REQUIRED'));
