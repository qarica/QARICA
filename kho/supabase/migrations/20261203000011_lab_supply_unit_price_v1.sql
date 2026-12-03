-- Kho xét nghiệm: bổ sung đơn giá (VNĐ / đơn vị tính) cho vật tư; thành tiền = số lượng × đơn giá hiện hành.
-- Sổ kho (lab_supply_movements) vẫn bất biến; đơn giá chỉ là thuộc tính danh mục, mọi thay đổi được ghi audit.
alter table public.lab_supply_items
  add column if not exists unit_price numeric(18,2) null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'lab_supply_items_unit_price_nonneg') then
    alter table public.lab_supply_items add constraint lab_supply_items_unit_price_nonneg check (unit_price is null or unit_price >= 0);
  end if;
end $$;
comment on column public.lab_supply_items.unit_price is 'Đơn giá VNĐ trên 1 đơn vị tính (unit). Thành tiền = quantity × unit_price.';
