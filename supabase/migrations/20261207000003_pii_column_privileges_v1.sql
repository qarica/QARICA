-- Bảo vệ dữ liệu cá nhân nhạy cảm (NĐ 13/2023/NĐ-CP): trước đây mọi tài khoản đã đăng nhập cùng tổ chức đều đọc thẳng được
-- họ tên/ngày sinh/mã người bệnh, CCCD/SĐT bác sĩ... qua API dữ liệu, bỏ qua kiểm quyền ở giao diện.
-- Thu hồi quyền đọc các cột cá nhân khỏi vai trò authenticated/anon; chỉ máy chủ (service_role, sau khi kiểm quyền) đọc được.
-- CHỈ ÁP SAU KHI code mới (đọc các cột này bằng service_role) đã được deploy.

revoke select on public.incident_reports from authenticated, anon;
grant select (id, incident_id, report_type, reporter_user_id, reporter_department_id, reporter_department_name_snapshot, reporter_identity_confidential,
  incident_location_department_id, occurred_at, detected_at, initial_description, initial_harm_assessment, initial_response_description,
  mandatory_report_flag, created_at, patient_department_id, incident_subject_type, incident_location_type, initial_solution_proposal,
  notified_treating_responsible, documented_in_medical_record, notified_family_guardian, notified_patient, initial_occurrence_classification,
  reporter_role_type, submitted_to_qlcl_at)
  on public.incident_reports to authenticated;

revoke select on public.infection_control_cases from authenticated, anon;
grant select (id, organization_id, department_id, detected_date, infection_site, pathogen, related_procedure, status, notes, created_by, created_at, updated_at)
  on public.infection_control_cases to authenticated;

revoke select on public.practitioner_credentials from authenticated, anon;
grant select (id, organization_id, department_id, full_name, gender, license_type, license_number, license_issued_at, license_issued_by,
  professional_title, display_title, scope_of_practice, proposed_technique, registration_date, decision_no, decision_signed_at, decision_signed_by,
  decision_status, practice_status_note, license_expiry_date, notes, created_by, created_at, updated_at, decision_file_path, decision_file_name,
  decision_verified_at, decision_verified_by, updated_by, practice_profession, practice_specialties)
  on public.practitioner_credentials to authenticated;
