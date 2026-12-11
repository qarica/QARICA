-- Thêm loại dữ liệu tham chiếu ANESTHESIA_GT_TWIN: phẫu thuật có mã tương đương đuôi _GT (giá phương pháp gây tê, thấp hơn mã không GT là giá gây mê).
alter table public.bhyt_reference_items drop constraint if exists bhyt_reference_items_kind_check;
alter table public.bhyt_reference_items add constraint bhyt_reference_items_kind_check
  check (kind in ('HOSPITAL_PROFILE','DRUG_CATALOG','VTYT_CATALOG','EQUIPMENT','FILM_STOCK','STAFF_OTHER_SITE','NO_ANESTHESIA_PRICE','ANESTHESIA_GT_TWIN'));
