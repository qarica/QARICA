# Phân loại chuyên đề giám định BHYT theo kiểu quy tắc

Nguồn: file "TH CHUYÊN ĐỀ GIÁM ĐỊNH BHYT 450" (9 phụ lục). Đây là bản đọc hiểu ban đầu (gán nhãn bằng từ khóa),
chưa phải danh sách quy tắc chạy được. Một chuyên đề có thể thuộc nhiều kiểu.

| Kiểu quy tắc | Số chuyên đề | Cần dữ liệu gì |
|---|---|---|
| Chẩn đoán / ICD / chỉ định (cần mã bệnh) | ~113 | Mã bệnh chính/kèm theo, danh mục dịch vụ/thuốc ↔ ICD được phép |
| Cặp đồng thời / trong cơ cấu (giữ 1, trừ 1) | ~87 | Mã dịch vụ A + B cùng ngày y lệnh/đợt; bảng cặp cấu hình được |
| Thời gian giờ-phút | ~63 | NGAY_VAO/RA, NGAY_YL, NGAY_KQ đủ 12 ký tự (hiện parser chỉ giữ ngày) |
| Giá / tỷ lệ / mức hưởng | ~51 | DON_GIA_BV/BH, TYLE_TT_DV/BH, MUC_HUONG, bảng giá trần |
| Số lượng / định mức | ~42 | SO_LUONG, ngày y lệnh, số ngày điều trị |
| Danh mục / phạm vi thanh toán | ~30 | Danh mục TT20, phân tuyến, hạng bệnh viện |
| Khoảng cách thời gian (tái chỉ định quá sớm) | ~28 | Lịch sử người bệnh nhiều đợt (đã có INTERVAL_*, cần cost_codes + số ngày) |
| Nội trú / ngoại trú | ~21 | MA_LOAI_KCB |
| Cần giám định viên xem hồ sơ | ~12 | Không tự động hoàn toàn được |
| Tuổi / giới tính | ~10 | NGAY_SINH, GIOI_TINH |
| Nhân sự / chứng chỉ / máy | ~4 + PL9 | MA_BAC_SI, NGUOI_THUC_HIEN, MA_MAY + danh mục nhân viên, thiết bị |
| Chỉ có cơ sở thanh toán, chưa có quy tắc | ~99 | Cần soạn quy tắc từ điều kiện trong cơ sở thanh toán |

Ghi chú: PL9 (48 chuyên đề về dữ liệu/thủ tục) hầu như không có cột quy tắc; nhiều mục kiểm tra được trực tiếp
từ XML1–XML4 (thời gian, trùng dữ liệu, sai giới tính, tử vong rồi vẫn khám, ngày KQ trống...).
