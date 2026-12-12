-- Danh mục VTYT trúng thầu của cơ sở: bảng riêng theo tổ chức, mỗi dòng giữ mã cơ sở KCB (ma_cskcb) của chính nó.
-- Thay cho cách lưu tạm VTYT_TENDER trong bhyt_reference_items (migration 20261212000003; chưa có dòng nào được nạp) để chỉ còn một nguồn sự thật.
-- Không viết cứng theo bệnh viện/tỉnh/năm: mã cơ sở, hiệu lực thầu, giá đều là dữ liệu của tổ chức.
create table if not exists public.bhyt_vtyt_catalog (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  ma_cskcb text,
  ma_cskcb_nguon text,                 -- mã cơ sở ghi trong file gốc nếu đã được chuẩn hóa (lệch 1 ký tự so với mã chiếm đa số)
  ma_vat_tu text not null,
  nhom_vat_tu text,                    -- 10 ký tự đầu của ma_vat_tu
  ten_nhom_vat_tu text,                -- tên nhóm dạng chữ trong file (nếu có)
  ten_vat_tu text,
  ma_hieu text,                        -- nguyên văn, có thể gồm nhiều mã xuống dòng; không tách thành nhiều dòng
  quy_cach text,
  hang_sx text,
  nuoc_sx text,
  don_vi_tinh text,
  don_gia numeric,                     -- giá trúng thầu
  don_gia_bh numeric,                  -- mức BHYT thanh toán thực tế
  tyle_tt_bh numeric,
  nha_thau text,
  tt_thau text,                        -- nguyên văn
  so_qd_thau text,                     -- tách từ tt_thau
  tu_ngay date,
  den_ngay date,
  dvkt_codes text[] not null default '{}',
  quy_dinh_thanh_toan text,            -- nguyên văn; NULL nếu nguồn là 0/0.0/trống
  is_expired boolean not null default false,  -- ảnh chụp lúc nhập; giao diện luôn tính lại theo ngày
  source_file text,
  imported_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists bhyt_vtyt_catalog_uidx on public.bhyt_vtyt_catalog
  (organization_id, coalesce(ma_cskcb, ''), lower(ma_vat_tu), coalesce(ma_hieu, ''), coalesce(tu_ngay, date '0001-01-01'), coalesce(so_qd_thau, ''));
create index if not exists bhyt_vtyt_catalog_code_idx on public.bhyt_vtyt_catalog (organization_id, lower(ma_vat_tu));
alter table public.bhyt_vtyt_catalog enable row level security;
drop policy if exists qlcl_authenticated_select on public.bhyt_vtyt_catalog;
create policy qlcl_authenticated_select on public.bhyt_vtyt_catalog for select to authenticated
using (organization_id = (select organization_id from public.profiles where user_id = auth.uid()));

-- Gỡ kind tạm VTYT_TENDER khỏi bảng tham chiếu chung (phải còn 0 dòng, nếu không migration dừng để không mất dữ liệu).
do $$ begin
  if exists (select 1 from public.bhyt_reference_items where kind = 'VTYT_TENDER') then
    raise exception 'Còn dòng VTYT_TENDER trong bhyt_reference_items; chuyển sang bhyt_vtyt_catalog trước khi gỡ kind này.';
  end if;
end $$;
alter table public.bhyt_reference_items drop constraint if exists bhyt_reference_items_kind_check;
alter table public.bhyt_reference_items add constraint bhyt_reference_items_kind_check
  check (kind in ('HOSPITAL_PROFILE','DRUG_CATALOG','VTYT_CATALOG','EQUIPMENT','FILM_STOCK','STAFF_OTHER_SITE','NO_ANESTHESIA_PRICE','ANESTHESIA_GT_TWIN'));
