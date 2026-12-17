# 126 chuyên đề DVKT có điều kiện (Supabase sống) ↔ bộ 103 chuyên đề DVKT

Ngày 17/12/2026. So khớp theo tên đã chuẩn hóa (bỏ dấu, tiền tố "DVKT có điều kiện"). Chỉ là đối chiếu tên; chưa so điều kiện thanh toán từng dòng.

- **Trùng bộ 103** (cùng tên): 93 chuyên đề của 126 (một số chuyên đề 103 xuất hiện nhiều dòng do biến thể 'có điều kiện' / 'tỷ lệ' hoặc dòng lặp).
- **Mở rộng/chồng lấn một phần** (tên chứa nhau): 9.
- **Không có trong 103**: 24 (trong đó 2 dòng `DVKT/Nhóm`, `DVKT/Nhóm DVKT` là dòng tiêu đề lẫn vào dữ liệu — không phải chuyên đề, nên rà soát/vô hiệu hóa bởi người quản trị).
- **Có trong 103 nhưng không có trong 126**: 10.

## Gắn mã dịch vụ (cost_codes)

Trước: 126/126 rỗng. Đã gắn **72** chuyên đề bằng khớp **chính xác** tên với `technique_shared_codes` (tên TT23/giá/TT43); 54 còn rỗng vì không có bản ghi trùng tên (không đoán). Ghi trực tiếp lên Supabase sống chỉ cho dòng đang rỗng; không đổi dòng nào đã có mã. cost_codes chỉ được engine dùng khi chuyên đề có `min_interval_days`, nên **không thay đổi kết quả rà soát hiện tại**; mục đích là chuẩn bị cấu hình.

## Không có trong bộ 103 (cần xác nhận nội dung)

- DVKT có điều kiện: Các dịch vụ kỹ thuật: Siêu âm trong lòng mạch hoặc Đo dự trữ lưu lượngđộng mạch vành FFR/Siêu âm trong lòng mạch vành (iVUS)/Đo phân suất dự trữ lưu lượng vành (FFR)/ Siêu âm nội mạch
- DVKT có điều kiện: Chụp và sinh thiết gan qua tĩnh mạch trên gan số hóa xóa nền
- DVKT có điều kiện: Các DVKT phục hồi chức năng.
- DVKT có điều kiện: Chụp cắt lớp vi tính 64 dãy đến 128 dãy
- DVKT có điều kiện: Chụp cắt lớp vi tính từ 1-32 dãy.
- DVKT có điều kiện: Chụp cộng hưởng từ khác
- DVKT có điều kiện: Đặt ống nội khí quản có cửa hút trên bóng chèn (Hi-low EVAC)
- DVKT có điều kiện: DVKT/Nhóm
- DVKT có điều kiện: DVKT/Nhóm DVKT
- DVKT có điều kiện: Nội soi khớp
- DVKT có điều kiện/tỷ lệ: Các xét nghiệm chỉ điểm khối u bằng kỹ thuật miễn dịch phóng xạ hoặc hóa sinh.
- DVKT có điều kiện/tỷ lệ: Chụp cắt lớp vi tính 64 dãy đến 128 dãy
- DVKT có điều kiện/tỷ lệ: Chụp cắt lớp vi tính từ 1-32 dãy.
- DVKT có điều kiện/tỷ lệ: Chụp cắt lớp vi tính từ 256 dãy trở lên
- DVKT có điều kiện/tỷ lệ: Chụp PET/CT
- DVKT có điều kiện/tỷ lệ: Định lượng BNP
- DVKT có điều kiện/tỷ lệ: Định lượng CRP/CRP hs
- DVKT có điều kiện/tỷ lệ: Định lượng Pro- calcitonin [Máu]
- DVKT có điều kiện/tỷ lệ: Lọc máu cấp cứu
- DVKT có điều kiện/tỷ lệ: Phẫu thuật nội soi có Robot
- DVKT có điều kiện/tỷ lệ: Tắm điều trị bệnh nhân bỏng
- DVKT có điều kiện/tỷ lệ: Xét nghiệm tế bào học bằng phương pháp Liqui Prep
- DVKT có điều kiện: Tiêm khớp (khớp/gân /điểm bám gân/ cân/cạnh cột sống /ngoài màng cứng)
- DVKT có điều kiện/tỷ lệ: Tổng phân tích tế bào máu ngoại vi bằng hệ thống tự động hoàn toàn (có nhuộm tiêu bản tự động)

## Có trong 103 nhưng không có trong 126 (theo tên)

- #72 B (quy tắc LAB_NEED_HLA_TYPING_NO_TRANSPLANT)
- #32 A (quy tắc DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP)
- #18 B (quy tắc DVKT_REHAB_DAILY)
- #51 B (quy tắc DVKT_CORONARY_SUPPORT)
- #73 B (quy tắc LAB_NEED_HLA_TYPING_NO_TRANSPLANT)
- #19 C (quy tắc —)
- #21 A (quy tắc DVKT_ORTHOSIS_PER_COURSE_OVER_CAP)
- #84 A (quy tắc LAB_INTERVAL_HBA1C_90D)
- #24 A (quy tắc DVKT_ORTHOSIS_PER_COURSE_OVER_CAP)
- #82 B (quy tắc LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX)

## Còn thiếu
- Nhóm 'tỷ lệ' (CT 1–32/64–128/256 dãy, PET/CT, BNP, CRP, Procalcitonin, lọc máu cấp cứu, robot, tắm bỏng, Liqui Prep, TPT tế bào máu): chưa đọc điều kiện tỷ lệ từ văn bản gốc nên chưa có quy tắc.
- 54 chuyên đề chưa có mã: cần nguồn DMKT bệnh viện đã duyệt/mã HIS.
