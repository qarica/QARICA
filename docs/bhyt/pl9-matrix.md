# Phụ lục 9 (nguồn 1) — 48 chuyên đề dữ liệu/thủ tục: đối chiếu ngữ nghĩa thủ công (12/2026)

Đã đọc toàn bộ Phụ lục 9 (13,856 ký tự cuối nguồn 1). Ánh xạ làm bằng tay theo NỘI DUNG chuyên đề với mô tả quy tắc trong Rule Master; COVERED nghĩa là có quy tắc cùng nội dung, CHƯA có nghĩa đã kiểm từng điều khoản/ngoại lệ với văn bản gốc (văn bản gốc phần lớn không đọc được).

Nhãn: COVERED (điều kiện + dữ liệu + logic + căn cứ pháp lý đã đối chiếu văn bản gốc, có test) · IMPLEMENTED_UNVERIFIED (có quy tắc và test nhưng căn cứ pháp lý/ngoại lệ chưa đối chiếu gốc — KHÔNG được tính là đã phủ) · PARTIAL · NOT_DONE · BLOCKED · EXTERNAL (cần dữ liệu ngoài file) · NOT_EXECUTABLE.

| STT | Chuyên đề | Nhãn | Quy tắc / ghi chú |
|---|---|---|---|
| 1 | Chi phí DV công lập chưa có giá được duyệt | NOT_DONE | cần danh mục giá được duyệt của cơ sở (REF) |
| 2 | Kết quả trước y lệnh | IMPLEMENTED_UNVERIFIED | DQ_RESULT_BEFORE_ORDER — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 3 | Kết quả sau ra viện | IMPLEMENTED_UNVERIFIED | DQ_RESULT_AFTER_DISCHARGE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 4 | CLS không ngày kết quả | IMPLEMENTED_UNVERIFIED | DQ_CLS_NO_RESULT_DATE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 5 | Chỉ định/sử dụng trước thời gian khám | PARTIAL | DQ_ORDER_OUTSIDE_STAY (chỉ so với khoảng vào–ra) |
| 6 | Trùng dữ liệu XML | PARTIAL | DUPLICATE_ITEM trong file; trùng giữa các lần gửi cần dữ liệu BHXH |
| 7 | Thanh toán 2 lần một đợt | PARTIAL | DUPLICATE_ITEM, NOT_CONCURRENT |
| 8 | Cấp cứu trái tuyến | PARTIAL | XML_DOITUONG_KCB_REDUCED_BENEFIT; cần xác nhận cấp cứu |
| 9 | Mã bác sĩ không có trong DM NVYT | IMPLEMENTED_UNVERIFIED | REF_STAFF_UNKNOWN — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 10 | DVKT sai mã nhóm | BLOCKED | PL3 QĐ 5937 không đọc được (MA_NHOM verified:false) |
| 11 | Chi phí COVID-19 | PARTIAL | ADMIN_SARS_COV2_UNNAMED; phần ngân sách nhà nước chưa làm |
| 12 | Giới tính mã hóa sai | COVERED | DQ_INVALID_GENDER |
| 13 | Sai mức hưởng tại PKĐK/TYT | NOT_DONE | cần MA_DKBD + tuyến đơn vị (chưa đọc MA_DKBD); MA_LIDO_VVIEN là tên cũ (QĐ 4210), chuẩn QĐ 3176/3556 dùng MA_DOITUONG_KCB |
| 14 | Trái tuyến/thông tuyến tuyến tỉnh–TW | IMPLEMENTED_UNVERIFIED | XML_DOITUONG_KCB_REDUCED_BENEFIT (kiểm tra điều kiện từng đối tượng chưa đối chiếu văn bản gốc) — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 15 | Khám sức khỏe | IMPLEMENTED_UNVERIFIED | ICD_Z_PAID_BY_BHYT — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 16 | Ngoại trú chỉ có tiền khám | IMPLEMENTED_UNVERIFIED | ADMIN_OUTPATIENT_EXAM_ONLY — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 17 | Ngoại trú số ngày điều trị = 0 | COVERED | DQ_ZERO_TREAT_DAYS, DQ_TREAT_DAYS_MISMATCH |
| 18 | Nội trú ≥ 4h nhưng số ngày = 0 | COVERED | DQ_ZERO_TREAT_DAYS |
| 19 | NVYT sai phạm vi hành nghề | IMPLEMENTED_UNVERIFIED | REF_STAFF_OUT_OF_SCOPE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 20 | NVYT KCB nhiều nơi cùng lúc | IMPLEMENTED_UNVERIFIED | REF_STAFF_OTHER_SITE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 21 | NVYT khám/kê đơn trong thời gian nghỉ | PARTIAL | REF_STAFF_REG_TIME_OUTSIDE (không có dữ liệu nghỉ BHXH) |
| 22 | NVYT khám lao sai quy định | NOT_DONE | cần phạm vi hành nghề lao/phổi + tập huấn |
| 23 | Thực hiện DVKT ngoài phạm vi (TT 32/2023) | IMPLEMENTED_UNVERIFIED | REF_STAFF_OUT_OF_SCOPE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 24 | Mốc thời gian trùng hoặc cách 1–5 phút | NOT_DONE | chưa có quy tắc |
| 25 | Chỉ định thuốc trước khi có kết quả CLS | NOT_DONE | chưa có quy tắc |
| 26 | 1 NVYT làm nhiều DVKT cùng lúc ≥ 2 BN | IMPLEMENTED_UNVERIFIED | ADMIN_STAFF_SAME_TIME_MULTI_PATIENT — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 27 | 1 BN nhiều DVKT cùng lúc bởi nhiều NVYT | NOT_DONE | chưa có quy tắc |
| 28 | Xoa bóp bấm huyệt chưa đủ thời gian | NOT_DONE | cần định mức thời gian từng DVKT (QĐ 3959) |
| 29 | Tăng chi phí so cùng kỳ | NOT_DONE | cần dữ liệu kỳ trước (ngoài file đang rà) |
| 30 | Biểu mẫu 19/20/21 – danh mục thầu | IMPLEMENTED_UNVERIFIED | REF_DRUG_NOT_IN_CATALOG, REF_VTYT_NOT_IN_CATALOG, VTYT_TENDER_* — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 31 | BN KCB ngoại trú nhiều nơi cùng ngày | EXTERNAL | cần dữ liệu liên cơ sở của BHXH |
| 32 | Đúng tuyến khác nơi ĐKBĐ nhưng không có nơi chuyển | PARTIAL | MA_NOI_CHUYEN/MA_LYDO_VVIEN là tên cũ (QĐ 4210) không còn trong bảng XML 3176/3556; tương đương mới = MA_DOITUONG_KCB + MA_NOI_DI + GIAY_CHUYEN_TUYEN → XML_TRANSFER_IN_INCOMPLETE (kiểm đúng tuyến khác nơi ĐKBĐ cần MA_DKBD + MA_CSKCB, chưa đọc) |
| 33 | 1 tên 2 thẻ | IMPLEMENTED_UNVERIFIED | REF_CARD_MULTI_PER_PATIENT — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 34 | KCB sau ngày tử vong | IMPLEMENTED_UNVERIFIED | DQ_EXAM_AFTER_DEATH — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 35 | Đông y/PHCN vượt định mức thời gian | NOT_DONE | cần định mức thời gian (QĐ 3959 PL7) |
| 36 | Tách lượt khám hôm trước hôm sau | PARTIAL | EXAM_AFTER_INPATIENT, EXAM_CHRONIC_UNDER_3W (chưa đúng nghĩa cấp cứu/diễn biến bất thường) |
| 37 | Công khám từ lượt 66 của một bàn khám | IMPLEMENTED_UNVERIFIED | ADMIN_EXAM_OVER_65_PER_DESK, EXAM_OVER_CAPACITY — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 38 | NVYT vượt số giờ làm thêm | EXTERNAL | cần dữ liệu chấm công/hợp đồng |
| 39 | NVYT phù hợp chuyên khoa/bàn khám | PARTIAL | REF_STAFF_REG_DEPT_MISMATCH |
| 40 | Kiểm định máy | IMPLEMENTED_UNVERIFIED | REF_EQUIP_INSPECTION_EXPIRED, EQUIP_INSPECTION_DEADLINE_2026 — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 41 | Công suất máy theo TT 39 | IMPLEMENTED_UNVERIFIED | REF_EQUIP_OVER_CAPACITY — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 42 | Mã máy không có trong danh mục | IMPLEMENTED_UNVERIFIED | REF_EQUIP_UNKNOWN_DEVICE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 43 | DVKT không có mã máy | IMPLEMENTED_UNVERIFIED | REF_EQUIP_NO_DEVICE — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |
| 44 | Nắn, bó bột sai phạm vi (TT 32) | PARTIAL | REF_STAFF_OUT_OF_SCOPE (phụ thuộc bảng phạm vi) |
| 45 | Siêu âm/XQ lặp lại không phù hợp | PARTIAL | DUPLICATE_ITEM/LIMIT_EXCEEDED theo cấu hình; chưa theo tình trạng bệnh |
| 46 | YHCT số lượng không phù hợp ngày vào–ra | NOT_DONE | chưa có quy tắc |
| 47 | Chữ ký người bệnh trên bảng kê | NOT_EXECUTABLE | không có trong dữ liệu XML/Excel |
| 48 | Chênh lệch số phim so với XNT | IMPLEMENTED_UNVERIFIED | REF_FILM_OVER_STOCK — đã có quy tắc + test nhưng căn cứ pháp lý của quy tắc CHƯA đối chiếu văn bản gốc (RULE_LEGAL không có ORIGINAL_READ) và/hoặc ngoại lệ chưa kiểm |

Tổng (rà lại 12/2026 theo tiêu chí chặt): BLOCKED 1, COVERED 3, EXTERNAL 2, IMPLEMENTED_UNVERIFIED 20, NOT_DONE 10, NOT_EXECUTABLE 1, PARTIAL 11.

## Rà lại 12/2026 (theo chỉ đạo "không công nhận COVERED nếu chưa kiểm đủ điều kiện, ngoại lệ, dữ liệu, logic")
- Tiêu chí COVERED: quy tắc tồn tại + test có ca âm tính + `RULE_LEGAL` có ít nhất một căn cứ `ORIGINAL_READ` khớp điều kiện của chuyên đề + ngoại lệ đã xử lý.
- Kết quả kiểm tự động `RULE_LEGAL` cho 23 chuyên đề từng gán COVERED: chỉ DQ_INVALID_GENDER (chuyên đề 12: QĐ 3556 Bảng 1 GIOI_TINH 1/2/3), DQ_ZERO_TREAT_DAYS và DQ_TREAT_DAYS_MISMATCH (chuyên đề 17, 18: chuẩn QĐ 3176/3556 SO_NGAY_DTRI; `treatDaysRule` tách theo loại KCB và phiên bản chuẩn) có căn cứ ORIGINAL_READ. 20 chuyên đề còn lại chuyển IMPLEMENTED_UNVERIFIED.
- Để đưa một chuyên đề lên COVERED cần: đọc văn bản gốc nêu trong chuyên đề (phần lớn QĐ 3618/QĐ-BHXH, TT 32/2023, QĐ 3959 — chưa đọc được do chặn truy cập), ghi `RULE_LEGAL` kèm điều khoản, và xác nhận ngoại lệ.
- Sửa nguồn 12/2026 (chuyên đề 26): `ADMIN_STAFF_SAME_TIME_MULTI_PATIENT` trước đây so khớp theo giờ CHỈ ĐỊNH (NGAY_YL); nay theo giờ THỰC HIỆN (`exec_at` = NGAY_TH_YL). File không có NGAY_TH_YL → `noData` "thiếu giờ thực hiện", không thay bằng giờ chỉ định. Chỉ mục xuyên lô/bộ đếm "không đánh giá được" đã đổi theo.
