# Kiểm toán tích hợp #876 — một đầu vào, một engine, một kết quả

## 26 chuyên đề ứng viên
- Số đúng là **26** (đếm trực tiếp trong `candidates` của `src/lib/bhyt-manual-topics.ts`; khóa bằng test `bhyt-topic-candidate-rules.test.ts`). Lần báo cáo trước ghi 25 là **sai** do đếm bằng regex bỏ sót một dòng; không có chuyên đề nào bị loại, hợp nhất hay thay thế kể từ khi tạo (commit 53c72a83).
- Id: 3.8, 3.9, 3.10, 3.11, 3.13, 3.37, 3.48, 3.57, 3.58, 3.97, 4.2, 4.5, 4.6, 4.8, 5.30, 5.33, 6.31, 6.36, 6.43, 6.76, 7.70, 7.72, 8.1, 9.25, 9.46, T78:43.

## Cách tích hợp (PR này)
- `matchTopicCandidates()` là hàm khớp duy nhất; `manualTopics()` (thống kê cũ) và engine cùng dùng nó → không có hai bản logic.
- `runTopicCandidateChecks()` chạy trong `import/route.ts` sau mọi engine; mã quy tắc `TOPIC_CANDIDATE_REVIEW` (LOW, không số tiền, có trong catalog/meta/ma trận nghiệm thu/giải thích). Kết quả đi qua cùng đường `applyRuleSettings` → lưu `bhyt_review_findings` theo lô (`batch_id`, `line_id`) → tra cứu như mọi phát hiện khác.
- Khử trùng: (1) một dòng chỉ nhận MỘT phát hiện chuyên đề (gộp nhiều chuyên đề vào mô tả); (2) bỏ nếu quy tắc khác đã phát hiện trên cùng dòng (cùng `line_id`, hoặc cùng ca + mã dịch vụ + ngày y lệnh). Số tiền = null nên không có cộng trùng tiền.
- Chồng nghĩa đã biết: 3.57/3.58 với `ENT_ENDOSCOPY_WITH_EAR_WAX` (bhyt-notice-rules), 3.13 với kiểm tra ngoại trú trong bhyt-inpatient-rules, 3.48 với nhóm nội soi — được xử lý bằng khử trùng theo dòng ở trên (test).
- Giao diện: bỏ bảng "chuyên đề" chạy tại trình duyệt (trùng với kết quả máy chủ); không thêm nút/giao diện mới. `ManualTopics` (component cũ) không được dùng ở đâu.
- Dữ liệu định danh: phát hiện chỉ mang `case_ref`/`patient_code` như mọi phát hiện hiện hữu; không thêm họ tên/CCCD.

## 128 trường XML
- `supplemental` gồm 128 trường trên XML0–XML15 (chỉ đọc cột tiêu đề bảng XML, kiểm trống/độ dài/số/ngày tại trình duyệt).
- Đối chiếu với `bhyt-xml-standard.ts`, `bhyt-data-quality.ts`: chỉ **7/128** tên trường xuất hiện (cả 7 là `STT`, kiểm thứ tự); **121/128 không được engine kiểm** → đây là bổ sung, không trùng logic. 
- Quyết định: giữ kiểm tra 128 trường tại trình duyệt, vì các bảng này chứa họ tên, CCCD, mã BHXH, địa chỉ — không đưa lên máy chủ theo yêu cầu "không đưa dữ liệu định danh không cần thiết". Kết quả hiển thị trong cùng lần xem trước, không cộng vào số ca/tiền.
- Chưa làm: lưu số liệu tổng hợp (không giá trị) của 128 trường theo lô; cần quyết định thiết kế bảng/cột (không thêm migration trong đợt này).
