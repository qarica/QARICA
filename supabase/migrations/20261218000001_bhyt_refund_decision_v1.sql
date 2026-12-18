-- Luồng xuất toán mới (18/12/2026): giải trình làm ở file Excel bên ngoài; trên phần mềm mỗi dòng có phát hiện chỉ chọn
-- "Đồng ý xuất toán" / "Không đồng ý xuất toán", rồi khi BHXH đã chốt thì duyệt cả lô để chốt tiền xuất toán.
-- Chỉ THÊM cột mới, không đổi hay xóa dữ liệu có sẵn.

alter table public.bhyt_review_findings
  add column if not exists refund_decision text check (refund_decision in ('AGREE', 'DISAGREE')),
  add column if not exists refund_decided_by uuid references auth.users(id),
  add column if not exists refund_decided_at timestamptz,
  -- Tiền của DÒNG chi phí trong file (cột tiền xuất toán/BHYT từ chối nếu có, không thì THANH_TIEN_BH, không thì đơn giá × số lượng):
  -- tiền xuất toán khi đồng ý, không phụ thuộc quy tắc nào bắt dòng đó.
  add column if not exists line_amount numeric;

alter table public.bhyt_import_batches
  add column if not exists refund_approved_at timestamptz,
  add column if not exists refund_approved_by uuid references auth.users(id),
  add column if not exists refund_approved_amount numeric,
  add column if not exists refund_approved_lines integer;
