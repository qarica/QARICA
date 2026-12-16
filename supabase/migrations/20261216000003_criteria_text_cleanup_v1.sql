-- Bộ 83TC-BYT và BV2.0-2026: tên tiểu mục còn dính chữ "đã cập nhật" / "⏳ chờ quyết định" ở cuối, lấy từ
-- cột ghi chú của file nguồn. Dấu cập nhật đã nằm ở cột update_flag nên chỉ bỏ phần chữ thừa trong tên.
-- Sao lưu dòng cũ vào audit_logs trước khi đổi. Chỉ cập nhật tên, không xoá dữ liệu.

insert into public.audit_logs(actor_user_id, record_id, table_name, row_id, action_type, old_value, new_value, reason, request_meta)
select null, null, 'criteria_items', ci.id, 'CRITERIA_TEXT_CLEANUP_BACKUP', to_jsonb(ci), null,
       'Sao lưu trước khi bỏ chữ "đã cập nhật"/"chờ quyết định" khỏi tên tiểu mục (dấu cập nhật giữ ở update_flag)',
       jsonb_build_object('source', 'claude-criteria-text-cleanup-20261216')
from public.criteria_items ci
join public.criteria_set_versions v on v.id = ci.criteria_version_id
join public.criteria_sets s on s.id = v.criteria_set_id
where s.code in ('83TC-BYT', 'BV2.0-2026')
  and ci.title ~ '(đã cập nhật|chờ quyết định)\s*$';

update public.criteria_items ci
set title = btrim(regexp_replace(ci.title, '\s*(đã cập nhật)?\s*(⏳)?\s*(chờ quyết định)?\s*$', '')),
    updated_at = now()
from public.criteria_set_versions v, public.criteria_sets s
where v.id = ci.criteria_version_id and s.id = v.criteria_set_id
  and s.code in ('83TC-BYT', 'BV2.0-2026')
  and ci.title ~ '(đã cập nhật|chờ quyết định)\s*$';
