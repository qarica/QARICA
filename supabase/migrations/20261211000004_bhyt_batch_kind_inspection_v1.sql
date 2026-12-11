-- Thêm loại lô "Thanh tra" (BHXH thành phố thanh tra riêng, ngoài giám định quý và giám định chuyên đề).
alter table public.bhyt_import_batches drop constraint if exists bhyt_import_batches_kind_check;
alter table public.bhyt_import_batches add constraint bhyt_import_batches_kind_check
  check (kind in ('SELF_CHECK','TOPIC','QUARTERLY','INSPECTION','OTHER'));
