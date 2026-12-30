# TH chuyên đề Tỉnh tháng 7, 8-2026 — đối chiếu với QARICA (30/12/2026)

File Drive BHYT_EXCEL: **TH chuyên đề Tỉnh Tháng 7,8-2026.xlsx**, 58 chuyên đề (số hồ sơ, số tiền, số cơ sở). Đã đưa vào `topic-semantic-matrix.md` (lớp `tinh78`, mã T78:1–58) từ trước; bảng dưới cập nhật trạng thái theo mã nguồn hiện tại.

| Mã tỉnh | Nội dung | Trạng thái trong QARICA |
|---|---|---|
| DVKT_64 | YHCT/PHCN, DVKT không đủ thời gian | Kỹ thuật Mắt: `DVKT_EYE_QTKT_SHORT_TIME` (mới). YHCT/PHCN: chưa có bảng thời gian quy trình |
| GPD | Vượt giường phê duyệt trong giấy phép | `BED_OVER_CAPACITY` theo giường thực kê; cần số giường trong giấy phép |
| DVKT_68 / DVKT_67 | Kết quả trước thời gian thực hiện; thực hiện sau ra viện | `DQ_RESULT_BEFORE_ORDER`, `DQ_RESULT_AFTER_DISCHARGE`, `DQ_ORDER_OUTSIDE_STAY` |
| TH72, TH20, TH08, TH19, TH32, TH01, TH14, TH48, TH84, TH51 | Thuốc ngoài điều kiện Phụ lục I TT 20/2022 | Quy tắc điều kiện thuốc TT 20 / YHCT đang chạy |
| TH45, TH77, TH04, TH90, TH98, TH81, TH73, TH65, TH62, TH42, TH21, TH28, TH60 | Thuốc sai tờ HDSD | Đã có quy tắc chống chỉ định/chỉ định theo HDSD (TH28, TH60: mới có giới hạn tuổi) |
| TH34 | Famotidin sai HDSD | Chưa có quy tắc riêng |
| TH107 | Tenofovir alafenamide ngoài danh mục TT 20 | Cần danh mục thuốc hiện hành để kết luận |
| TT | Cặp thuốc tương tác chống chỉ định | `DRUG_SAFETY_PAIR` (cảnh báo an toàn) |
| Bệnh nhẹ kéo dài ngày điều trị | Nội trú bệnh nhẹ (tiền đình, viêm họng…) | Chưa có quy tắc (không có ngưỡng trong văn bản) |
| KT243, KT37 | Pro-BNP/BNP không có suy tim | `LAB_NEED_PRO_BNP_NO_HEART_FAILURE`, `LAB_NEED_BNP_NO_HEART_FAILURE_RENAL` |
| AL001, DVKT_63, DVKT_74 | Người hành nghề nghỉ vẫn chỉ định; nhiều DVKT cùng thời điểm | Cần dữ liệu nhân sự; quy tắc nhân sự đang tắt trong Cấu hình |
| KT223, KT240 | Tiền khám vào cấp cứu; khám sức khỏe | `EXAM_EMERGENCY_ADMIT`; quy tắc khám sức khỏe (Luật BHYT Điều 23) |
| KT64, KT02_P1/P2, KT04, KT95, KT217, KT121, KT102, KT01_4, KT01_18, KT166, KT219, KT183, KT84, KT08, KT147, KT63 | DVKT, xét nghiệm, cặp không thanh toán đồng thời | Đã có quy tắc (một số mức đối chiếu một phần) |
| KT25, KT79 | Bơm thông lệ đạo; PHCN trên người bệnh ung thư | Theo ICD (cần danh mục ICD chỉ định / chống chỉ định) |
| KT144 | Tiêm, truyền, tháo bột, cắt chỉ, thay băng khi nội trú | Chưa có quy tắc: cần đọc bản gốc ghi chú giá ngày giường |
