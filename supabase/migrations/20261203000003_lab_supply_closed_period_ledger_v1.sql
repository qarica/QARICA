-- Kho hóa chất/VTYT XN: (1) kỳ chốt có NGÀY BẮT ĐẦU, (2) đưa phiếu nhập từ 2 file Excel về ĐÚNG kỳ 26/10–25/11/2026.
--
-- Sự cố: 2 file Excel (hóa chất T10, vật tư T11) là sổ của kỳ 26/10–25/11/2026, đã chốt ngày 25/11. Phiếu tổng hợp được nhập
-- trước đó mang ngày 30/09, 31/10 và 27/11 (27/11 là SAU ngày chốt) nên báo cáo Nhập–Xuất–Tồn của kỳ lệch:
-- tồn đầu vật tư bị tính là "nhập", nhập/xuất vật tư tháng 11 nằm ngoài kỳ.
-- Chuẩn hóa: tồn đầu kỳ = ngày 25/10/2026 (cuối kỳ trước), phát sinh tổng hợp cả kỳ = ngày 25/11/2026 (cuối kỳ).
--
-- Sổ vốn bất biến (trigger *_immutable). Đây là sửa DỮ LIỆU NHẬP TỪ EXCEL một lần: tắt trigger trong đúng giao dịch này rồi bật lại,
-- chỉ đổi movement_date (số lượng, lô, vật tư giữ nguyên), lưu ngày cũ của từng phiếu vào audit_logs.old_value để đối chiếu/khôi phục.
-- Môi trường không có kỳ chốt 25/11/2026 hoặc không có các phiếu này: không làm gì.

alter table public.lab_supply_period_closings add column if not exists period_start date;
alter table public.lab_supply_period_closings drop constraint if exists lab_supply_period_closings_start_check;
alter table public.lab_supply_period_closings add constraint lab_supply_period_closings_start_check
  check (period_start is null or period_start <= period_end);

-- Chốt kỳ nhận thêm ngày bắt đầu (tùy chọn). Không nhập: kỳ bắt đầu sau ngày chốt trước; kỳ đầu tiên để trống = "từ đầu sổ".
drop function if exists public.qlcl_lab_supply_close_period_v1(uuid, uuid, date, text);
create or replace function public.qlcl_lab_supply_close_period_v1(
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_period_end date,
  p_note text,
  p_period_start date default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_org uuid;
  v_actor_active boolean;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_last date;
  v_start date;
  v_id uuid;
begin
  if p_organization_id is null or p_actor_user_id is null or p_period_end is null then raise exception 'Thiếu tham số chốt kỳ'; end if;
  select organization_id, is_active into v_actor_org, v_actor_active from public.profiles where user_id = p_actor_user_id;
  if v_actor_org is null or not coalesce(v_actor_active, false) or v_actor_org <> p_organization_id then
    raise exception 'Người thực hiện không thuộc tổ chức hoặc đã bị khóa';
  end if;

  perform pg_advisory_xact_lock(hashtext('lab_supply:' || p_organization_id::text));

  if p_period_end > v_today then raise exception 'Không chốt kỳ ở tương lai'; end if;
  select max(period_end) into v_last from public.lab_supply_period_closings where organization_id = p_organization_id;
  if v_last is not null and p_period_end <= v_last then
    raise exception 'Ngày chốt phải sau kỳ đã chốt gần nhất (%)', v_last;
  end if;
  if v_last is not null then
    v_start := v_last + 1; -- kỳ nối liền kỳ trước, không cho khoảng trống/chồng lấn
  else
    v_start := p_period_start;
    if v_start is not null and v_start > p_period_end then raise exception 'Ngày bắt đầu kỳ phải trước hoặc bằng ngày chốt'; end if;
  end if;

  insert into public.lab_supply_period_closings(organization_id, period_start, period_end, note, created_by)
  values (p_organization_id, v_start, p_period_end, nullif(btrim(coalesce(p_note, '')), ''), p_actor_user_id)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'closing_id', v_id, 'period_start', v_start, 'period_end', p_period_end);
end;
$$;

revoke execute on function public.qlcl_lab_supply_close_period_v1(uuid, uuid, date, text, date) from public, anon, authenticated;
grant execute on function public.qlcl_lab_supply_close_period_v1(uuid, uuid, date, text, date) to service_role;

-- Sửa ngày phiếu nhập từ Excel + gán ngày bắt đầu cho kỳ đã chốt 25/11/2026.
do $$
declare
  v_org uuid;
  v_changed jsonb;
  v_n int;
begin
  select organization_id into v_org from public.lab_supply_period_closings where period_end = date '2026-11-25' limit 1;
  if v_org is null then return; end if;

  create temp table _lab_redate on commit drop as
  select m.id, m.movement_date as old_date,
         case when m.reference_no in ('TON-DAU-T10-2026', 'TON-DAU-T11-2026') then date '2026-10-25' else date '2026-11-25' end as new_date
  from public.lab_supply_movements m
  where m.organization_id = v_org
    and m.reference_no in ('TON-DAU-T10-2026', 'TON-DAU-T11-2026',
                           'NHAP-TONG-T10-2026', 'XUAT-TONG-T10-2026', 'CHENH-LECH-T10-2026', 'XUAT-AM-T10-2026',
                           'NHAP-TONG-T11-2026', 'XUAT-TONG-T11-2026');
  delete from _lab_redate where old_date = new_date;
  select count(*) into v_n from _lab_redate;

  if v_n > 0 then
    select jsonb_agg(jsonb_build_object('id', id, 'old_date', old_date, 'new_date', new_date)) into v_changed from _lab_redate;
    insert into public.audit_logs(actor_user_id, table_name, row_id, action_type, old_value, new_value, reason, request_meta)
    values (null, 'lab_supply_movements', null, 'LAB_SUPPLY_IMPORT_REDATE', v_changed,
            jsonb_build_object('count', v_n, 'opening_date', '2026-10-25', 'period_total_date', '2026-11-25'),
            'Chuẩn hóa ngày phiếu nhập từ 2 file Excel về kỳ 26/10–25/11/2026 (tồn đầu 25/10, phát sinh cả kỳ 25/11); chỉ đổi ngày, số lượng giữ nguyên.',
            jsonb_build_object('source', 'migration'));

    alter table public.lab_supply_movements disable trigger lab_supply_movements_immutable;
    update public.lab_supply_movements m set movement_date = r.new_date from _lab_redate r where r.id = m.id;
    alter table public.lab_supply_movements enable trigger lab_supply_movements_immutable;
  end if;

  if exists (select 1 from public.lab_supply_period_closings where organization_id = v_org and period_end = date '2026-11-25' and period_start is null) then
    alter table public.lab_supply_period_closings disable trigger lab_supply_closings_immutable;
    update public.lab_supply_period_closings set period_start = date '2026-10-26' where organization_id = v_org and period_end = date '2026-11-25' and period_start is null;
    alter table public.lab_supply_period_closings enable trigger lab_supply_closings_immutable;
    insert into public.audit_logs(actor_user_id, table_name, row_id, action_type, new_value, reason, request_meta)
    values (null, 'lab_supply_period_closings', null, 'LAB_SUPPLY_CLOSING_START_SET', jsonb_build_object('period_start', '2026-10-26', 'period_end', '2026-11-25'),
            'Gán ngày bắt đầu 26/10/2026 cho kỳ đã chốt đến 25/11/2026 theo quy ước kỳ của kho.', jsonb_build_object('source', 'migration'));
  end if;
end $$;
