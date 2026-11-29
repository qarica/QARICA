-- Dọn mặt hàng nhập thử trong Kho vật tư xét nghiệm (GÂTYA — "GĂNG TAY Y TẾ", lô "À", 3 phiếu ngày 27/11/2026) theo yêu cầu của chủ hệ thống.
-- Sổ kho vốn bất biến (trigger *_immutable). Đây là xóa DỮ LIỆU THỬ một lần, nên tắt trigger trong đúng giao dịch này rồi bật lại,
-- và lưu nguyên bản mặt hàng/lô/phiếu vào audit_logs.old_value để đối chiếu hoặc khôi phục. Chỉ xóa khi mặt hàng chưa có dòng kiểm kê.
-- Môi trường không có mặt hàng này: không làm gì.
do $$
declare
  v_ids uuid[];
  v_item uuid;
  v_backup jsonb;
begin
  select coalesce(array_agg(i.id), '{}') into v_ids
  from public.lab_supply_items i
  where i.code = 'GÂTYA' and i.name = 'GĂNG TAY Y TẾ' and i.category = 'CONSUMABLE'
    and not exists (
      select 1 from public.lab_supply_stocktake_lines s join public.lab_supply_lots l on l.id = s.lot_id where l.item_id = i.id
    );
  if coalesce(array_length(v_ids, 1), 0) = 0 then return; end if;

  foreach v_item in array v_ids loop
    v_backup := jsonb_build_object(
      'item', (select to_jsonb(x) from public.lab_supply_items x where x.id = v_item),
      'lots', (select coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb) from public.lab_supply_lots l where l.item_id = v_item),
      'movements', (select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb) from public.lab_supply_movements m where m.item_id = v_item)
    );
    insert into public.audit_logs(actor_user_id, table_name, row_id, action_type, old_value, reason, request_meta)
    values (null, 'lab_supply_items', v_item, 'LAB_SUPPLY_TEST_ITEM_DELETE', v_backup,
      'Xóa mặt hàng nhập thử GÂTYA (1 lô, 3 phiếu) theo yêu cầu chủ hệ thống; bản sao nằm trong old_value.',
      jsonb_build_object('source', 'migration'));
  end loop;

  alter table public.lab_supply_movements disable trigger lab_supply_movements_immutable;
  alter table public.lab_supply_lots disable trigger lab_supply_lots_guard;
  delete from public.lab_supply_movements where item_id = any(v_ids);
  delete from public.lab_supply_lots where item_id = any(v_ids);
  delete from public.lab_supply_items where id = any(v_ids);
  alter table public.lab_supply_movements enable trigger lab_supply_movements_immutable;
  alter table public.lab_supply_lots enable trigger lab_supply_lots_guard;
end $$;
