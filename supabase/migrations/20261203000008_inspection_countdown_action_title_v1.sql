-- qlcl_generate_inspection_countdown_v1 ghi public.actions mà thiếu cột title (NOT NULL) → lỗi 409
-- "Không thể tạo countdown tiếp đoàn". Thêm cột title (cùng nội dung với description).
do $$
declare v_def text; v_new text;
begin
  select pg_get_functiondef(p.oid) into v_def
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='qlcl_generate_inspection_countdown_v1';
  if v_def is null then raise exception 'Không có hàm đếm ngược'; end if;
  if v_def !~ 'insert into actions\(\s*record_id, title,' then
    v_new := regexp_replace(v_def, 'insert into actions\(\s*record_id, description,', 'insert into actions(record_id, title, description,');
    v_def := v_new;
  end if;
  if (length(v_def) - length(replace(v_def, '''Mốc ''', ''))) / length('''Mốc ''') < 2 then
    v_new := regexp_replace(v_def, '(v_action_record_id,\s*)(''Mốc '' \|\| case.*?v_record\.title),', E'\\1\\2,\n      \\2,');
    if v_new = v_def then raise exception 'Không nhân đôi được biểu thức title'; end if;
    v_def := v_new;
  end if;
  execute v_def;
end $$;
