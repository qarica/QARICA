# Ma trận bao phủ nghiệp vụ P1 (14/12/2026)

**Phương pháp và giới hạn (trung thực):** cột "Có trong mã" chỉ là kết quả tìm theo từ khóa trong `src/lib/bhyt-*.ts` (loại test/dữ liệu sinh tự động). Đây là dấu vết có tồn tại logic liên quan, KHÔNG phải kết luận quy tắc đúng/đủ. Chưa có rà soát ngữ nghĩa từng quy tắc đối chiếu văn bản gốc. Mọi dòng bên dưới mặc định trạng thái **chưa nghiệm thu** cho tới khi có bản đối chiếu pháp lý.

| Chuyên đề | Có trong mã (từ khóa) | Nguồn pháp lý đã đọc | Trạng thái |
|---|---|---|---|
| Amoxicillin–clavulanate / amoxi–sulbactam | bhyt-lab-drug-rules | PL I TT 20/2022 (trích từ Drive của người dùng: "Amoxicilin + sulbactam tiêm: viêm tai giữa/viêm phổi cộng đồng") — bản trích thứ cấp, OCR | PARTIAL, cần đối chiếu |
| Famotidin | bhyt-lab-drug-rules | chưa đọc nguồn gốc | cần đối chiếu |
| Moxifloxacin | không thấy | PL I TT 20/2022 (trích): "cấp phát tại TYT theo HD lao" — điều kiện dạng cơ sở, không xác định được từ dữ liệu HIS | CHƯA CÓ / không đủ dữ liệu |
| Levofloxacin (tuổi) | bhyt-lab-drug-rules | như trên; điều kiện tuổi chưa có văn bản gốc | cần đối chiếu |
| Omeprazol–clopidogrel | không thấy (có `bhyt-drug-interaction-data`) | chưa đọc | CHƯA CÓ — chỉ cảnh báo chuyên môn nếu thêm |
| PPI (omeprazol, esomeprazol, pantoprazol, rabeprazol, lansoprazol) | — | PL I (trích): theo tờ HDSD/HDCĐ hoặc dự phòng loét do stress ở HSTC | không xác định tự động từ HIS; chỉ cảnh báo |
| Xét nghiệm gene (HER2/EGFR/KRAS/BRAF) | bhyt-dvkt-rules | chưa đọc chuyên đề gốc | cần đối chiếu |
| GPB / liên kết sinh thiết | bhyt-dvkt-rules | chưa đọc | cần đối chiếu |
| H. pylori | bhyt-lab-drug-rules | chưa đọc | cần đối chiếu |
| CT / MRI | bhyt-pttt-cdha-rules, bhyt-lab-drug-rules | chưa đọc | cần đối chiếu |
| Thở máy / oxy | bhyt-lab-drug-rules (OXYGEN_WITH_VENTILATOR) | chưa đọc | cần đối chiếu |
| Truyền hóa chất | bhyt-lab-drug-rules | chưa đọc | cần đối chiếu |
| PHCN | bhyt-exam-fee-rules (nhãn/meta) | chưa đọc | cần đối chiếu |
| HSTC/HSCC theo hạng | bhyt-bed-code, bhyt-dvkt-rules | chưa đọc | cần đối chiếu |
| Phaco | bhyt-dvkt-rules | chưa đọc | cần đối chiếu |
| YHCT ban ngày | bhyt-exam-fee-rules | PL YDCT trích từ Drive (thuốc có ĐK) — không liên quan ngày giường | cần đối chiếu |
| Ngày giường trước/sau PT | bhyt-inpatient-rules | chưa đọc | cần đối chiếu |
| Thuốc theo hạng bệnh viện (cefepim, meropenem, vancomycin… ĐB/I/II) | bhyt-drug-grade-data, REF_DRUG_WRONG_GRADE | PL I TT 20/2022 (trích Drive) khớp hướng dữ liệu hiện có | cần đối chiếu từng mã |

## Nguồn Drive đã xác định nhưng CHƯA đọc đủ (blocker = thời gian phiên, không phải quyền truy cập)
- "TH CHUYÊN ĐỀ GIÁM ĐỊNH BHYT. 450 … sổ tay bhyt" (id 1eep4yxgsZAbOxvz1GsMHItvfWv5ZPDXq)
- "TTH.TỔNG HỢP CÁC CHUYÊN ĐỀ BHYT (TÍNH ĐẾN THÁNG 2.2025)" (id 1GEPFjTm1zF8gn1W_8kxoh9bpnx6ts92x)
- "Tổng hợp chuyên đề xuất toán BHYT.Lớp T10.2024" (id 1uwpCYBCRy91mx3oZWM_sIoN-zadd1vj0, 9,8 MB)
- "Cài cảnh báo thuốc và ICD 10 - Thanh toán BHYT" (id 1evJt2HmYdNLcVBFm7jP94G7EXxlr4oHl)
- "DVKT - ICD 10 trong thanh toán BHYT" (id 1AZfBYKLrYPjsyrluKBcXB5-UoSGan9mP)
- "Cảnh báo trên phần HIS.sửa đổi" (id 1q4TPaFeFU-Xyl8GFqLn_M4fN14pL_o6z)
- "Thuốc có ĐK thanh toán" (id 1Uw0XZVvp9v8PLszZean6m2HSQli81swK) — ĐÃ đọc 14/12 (chỉ là bản trích PL I TT 20/2022 + thuốc YDCT; không thay cho văn bản gốc).

**Việc tiếp theo:** đọc lần lượt các Excel trên (qua `read_file_content`/`download_file_content`), lập bảng chuyên đề → quy tắc hiện có (đủ / một phần / chưa có / không đủ dữ liệu HIS), rồi mới bổ sung quy tắc. Không thêm quy tắc khẳng định vi phạm khi dữ liệu HIS không xác định được điều kiện (ví dụ "cấp phát tại trạm y tế xã").
