-- Thêm loại dữ liệu tham chiếu NO_ANESTHESIA_PRICE (phẫu thuật có giá gây mê nhưng chưa có giá gây tê theo bảng giá của tỉnh).
alter table public.bhyt_reference_items drop constraint if exists bhyt_reference_items_kind_check;
alter table public.bhyt_reference_items add constraint bhyt_reference_items_kind_check
  check (kind in ('HOSPITAL_PROFILE','DRUG_CATALOG','VTYT_CATALOG','EQUIPMENT','FILM_STOCK','STAFF_OTHER_SITE','NO_ANESTHESIA_PRICE'));
