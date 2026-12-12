-- Danh mục VTYT trúng thầu của cơ sở (đơn giá thầu, đơn giá BHYT, nhà thầu, hiệu lực thầu, DVKT liên quan, quy định thanh toán).
-- Dùng chung bảng dữ liệu tham chiếu của tổ chức (bhyt_reference_items): một nguồn sự thật, cùng quyền, nhập file, xem trước, nhật ký.
-- Kind riêng VTYT_TENDER (không dùng VTYT_CATALOG) vì danh mục thầu chỉ gồm một phần VTYT của cơ sở:
-- nếu nạp vào VTYT_CATALOG, quy tắc REF_VTYT_NOT_IN_CATALOG sẽ cảnh báo sai mọi VTYT không có trong file thầu.
alter table public.bhyt_reference_items drop constraint if exists bhyt_reference_items_kind_check;
alter table public.bhyt_reference_items add constraint bhyt_reference_items_kind_check
  check (kind in ('HOSPITAL_PROFILE','DRUG_CATALOG','VTYT_CATALOG','VTYT_TENDER','EQUIPMENT','FILM_STOCK','STAFF_OTHER_SITE','NO_ANESTHESIA_PRICE','ANESTHESIA_GT_TWIN'));

-- Loại chi phí của từng ca (thuốc / dịch vụ kỹ thuật / vật tư y tế / khác), tự nhận ở cấp dòng khi nhập file.
-- Để trống thì dashboard dùng "Loại chi phí" mặc định đã chọn cho cả lô (bhyt_import_batches.object_type).
alter table public.bhyt_review_findings add column if not exists cost_type text;
alter table public.bhyt_review_findings drop constraint if exists bhyt_review_findings_cost_type_check;
alter table public.bhyt_review_findings add constraint bhyt_review_findings_cost_type_check
  check (cost_type is null or cost_type in ('DRUG','TECHNIQUE','SUPPLY','OTHER'));
