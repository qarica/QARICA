-- Chấm đúng Bộ tiêu chí chất lượng bệnh viện Việt Nam (QĐ 6858/QĐ-BYT, phiên bản 2.0) cho cả hai bộ trong QARICA.
-- 1) Mục 10.2–10.3: điểm tiêu chí chương C3 và C5 nhân hệ số 2 khi tính điểm trung bình chung.
--    Bộ 83TC-BYT đã có score_weight = 2; bộ BV2.0-2026 còn 1 -> sửa về 2.
-- 2) Mục 9.3: mức của tiêu chí suy ra theo bậc thang từ tiểu mục. Bộ 83TC-BYT chỉ có tên tiêu chí nên được chép
--    tiểu mục đang dùng của BV2.0-2026 (cùng mã tiêu chí) và chuyển sang LADDER_1_5. Tiêu chí không có tiểu mục
--    (C4.5, C4.6, C5.1, không chấm theo QĐ 3652/QĐ-BYT) vẫn nhập mức tay; đợt cũ chỉ có điểm tiêu chí vẫn đọc được.
-- Sao lưu dòng cũ vào audit_logs trước khi đổi. Chỉ thêm và cập nhật, không xoá dữ liệu.

insert into public.audit_logs(actor_user_id, record_id, table_name, row_id, action_type, old_value, new_value, reason, request_meta)
select null, null, 'criteria_sets', s.id, 'CRITERIA_SCORING_FIX_BACKUP', to_jsonb(s), null,
       'Sao lưu trước khi chuyển 83TC-BYT sang chấm bậc thang theo QĐ 6858',
       jsonb_build_object('source', 'claude-scoring-fix-20261216')
from public.criteria_sets s
where s.code = '83TC-BYT' and s.scoring_model = 'SCORE';

insert into public.audit_logs(actor_user_id, record_id, table_name, row_id, action_type, old_value, new_value, reason, request_meta)
select null, null, 'criteria_items', ci.id, 'CRITERIA_SCORING_FIX_BACKUP', to_jsonb(ci), null,
       'Sao lưu trước khi đặt hệ số 2 cho chương C3, C5 theo QĐ 6858 mục 10.2',
       jsonb_build_object('source', 'claude-scoring-fix-20261216')
from public.criteria_items ci
join public.criteria_set_versions v on v.id = ci.criteria_version_id
join public.criteria_sets s on s.id = v.criteria_set_id
where s.code = 'BV2.0-2026' and ci.parent_criteria_item_id is null
  and ci.chapter_code in ('C3', 'C5') and coalesce(ci.score_weight, 1) <> 2;

update public.criteria_items ci
set score_weight = 2, updated_at = now()
from public.criteria_set_versions v, public.criteria_sets s
where v.id = ci.criteria_version_id and s.id = v.criteria_set_id
  and s.code = 'BV2.0-2026' and ci.parent_criteria_item_id is null
  and ci.chapter_code in ('C3', 'C5') and coalesce(ci.score_weight, 1) <> 2;

insert into public.criteria_items(
  criteria_version_id, code, title, description, sequence_no, chapter_code, chapter_name, score_weight,
  is_core, is_mandatory, max_score, parent_criteria_item_id, item_type, is_active,
  owner_department_id, support_department_ids, maturity_level, item_no, standard_code, standard_name,
  part_name, group_name, assessment_method, evidence_hint, update_flag, source_page, level_descriptions, is_bonus)
select p83.criteria_version_id, src.code, src.title, src.description, src.sequence_no, p83.chapter_code, p83.chapter_name, 1,
       src.is_core, src.is_mandatory, src.max_score, p83.id, 'SUBITEM', true,
       coalesce(src.owner_department_id, p83.owner_department_id), src.support_department_ids, src.maturity_level, src.item_no,
       p83.code, p83.title, src.part_name, src.group_name, src.assessment_method, src.evidence_hint,
       src.update_flag, src.source_page, src.level_descriptions, false
from public.criteria_items src
join public.criteria_items bp on bp.id = src.parent_criteria_item_id
join public.criteria_set_versions bv on bv.id = src.criteria_version_id
join public.criteria_sets bs on bs.id = bv.criteria_set_id and bs.code = 'BV2.0-2026'
join public.criteria_set_versions v83 on true
join public.criteria_sets s83 on s83.id = v83.criteria_set_id and s83.code = '83TC-BYT'
join public.criteria_items p83 on p83.criteria_version_id = v83.id and p83.parent_criteria_item_id is null and p83.code = bp.code
where src.item_type = 'SUBITEM' and src.is_active
  and not exists (select 1 from public.criteria_items x where x.criteria_version_id = v83.id and x.code = src.code);

update public.criteria_sets
set scoring_model = 'LADDER_1_5', updated_at = now()
where code = '83TC-BYT' and scoring_model = 'SCORE';
