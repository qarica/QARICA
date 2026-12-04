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

-- (Phần sửa dữ liệu một lần của QARICA không áp dụng cho Kho độc lập: dữ liệu được chuyển sang đã ở trạng thái đã sửa.)
