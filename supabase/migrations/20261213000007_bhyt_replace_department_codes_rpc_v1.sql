-- Thay toàn bộ mã khoa HIS của MỘT tổ chức trong một giao dịch (xóa + chèn nguyên tử). Chỉ ghi vào bảng bhyt_department_codes.
-- Hàm plpgsql chạy trong một giao dịch: chèn lỗi → toàn bộ xóa được hoàn tác, cấu hình cũ giữ nguyên.
-- CHƯA áp lên production trong phiên phát triển; route có phương án dự phòng khi hàm chưa tồn tại.
create or replace function public.bhyt_replace_department_codes(p_org uuid, p_items jsonb)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare n integer; cols text; vals text;
begin
  if p_org is null then raise exception 'organization_id is required'; end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' then raise exception 'p_items must be a json array'; end if;
  -- mọi cột của bảng trừ khóa/ngày tạo (có giá trị mặc định) và tổ chức (luôn lấy từ p_org, không tin dữ liệu gửi lên)
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position),
         string_agg(case when column_default is not null then format('coalesce(%I, %s)', column_name, column_default) else quote_ident(column_name) end, ', ' order by ordinal_position)
    into cols, vals
    from information_schema.columns
   where table_schema = 'public' and table_name = 'bhyt_department_codes' and column_name not in ('id', 'created_at', 'organization_id');
  delete from public.bhyt_department_codes where organization_id = p_org;
  execute format(
    'insert into public.bhyt_department_codes (organization_id, %s) select $1, %s from jsonb_populate_recordset(null::public.bhyt_department_codes, $2)', cols, vals)
    using p_org, coalesce(p_items, '[]'::jsonb);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.bhyt_replace_department_codes(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.bhyt_replace_department_codes(uuid, jsonb) to service_role;
