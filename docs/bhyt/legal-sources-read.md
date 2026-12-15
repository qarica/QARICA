# BHYT — văn bản gốc đã đọc trong đợt rà soát này (không chứa dữ liệu nội bộ/nhân sự/người bệnh)

Chỉ ghi tên văn bản và điều khoản đã đọc trực tiếp bản gốc (từ kho tài liệu của đơn vị); không đính kèm liên kết kho nội bộ.

| Văn bản (bản gốc đã đọc) | Điều khoản/phụ lục đã đối chiếu | Dùng cho | Trạng thái xác minh |
|---|---|---|---|
| QĐ 1804/QĐ-BYT ngày 19/6/2026 (Phụ lục 01: 16 mã MA_LOAI_KCB; Phụ lục 02: danh mục mã khoa K01–K60, cơ sở chọn mã gần nhất) | Điều 2 (hiệu lực từ ngày ký; thực hiện chậm nhất 01/8/2026), PL01, PL02 | Phân loại loại KCB 01–16; mã khoa là danh mục chọn gần nhất, KHÔNG xác định loại KCB | Đã đọc bản gốc |
| QĐ 3176/QĐ-BYT (bản quét OCR, rất nhiễu) | TYLE_TT_DV (ngày giường nhiều khoa, nằm ghép), đối chiếu với QĐ 3556 | Xác nhận công thức THANH_TIEN_BH = SL × ĐƠN_GIÁ_BH × TYLE_TT_DV/100 × TYLE_TT_BH/100 | Đọc một phần (OCR kém); không dùng làm căn cứ độc lập |
| QĐ 3556/QĐ-BYT ngày 18/11/2026 (sửa QĐ 3176, 4750, 130) – văn bản + bảng chuẩn dữ liệu đầu ra (Bảng 1–15) | Bảng 1 MA_LOAI_KCB, SO_NGAY_DTRI, NGAY_RA; Bảng 3 MA_KHOA, MA_GIUONG, TYLE_TT_DV, NGAY_YL/TH_YL/KQ; Điều 3 hiệu lực "kể từ ngày ký" | Phân loại loại KCB 01–09 (nhiều mã ";"); công thức SO_NGAY_DTRI theo từng loại; định dạng MA_GIUONG (chuẩn cũ H/T/C/K### và chuẩn mới X.Y.ZZZ[.MAKHOA]); tỷ lệ ngày giường (2 khoa/ngày: 0,5 & 100; ghép 2: 0,5 & 50; ghép ≥3: 0,5 & 33 theo bản đính chính — bản gốc chưa đính chính ghi 0,33; băng ca/giường gấp: 50) | Đã đọc bản gốc |
| TT 39/2024/TT-BYT (sửa TT 35/2016) Điều 4c | Khoản 1–5 | Cách tính ngày giường (>4h–<24h = 1 ngày; ≤4h không tính giường nội trú), 2 khoa trong ngày = ½ ngày/khoa, ≥3 khoa = trung bình, giường ghép ½ / ⅓, giường phẫu thuật tối đa 10 ngày | Đã đọc bản gốc |
| "Bảng mô tả chức năng cảnh báo giường" (tài liệu mô tả chức năng, không phải văn bản pháp luật) | toàn văn | Công suất giường: ngưỡng cấu hình 90%, tối thiểu 2 giường — cấu hình cơ sở, không phải quy định | Đã đọc; xếp loại "cấu hình bệnh viện" |
| Tài liệu tập huấn "Buổi 2 – Hướng dẫn thanh toán BHYT KB và ngày giường" | toàn văn | Nguồn thứ cấp: chỉ dùng để định hướng, không dùng làm căn cứ pháp lý | Thứ cấp |

## Chưa đọc được bản gốc (ảnh hưởng quy tắc)
- Phụ lục 3 QĐ 5937/QĐ-BYT (MA_NHOM): bảng trong `bhyt-ma-nhom.ts` lấy từ danh mục FHIR của BYT (nguồn thứ cấp) → toàn bộ mã vẫn `verified:false`.
- Danh sách nhân sự KBCB BHYT (file Drive, dạng ảnh quét không có lớp chữ): chỉ xem được cấu trúc cột (MA_KHOA, MA_BHXH, MACCHN, PHAMVI_CMCB, THOIGIAN_NGAY, THOIGIAN_TUAN, TU_NGAY); không trích dữ liệu cá nhân. File "DANH SÁCH NHÂN SỰ HÀNH NGHỀ" lớn hơn 10 MB nên không tải được qua connector.
- CV 644/TTKS-NV và chuyên đề KT251 (ngưỡng nằm ghép 4h): chưa tìm thấy bản gốc; ngưỡng 4h có căn cứ độc lập ở TT 39/2024 Điều 4c khoản 4 nhưng công thức "tiền kiểm tra" vẫn chỉ là phương án đối chiếu.
- QĐ 3176 (PDF 14 MB), QĐ 130, QĐ 4750 bản đầy đủ: chưa đọc đủ.
- Số quy tắc có căn cứ pháp lý đã xác minh bản gốc theo đủ 18 mục của Rule Master: **9/242** (xem `src/lib/bhyt-rule-legal.ts`) (đợt này chỉ xác minh nền tảng dữ liệu: MA_LOAI_KCB, SO_NGAY_DTRI, MA_GIUONG, hệ số ngày giường).

## Bổ sung (lượt tiếp theo)
- **TT 39/2024/TT-BYT Điều 4c** đọc lại đầy đủ khoản 1–14: khoản 2 (≥ 3 khoa: khoa nằm > 04 giờ), khoản 3 (giá giường ngoại khoa tối đa 10 ngày sau phẫu thuật, kể cả chuyển khoa nội/chuyển viện), khoản 5–6 (ICU/HSCC cần điều kiện cơ sở theo QĐ 01/2008 và TT 03/2023 — chưa hiện thực: cần cấu hình khoa đủ điều kiện), khoản 14 (điều trị trước mổ → giá nội khoa — chưa hiện thực: cần dữ liệu chỉ định phẫu thuật).
- **Danh sách nhân sự KCB BHYT (PDF ảnh quét)**: thử OCR cục bộ (RapidOCR/ONNX, không gửi dịch vụ ngoài); nhận được tiêu đề cột và ~420 ô chữ/trang nhưng chất lượng nhiễu (mã sai một ký tự sẽ gây kết luận "chưa đăng ký" sai) → KHÔNG đưa vào hệ thống. Cần bản Excel. Không lưu dữ liệu cá nhân trong repo.
- **Chưa đọc/chưa xác minh**: QĐ 3176 bản gốc, CV 644, NĐ 96/2023 Điều 67, QĐ 5937 PL3 bản gốc, TT 20/2022, các chuyên đề xuất toán (thư mục "8. Chuyên đề xuất toán BHYT") — 233+ quy tắc vẫn chưa có căn cứ đã đối chiếu.

## Cập nhật 13/12/2026 (lượt rà DVKT/thuốc/VTYT/PTTT/XN/CĐHA)

**Phân loại 5 file Excel thư mục "8. Chuyên đề xuất toán BHYT"** (đã tải và chuyển hết sheet sang văn bản để đọc; file thứ 5 chỉ là file khóa tạm `~$…xlsx` 165 byte, không có nội dung):
| File | Bản chất | Hiệu lực pháp lý |
|---|---|---|
| Sổ tay chuyên đề giám định BHYT (KHÁM, GIƯỜNG, DVKT, PTTT, CĐHA, XÉT NGHIỆM, THUỐC, VTYT) | Tài liệu hướng dẫn/kinh nghiệm giám định, có cột "Cơ sở thanh toán" trích văn bản gốc | KHÔNG tự có hiệu lực; chỉ văn bản gốc được trích mới có |
| TH chuyên đề Tỉnh T7–8/2026 | Tổng hợp kết quả xuất toán thực tế của một tỉnh | Kinh nghiệm xuất toán, không phải quy phạm |
| TTH tổng hợp chuyên đề đến 2/2025 | Tổng hợp chuyên đề | Hướng dẫn giám định |
| Danh mục thuốc giám định 2024 | Danh mục nội bộ của cơ quan giám định | Hướng dẫn giám định |
Các chủ đề trong sổ tay CHƯA có quy tắc tương ứng (đối chiếu thủ công, cần văn bản gốc trước khi xây quy tắc): PTTT — bơm thông lệ đạo theo ICD H04/Q10, nội soi TMH sai chỉ định (QĐ 5643), viêm phúc mạc ruột thừa, tạo thông động-tĩnh mạch vs mã 10.0260.0399, máy kéo giãn cột sống chống chỉ định, gây tê thanh toán giá gây mê, DEXA, vẽ lược đồ phẫu thuật; DVKT — định mức/liệu trình PHCN (TT 50/2017, QĐ 3553), thay băng, thở máy/oxy vượt số ngày, truyền hóa chất, DVKT ngoài danh mục; XN — HbA1c, Procalcitonin/CRP giãn cách, xét nghiệm gene, giải phẫu bệnh, Troponin/BNP/CK; THUỐC — Albumin, kháng sinh ngoại trú nhiều đợt, thuốc sai tỷ lệ/hạng; GIƯỜNG — HSTC/HSCC (cần cấu hình khoa đủ điều kiện theo TT 39/2024 Điều 4c K5–6), ngoại khoa không phẫu thuật, Phaco, YHCT ban ngày. Chưa chủ đề nào trong số này được triển khai ở lượt này.

**MA_NHOM (Phụ lục 3 QĐ 5937):** văn bản gốc VẪN CHƯA đọc được (thuvienphapluat.vn trả 403, hethongphapluat.vn không nằm trong danh sách mạng được phép). Bảng mã giữ nguyên nguồn thứ cấp (HL7 VN Core FHIR 0.10.0), `verified:false`. Kết quả tìm kiếm công khai cũng ghi mã 8 = "Phẫu thuật", mã 18 = "Thủ thuật" (nguồn thứ cấp). Thay đổi mã: thêm `isSurgeryGroup` (chỉ mã 8) và `isMinorProcedureGroup` (chỉ mã 18); BED_SURGICAL_PRICE_OVER_10_DAYS chỉ lấy mốc phẫu thuật từ MA_NHOM 8 — thủ thuật (18) hoặc mã trống không còn bị coi là phẫu thuật.

## Cập nhật 13/12/2026 (lượt 2) — đối chiếu sổ tay → quy tắc

**Phụ lục 3 QĐ 5937:** cả 2 URL ChatGPT cung cấp (bvdkthuanchau.vn, ttytyenkhanh.org.vn) và các nguồn thay thế (thuvienphapluat.vn 403; hethongphapluat.vn, luatvietnam.vn, caselaw.vn, chidanphapluat.vn không phân giải được) đều bị mạng của phiên chặn → CHƯA đọc được bảng gốc. Xác nhận gián tiếp từ văn bản đã đọc: QĐ 3556/QĐ 3176 yêu cầu MA_NHOM (số, 2 ký tự) ghi theo Phụ lục 3 QĐ 5937 và bổ sung mã 19 cho dịch vụ khác (tiền ăn, đi lại, lưu trú). Bảng MA_NHOM vẫn `verified:false`. Cần: dán nội dung PL3 hoặc cho phép host.

**Đối chiếu sổ tay (đã đọc cột quy tắc đầy đủ) — XÉT NGHIỆM 74 chủ đề, CĐHA 33, VTYT 8, DVKT ~75, THUỐC 75, GIƯỜNG 29, KHÁM 16:**
- Đã có quy tắc tương ứng (đúng ý, căn cứ gốc chưa đối chiếu): mỡ máu (khoảng cách + chỉ định), CBC 180 ngày, creatinin 1 năm, HBV/HCV tải lượng, HBsAg/HCV test nhanh, nuôi cấy vi khuẩn/nấm, nhóm máu, đông máu, Pro-GRP, Troponin, HbA1c, AFP, acid uric, AFB, hòa hợp, Procalcitonin–CRP, DEXA 2 năm, PET/CT, siêu âm ổ bụng 90 ngày, điện tim 90 ngày, XQ 2 tư thế (ngực/gối/vai), CT 64 nhiều lần/ngày, CT cản quang, VTYT kim tiêm cùng dịch vụ tiêm, thủy tinh thể, stent, giường (thiếu ngày chăm sóc, chăm sóc, băng ca, thống kê thừa, đẻ, ra viện sớm), khám (sau nội trú, ĐTĐ/THA <3 tuần, công suất, cấp cứu…).
- **Thêm lượt này (có test ca đúng/sai/ngoại lệ/thiếu dữ liệu):** xem `rule-master-changelog.md` — DIALYSIS_3M/6M, PROCALCITONIN >1/ngày, kim luồn, hút màng phổi, hút đờm ống thông kín (2 quy tắc), Reamberin >11 ngày, 9 quy tắc thuốc theo ICD, giường ngoại khoa trước mổ / không có mổ.
- **Còn thiếu (đã xác định, chưa làm):** XN — GPB >1/cơ quan (#43), HP Ag không trên phân (#70), Coombs/CK/CK-MB/AST-ALT/bilirubin theo ICD, xét nghiệm gene (HER2/BRAF/EGFR/KRAS), SCC/PIVKA, tế bào học Liqui Prep; CĐHA — chụp MRI chống chỉ định, CT ổ bụng rộng rãi, CT sọ não không cản quang chỉ định, CT vành 256 dãy; DVKT — thở máy/oxy vượt ngày (#18, #43: cần quy đổi đơn vị), truyền hóa chất (#37, #44), DVKT nhi >16 tuổi (#55), hút đờm không thở máy cùng ngày, PHCN định mức/liệu trình (#6, #8–#11), sai danh mục tương đương (#34), giá cũ cao hơn giá mới (#45); THUỐC — kháng sinh ngoại trú nhiều đợt (#16), Albumin (đã có ngưỡng), Colistin <2 tháng, đạm 3 ngăn, Moxifloxacin/Levofloxacin chống chỉ định, thuốc sai hạng BV (#39), y sĩ kê đơn tuyến 1-3 (#61), Covid; GIƯỜNG — HSTC/HSCC (cần cấu hình), Phaco 2/4 ngày, YHCT ban ngày, sơ sinh; KHÁM — tách lượt thận nhân tạo/PHCN, khám lao tuyến dưới.
- Phân loại nguồn: toàn bộ sổ tay là tài liệu hướng dẫn/kinh nghiệm giám định; các quy tắc mới được ghi UNVERIFIED (hoặc PARTIAL nếu điều khoản gốc đã đọc: TT 39/2024 Điều 4c K3, K14). Danh sách ICD cho phép trong quy tắc thuốc là ánh xạ của QARICA từ mô tả chỉ định — bệnh viện cần rà.

## Cập nhật 13/12/2026 (lượt 3) — TT 20/2022 và TT 24/2025
- **TT 24/2025/TT-BYT** (Drive, đọc đầy đủ): trần 45 tháng lương cơ sở KHÔNG áp cho thiết bị y tế có mức thanh toán ở cột 5 PL01 TT 04/2017 và nhân theo mức hưởng; stent phủ thuốc thứ 2/3-4/5; IOL 3.000.000 đ; Điều 2 khoản 2 bãi bỏ "Không thanh toán riêng" từ 01/09/2025. Áp dụng: `REF_VTYT_PAY_SEPARATELY` chỉ áp cho ra viện trước 01/09/2025; `VTYT_TOTAL_OVER_45_SALARY` hạ xuống LOW, không quy ra tiền.
- **TT 20/2022/TT-BYT PL I** (Drive, OCR nhiễu, thứ tự cột lẫn): đối chiếu Zoledronic, Glutathion, Rituximab, Mycophenolat/Tacrolimus, Globulin miễn dịch, Colistin. Mở rộng chỉ định cho phép: Mycophenolat (lupus M32, thận hư N03/N04, N08.5), Globulin miễn dịch (MIS-C M35.8/U10); Tacrolimus dạng dùng ngoài bị loại khỏi quy tắc. Tỷ lệ thanh toán 50%/30% chưa mô hình hóa. Tất cả để PARTIAL (OCR + ánh xạ ICD của QARICA), KHÔNG nâng VERIFIED.
- Chưa đọc: TT 04/2017, TT 15/2023, QĐ 5948, TT 01/2017, TT 26/2013, TT 41/2021, TT 01/2025, TT 25/2026, QĐ 3176 bản đầy đủ, CV 285/2019; PL3 QĐ 5937 vẫn chưa tìm được.

## Nhật ký đọc nguồn chuyên đề — 14/12/2026
| Nguồn | Drive ID | Đã đọc | Kết quả trích |
|---|---|---|---|
| 1. TH CHUYÊN ĐỀ GIÁM ĐỊNH BHYT. 450 | 1eep4yxgsZAbOxvz1GsMHItvfWv5ZPDXq | toàn bộ văn bản (187.991 ký tự) | 453 dòng chuyên đề, PL1–PL8 (PL9 tách chưa tin cậy); `chuyen-de-matrix.md` |
| 2. TTH tổng hợp chuyên đề (đến 2.2025) | 1GEPFjTm1zF8gn1W_8kxoh9bpnx6ts92x | toàn bộ văn bản (208.401 ký tự) | 292 dòng/281 mã; 278 mã đã có trong `topic-reconciliation.md`; 115 dòng có cột "Điều chỉnh" (53 "từ 20/9/2023 không chạy CĐ chung do trùng TB định kỳ TTĐT", 35 "tạm không chạy theo BB 01/02/2023", …) — đây là ghi chú vận hành của cơ quan BHXH, không phải điều kiện thanh toán |
| 3. Tổng hợp chuyên đề xuất toán BHYT.Lớp T10.2024 | 1uwpCYBCRy91mx3oZWM_sIoN-zadd1vj0 | CHƯA đọc (9,8 MB) | cần tải về và đọc theo sheet |
| 4. Cài cảnh báo thuốc và ICD 10 | 1evJt2HmYdNLcVBFm7jP94G7EXxlr4oHl | đã dùng để sinh `bhyt-drug-safety-data.ts` (lượt trước); CHƯA đọc lại toàn bộ lượt này | — |
| 5. DVKT - ICD 10 trong thanh toán BHYT | 1AZfBYKLrYPjsyrluKBcXB5-UoSGan9mP | CHƯA đọc lại lượt này (đã dùng ở lượt trước) | — |
| 6. Cảnh báo trên phần HIS.sửa đổi | 1q4TPaFeFU-Xyl8GFqLn_M4fN14pL_o6z | toàn bộ văn bản (232.842 ký tự) | bảng kiểm tra XML1–XML15 theo từng trường (232 tên trường); đối chiếu mức TÊN TRƯỜNG: 224/232 có xuất hiện trong code XML/DQ/engine, 8 không xuất hiện: DON_GIA_TT, MA_DUONG_DUNG, MA_LYDO_VVIEN, MA_NOI_CHUYEN, MIEN_CUNG_CT, TEN_BENH, TINH_TRANG_RV, T_NGOAIDS. Có tên trường KHÔNG chứng minh đã có kiểm tra tương ứng; chưa rà từng điều kiện (định dạng, độ dài, miền giá trị) |
| 7. Thuốc có ĐK thanh toán | 1Uw0XZVvp9v8PLszZean6m2HSQli81swK | toàn bộ (bản trích PL I TT 20/2022 + thuốc YDCT) | không thay văn bản gốc |

**Phát hiện chính (PL7 của nguồn 1):** phần lớn chuyên đề thuốc dựa trên "Hướng dẫn sử dụng thuốc" (HDSD), không phải điều kiện thanh toán BHYT → chỉ cảnh báo chuyên môn. Đã làm trong lượt này: Moxifloxacin <18 tuổi (`DRUG_SAFETY_AGE`, MEDIUM, nguồn HDSD, thiếu ngày sinh → không kết luận). Ampicilin+sulbactam (PL7 #9) là hoạt chất KHÁC amoxicilin+sulbactam — chưa có quy tắc riêng, KHÔNG dùng căn cứ TT 20/2022 của amoxicilin+sulbactam cho hoạt chất này.

## Nguồn 4 — đọc lại 12/2026
Đọc toàn bộ 324,031 ký tự (1 sheet trích PL I TT 20/2022 "thuốc có ghi chú" kèm cột ICD). Parse bằng script: 76 dòng có STT TT20 (một phần dòng không tách được → coi là đọc chưa đủ để kết luận đủ độ phủ), 36 dòng có ICD gợi ý. 13 thuốc có ICD nhưng chưa có quy tắc → thêm 8 (fentanyl dán, oxycodon, alendronat, peginterferon, pemetrexed, abirateron, levonorgestrel đặt tử cung, ceftazidim+avibactam). Chưa thêm: everolimus, glycyl funtumin, urokinase, abacavir (điều kiện phức tạp), apixaban (ICD U07.1 mâu thuẫn chỉ định thông thường — cần xác minh văn bản gốc). Tổng quy tắc 293.

## Nguồn 3 — đối chiếu ngữ nghĩa đợt 1 (12/2026)
Đọc toàn bộ 188,658 ký tự (1 sheet "Tổng hợp", 198 dòng parse được). So khớp từ khóa tên quy tắc KHÔNG dùng làm kết luận; đã đối chiếu nội dung điều kiện với mã cho các chuyên đề: Cetirizin/Loratadin, KS ngoại trú nhiều đợt, thay băng, CK/CK-MB/BNP/Procalcitonin (đã có quy tắc), SCC, sinh thiết cắt lạnh, điện tim/men gan 90 ngày (điện tim đã có `CDHA_INTERVAL_ECG_90D_CHRONIC`), EEG, PET/CT (đã có), CT bụng rộng rãi.
Thêm: tuổi tối thiểu cetirizin (<6) và loratadin (<2) vào `DRUG_SAFETY_AGE` (HDSD, MEDIUM); `LAB_INTERVAL_LIVER_ENZYME_90D_CHRONIC`; `LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER`; `LAB_NEED_FROZEN_SECTION_NO_SURGERY`; `LAB_NEED_EEG_NO_NEURO_DX`.
Gỡ: `DRUG_INDIC_CEFTAZIDIME_AVIBACTAM_NOT_COVID` (ICD U07.1 là chỉ định bất thường, văn bản gốc không đọc được → BLOCKED, không để cảnh báo dễ sai). Siết regex fentanyl (chỉ miếng dán) và ghi rõ pemetrexed C34 gồm cả ung thư phổi tế bào nhỏ.
Chưa làm từ nguồn 3: KS ngoại trú ≥2 đợt/quý (cần gộp theo bệnh nhân + quý), CT bụng rộng rãi (mơ hồ), cặp kháng histamin cùng ngày, "thuốc hàm lượng ít cạnh tranh" (nguồn ghi "xem xét"/"bỏ"), các nhóm giường hồi sức/đẻ/phaco, PHCN/YHCT theo bệnh. Tổng quy tắc 296.

## Nguồn 5 và Phụ lục 9 — đọc 12/2026
- Nguồn 5 "DVKT – ICD 10 trong thanh toán BHYT": đọc toàn bộ 265,492 ký tự (sheet chỉ định CLS theo bệnh lý ngoại trú + sheet nội trú; ~48 mục CLS). Là ánh xạ chỉ định CLS–ICD theo hướng dẫn điều trị (QĐ BYT), chỉ vài mục viện dẫn TT 35/2016 hay TT 50/2017 (HbA1c, CRP). QUYẾT ĐỊNH: không tạo quy tắc "CLS không có ICD phù hợp" hàng loạt từ nguồn này (căn cứ hướng dẫn điều trị, dễ báo sai); các mục có căn cứ thanh toán (HbA1c 90 ngày, CRP/Procalcitonin, Troponin, AFP, acid uric) đã có quy tắc. Class: hướng dẫn chuyên môn.
- Phụ lục 9 nguồn 1: đọc toàn bộ 48 chuyên đề; ánh xạ ngữ nghĩa trong `docs/bhyt/pl9-matrix.md` (COVERED 23, PARTIAL 11, NOT_DONE 10, EXTERNAL 2, BLOCKED 1, NOT_EXECUTABLE 1).

## Đối chiếu MA_PTTT / T_TRANTT (12/2026) — nguồn: "Quyết định 3556 sửa đổi chuẩn dữ liệu QĐ 130, 4750, 3176" (Bảng 2, Bảng 3, Bảng 1 — đã đọc nguyên văn từ bản xlsx)
- `MA_PTTT` (XML2 thuốc, XML3 DVKT/VTYT): "1" = thanh toán theo phí dịch vụ; "2" = theo định suất; "3" = theo trường hợp bệnh (DRG). ⇒ công thức tiền theo dòng (đơn giá × số lượng) chỉ áp dụng khi mã = 1; khác 1 thì số tiền nghi vấn = null (đúng như `bhyt-amount-guard.ts`). `T_BHTT_GDV` (Bảng 1) = T_BHTT của các dòng MA_PTTT="1" (khoản ngoài định suất/DRG).
- `T_TRANTT` (XML3): bản cũ = mức thanh toán tối đa (45 tháng lương cơ sở) của gói VTYT trong một lần thực hiện DVKT theo TT 04/2017; bản sửa đổi = mức thanh toán BHYT của VTYT theo Thông tư danh mục/tỷ lệ/điều kiện thanh toán VTYT; `DON_GIA_BH = T_TRANTT` nếu `DON_GIA_BV > T_TRANTT`, ngược lại `DON_GIA_BH = DON_GIA_BV`. Hai phiên bản khác nghĩa ⇒ KHÔNG dùng `max_pay` để kết luận tiền cho tới khi xác định phiên bản áp dụng theo ngày dữ liệu (NOT_DONE). Đã sửa chú thích trường `max_pay`.
- `MA_PTTT_QT` (XML1: mã PT/TT quốc tế ICD-9 CM; XML3: mã dịch vụ/tiền khám/tiền giường/vận chuyển/chuyển mẫu, hậu tố `_GT` gây tê, `_TB` không thực hiện được) là trường KHÁC với `MA_PTTT`.

## Đối chiếu bổ sung ngày 14/12/2026

Đọc phần Danh mục 2 của 17/VBHN-BYT (bản OCR, có lỗi nhận dạng), Điều 2 TT 39/2024/TT-BYT và bảng tổng hợp DVKT có điều kiện của đơn vị. Đã nhận diện các mục 5 (ống nội khí quản hai nòng), 9 (đa ký hô hấp), 39 (tập nuốt) và 51 (IVUS/FFR). Giữ PARTIAL vì chưa kiểm chứng được toàn bộ ngoại lệ và cập nhật sau bản hợp nhất. Các mã ICD dùng để tìm dữ liệu trong hồ sơ, không thay thế chẩn đoán hoặc đánh giá chỉ định.

- Mục 39. Bản OCR đọc được rối loạn nuốt và mốc 05, bảng đối chiếu ghi rõ 05 lần cho một lượt. Từ 01/01/2025, chỉ nhắc đối chiếu khi cộng được hơn 5 lần trên cùng mã lượt, ngày thực hiện trong đợt, tên chuẩn “Tập nuốt”, đơn vị lần, số lượng nguyên dương. Không hồi tố đợt bắt đầu trước mốc này. Không kết luận xuất toán hoặc suy ra tiền từ số lần. Chưa bao phủ tên khác, mã gộp, ca chuyển tiếp, trùng bản ghi hay thay đổi văn bản sau đó.
- Mục 18. OCR thiếu dòng tổng số DVKT PHCN. Bảng tổng hợp nêu 6 dịch vụ/ngày, tối đa 4 kỹ thuật vật lý trị liệu và 3 kỹ thuật khác. Chưa có danh mục phân loại và xác nhận đơn vị đếm. Chưa đưa các ngưỡng này vào quy tắc tự động.

## Bổ sung đối chiếu PHCN ngày 14/12/2026

Đã đọc trực tiếp TT 25/2026/TT-BYT trang 4 và 6. Điều 3 khoản 1 duy trì Phụ lục 01 TT 23/2024/TT-BYT đến hết 31/12/2027, chuyển sang Phụ lục 02 từ 01/01/2028. Theo Điều 6 khoản 2, Điều 3 có hiệu lực từ 01/07/2026. Đây là căn cứ cho thời kỳ danh mục, không quy định các ngưỡng PHCN.

Đã kiểm tra cột Mã 23 và tiêu đề các phần thuộc Chương XVII của bản danh mục kỹ thuật hệ thống. Có đủ 252 mã 17.1 đến 17.252, trong đó phần A (17.1–17.30) và G (17.157–17.166) là vật lý trị liệu. Hai mã bổ sung BS không được tự gộp. Chưa xác nhận đầy đủ các ánh xạ mã HIS riêng.

DVKT_REHAB_DAILY sàng lọc chuyên đề 3.7 và 3.101 theo mục 18 Danh mục 2. Các mốc tổng 6, vật lý trị liệu 4, khác 3 được đối chiếu với bảng điều kiện của đơn vị. Bản OCR chưa đọc rõ dòng tổng 6, chưa đủ căn cứ nghiệm thu. Chỉ đếm mã khác nhau trong một lượt và một ngày thực hiện, không cộng số lần lặp thành số kỹ thuật. Đây là cận dưới phục vụ đối chiếu. Nếu có lặp và cận dưới chưa vượt thì báo thiếu dữ liệu. Chỉ áp dụng cho ngày thực hiện từ 01/01/2025 đến 31/12/2027, đơn vị lần, có mã lượt và ngày vào phù hợp. Không tính tiền, không suy diễn điều kiện về chứng chỉ hành nghề của 3.6.


## Đối chiếu ngày 15/12/2026

Xem [51 mục và các điều khoản đã đọc](topic-51-review.md). Phụ lục TT 39/2024/TT-BYT trang 13 xác nhận đủ ba ngưỡng PHCN 6/4/3. Cập nhật này thay ghi chú thiếu số 6 ở bản OCR trên. Chưa giải quyết toàn bộ điều kiện tính lặp và phạm vi hành nghề.
