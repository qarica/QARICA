# Ma trận công thức tiền — Rà soát chi phí BHYT (đối chiếu mã nguồn, 12/2026)

Trạng thái: **chưa nghiệm thu**. Tài liệu này mô tả công thức hiện có theo họ quy tắc đọc từ mã nguồn; chưa quy tắc nào được xác nhận "đúng pháp lý" về số tiền. `amount_guard` chỉ là rào chắn kỹ thuật (không vượt thành tiền dòng nguồn), không phải xác nhận công thức.

## 1. Nguồn số tiền của dòng (`ReviewLine.amount`)
- Trước: ưu tiên cột `THANH_TIEN` trần → `THANH_TIEN_BV` → `THANH_TIEN_BH`. Khi file có cả BV và BH, số tiền cảnh báo lấy theo **giá bệnh viện**, không phải phần đề nghị BHYT. **Đã sửa** (`bhyt-review-engine.ts` `LINE_ALIASES.amount`): ưu tiên `THANH_TIEN_BH` / `THANH_TIEN_BHYT`, sau đó `THANH_TIEN`, `THANH_TIEN_BV`. Test: `bhyt-amount-column.test.ts`.
- Vẫn **chưa** dùng: `T_BHTT` (quỹ chi trả), `T_BNCCT`, `T_BNTT`, `MUC_HUONG`, `T_NGUONKHAC`, `T_TRANTT` ở mức dòng. Số tiền cảnh báo = chi phí đề nghị BHYT của dòng, KHÔNG phải số tiền quỹ phải thu hồi sau đồng chi trả/mức hưởng. Báo cáo/UI phải gọi là "chi phí nghi vấn", không gọi "số tiền xuất toán".
- Không có cột thành tiền → `đơn giá × số lượng` (nếu thiếu số lượng thì chỉ đơn giá — **xấp xỉ, cần xem xét**).

## 2. Họ công thức theo engine
| Họ | Công thức hiện có | Nhận xét |
|---|---|---|
| Quy tắc ICD chỉ định/chống chỉ định thuốc (`DRUG_INDIC_*`, `DRUG_CONTRA_*`) | toàn bộ thành tiền dòng | Đúng với quy tắc "trừ toàn bộ"; các chuyên đề có phần trừ một phần (vd Goldcefo có phẫu thuật: từ lọ thứ 4) chưa mô hình → hiện bỏ qua ca đó, không ghi số tiền sai |
| Cặp cùng ngày (`LAB_PAIR_*`) | dòng bị loại (`drop`: a/b/rẻ hơn) = thành tiền dòng đó | Cần kiểm "rẻ hơn" so sánh cùng nguồn thành tiền (đã thống nhất sau sửa mục 1) |
| Quá số lần/ngày (`DVKT_*_OVER_*`) | `thành tiền dòng đầu × (SL − ngưỡng) / SL dòng đầu` | Chính xác khi các dòng cùng đơn giá; khác đơn giá là xấp xỉ |
| Tần suất làm lại (`LAB_INTERVAL_*`) | thành tiền lần làm lại | Đúng nếu cơ sở là giảm trừ lần sau |
| Giường (`BED_*`) | tổng thành tiền các dòng giường liên quan (có `money()` cắt theo guard) | Một số công thức (giờ nằm ≤4h) chưa đối chiếu văn bản |
| Khám (`EXAM_*`, `ADMIN_EXAM_*`) | thành tiền lượt vượt | Mức trần theo hạng BV (39k/35k/31k/29k, nguồn 3) chưa có công thức phần chênh |
| Giá/ trần (`PRICE_ABOVE_NQ`, VTYT) | phần vượt trần × SL (nếu tính được) | Cần ma trận kiểm độc lập |
| Đa dòng liên bệnh nhân (`CROSS_PATIENT_RULES`) | theo từng quy tắc; guard cho phép lệch | Chưa chứng minh bất biến theo cách chia lô cho tiền (chỉ cho findings) |

## 3. Việc còn lại (không được coi là xong)
1. Test kỳ vọng độc lập cho từng họ ở bảng trên (hiện chỉ có test guard + vài test cụ thể).
2. Quyết định có thêm trường `fund_amount` (T_BHTT) song song `amount` hay không — cần đồng ý nghiệp vụ.
3. Đối chiếu các công thức phần chênh với văn bản gốc khi nguồn văn bản đọc được (hiện bị chặn).
