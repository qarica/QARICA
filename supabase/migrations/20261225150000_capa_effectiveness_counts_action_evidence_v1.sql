-- CAPA: minh chứng đã nộp ở các việc khắc phục/phòng ngừa liên kết cũng được tính
-- khi chuyển sang đánh giá hiệu lực (trước đây chỉ đếm minh chứng nộp thẳng vào hồ sơ CAPA,
-- nên CAPA báo "Thiếu minh chứng" dù mọi việc khắc phục đã có minh chứng và đã xác minh đạt).
-- Hoàn tác: chạy lại phần hàm trong 20260923114500_capa_effectiveness_atomic_v1.sql.
do $$
declare
  v_def text;
  v_old text := E'select count(*) into v_evidence\n  from public.evidence_links\n  where record_id=p_capa_record_id;';
  v_new text := E'select count(*) into v_evidence\n  from public.evidence_links el\n  where el.record_id=p_capa_record_id\n     or el.record_id in (\n       select a.record_id\n       from public.capa_action_links cal\n       join public.actions a on a.id=cal.action_id\n       where cal.capa_id=v_capa.id\n     );';
begin
  v_def := pg_get_functiondef('public.qlcl_request_capa_effectiveness_v1(uuid,uuid)'::regprocedure);
  if position(v_new in v_def) > 0 then
    return;
  end if;
  if position(v_old in v_def) = 0 then
    raise exception 'qlcl_request_capa_effectiveness_v1: không tìm thấy đoạn đếm minh chứng cần thay';
  end if;
  execute replace(v_def, v_old, v_new);
end $$;

revoke all on function public.qlcl_request_capa_effectiveness_v1(uuid,uuid)
  from public,anon,authenticated;
grant execute on function public.qlcl_request_capa_effectiveness_v1(uuid,uuid)
  to service_role;
