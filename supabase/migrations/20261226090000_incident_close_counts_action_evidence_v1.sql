-- Sự cố: minh chứng đã nộp ở các việc khắc phục liên kết (record_links HAS_ACTION) cũng được tính
-- khi đóng sự cố. Trước đây chỉ đếm minh chứng nộp thẳng vào hồ sơ sự cố, nên sự cố báo
-- "chưa có minh chứng" dù mọi việc khắc phục đã có minh chứng và đã xác minh đạt.
-- Hoàn tác: chạy lại hàm qlcl_close_incident_v1 trong 20260922165000_incident_rca_rpc_lineage_v1.sql.
do $$
declare
  v_def text;
  v_old text := 'select count(*) into v_evidence from evidence_links where record_id=p_incident_record_id;';
  v_new text := E'select count(*) into v_evidence from evidence_links el\n  where el.record_id=p_incident_record_id\n     or el.record_id in (select rl.target_record_id from record_links rl where rl.source_record_id=p_incident_record_id and rl.relation_type=''HAS_ACTION'');';
begin
  v_def := pg_get_functiondef('public.qlcl_close_incident_v1(uuid,uuid,text)'::regprocedure);
  if position(v_new in v_def) > 0 then
    return;
  end if;
  if position(v_old in v_def) = 0 then
    raise exception 'qlcl_close_incident_v1: không tìm thấy đoạn đếm minh chứng cần thay';
  end if;
  execute replace(v_def, v_old, v_new);
end $$;

revoke execute on function public.qlcl_close_incident_v1(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.qlcl_close_incident_v1(uuid,uuid,text) to postgres, service_role;
