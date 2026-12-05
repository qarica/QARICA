-- 1) Gộp lỗi lặp: cùng khoa + cùng tiêu chí đang có lỗi mở thì không tạo lỗi trùng, chỉ tăng số lần lặp.
alter table public.hsba_audit_findings
  add column if not exists recurrence_count integer not null default 1,
  add column if not exists last_recurred_at timestamptz;

-- 2) Nhắc rà lại bảng kiểm khi văn bản Thư viện lên bản mới: lưu nhãn bản văn bản tại lúc gắn / lúc rà lại gần nhất.
alter table public.hsba_checklist_templates
  add column if not exists linked_document_version_label text;
