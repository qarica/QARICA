# Phân loại nguồn căn cứ của quy tắc runtime

Sinh bằng `node scripts/gen-bhyt-rule-evidence.mjs` (399 quy tắc). Phân loại theo **văn bản nguồn quy tắc tự nêu** (`basis`/mô tả), KHÔNG phải kết quả xác minh. Chỉ `VERIFIED` (đã đối chiếu văn bản gốc, `bhyt-rule-legal.ts`) mới là căn cứ pháp lý đã xác minh; `LAW_CITED` chỉ nghĩa là quy tắc có trích dẫn số hiệu văn bản mà hệ thống chưa đọc lại. `outcome` lấy từ `ruleAssurance`: mọi quy tắc không phải DETERMINISTIC chỉ là REVIEW_REQUIRED (cảnh báo cần đối chiếu, không kết luận xuất toán).

- Theo loại nguồn tự nêu: {"LAW_CITED":189,"NOTICE":11,"NONE":122,"PROFESSIONAL":77}
- Theo trạng thái xác minh: {"UNVERIFIED":325,"VERIFIED":14,"PARTIAL":60}
- Theo outcome: {"REVIEW_REQUIRED":382,"FAIL":17}

| Quy tắc | Nhóm | Loại nguồn tự nêu | Xác minh | Outcome | Nguồn tự nêu (rút gọn) |
|---|---|---|---|---|---|
| PRICE_ABOVE_NQ | core | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu đơn giá đề nghị thanh toán với đơn giá trúng thầu/giá dịch vụ được cơ quan có thẩm quyền phê |
| ICD_MISSING | core | NOTICE | UNVERIFIED | REVIEW_REQUIRED | (guide) Kiểm tra thiếu mã bệnh chính (MA_BENH_CHINH) hoặc thiếu mã bệnh bắt buộc đi kèm theo chuẩn dữ liệu đầu |
| ICD_MISMATCH | core | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| ICD_CONTRAINDICATED | core | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu mã bệnh của người bệnh với danh mục/điều kiện chống chỉ định của DVKT, thuốc hoặc VTYT (như  |
| TECHNIQUE_NOT_APPROVED_FOR_DEPT | core | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DUPLICATE_ITEM | core | NONE | UNVERIFIED | FAIL |  |
| NOT_CONCURRENT | core | NOTICE | UNVERIFIED | REVIEW_REQUIRED | (guide) Rà soát các cặp DVKT/xét nghiệm/thủ thuật không thanh toán đồng thời trong cùng ngày/đợt điều trị theo |
| LIMIT_EXCEEDED | core | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Kiểm tra số lượng (SO_LUONG_BV) hoặc tần suất thực hiện so với giới hạn/định mức của dịch vụ, thuốc, V |
| EXAM_WITH_ENT_ENDOSCOPY | core | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EXAM_REPEATED_SPECIALTY | core | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu quy định về công khám bệnh và khám thêm chuyên khoa trong cùng lần đến khám/đợt điều trị (TT |
| VTYT_DVKT_LINK_MISMATCH | core | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu mã DVKT đi kèm (MA_DICH_VU trên Bảng 3 hoặc DVKT cùng đợt) với danh sách mã DVKT liên kết và |
| XML_BED_CODE_FORMAT | xml | LAW_CITED | VERIFIED | FAIL | (guide) Kiểm tra định dạng và cấu trúc mã giường (MA_GIUONG) theo chuẩn dữ liệu đầu ra hiện hành (QĐ 130/QĐ-BY |
| XML_ICD_MAIN_MULTIPLE | xml | LAW_CITED | VERIFIED | FAIL | (guide) Kiểm tra trường mã bệnh chính (MA_BENH_CHINH): mỗi đợt KCB chỉ ghi 01 mã bệnh chính; nếu có nhiều mã t |
| XML_ICD_SECONDARY_OVER_12 | xml | NONE | VERIFIED | FAIL |  |
| XML_COPAY_OVER_6TLCS | xml | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu số tiền cùng chi trả lũy kế trong năm tài chính (tính cả trường hợp thay đổi mức lương cơ sở |
| XML_FIELD_TOO_LONG | xml | LAW_CITED | UNVERIFIED | FAIL | (guide) Kiểm tra độ dài ký tự của các trường dữ liệu XML so với kích thước tối đa quy định tại các bảng chỉ ti |
| XML_ICD_SEPARATOR | xml | LAW_CITED | VERIFIED | FAIL | (guide) Kiểm tra ký tự phân cách giữa các mã bệnh nhiều mã (như MA_BENH_KT, MA_BENH_YHCT trên Bảng 1, Bảng 7,  |
| XML_ICD_OTHER_OVERLAP | xml | NONE | UNVERIFIED | FAIL |  |
| XML_HUYEN_NOT_NULL | xml | LAW_CITED | UNVERIFIED | FAIL | (guide) Kiểm tra chỉ tiêu mã huyện/đơn vị hành chính cư trú trên dữ liệu XML theo chuẩn QĐ 3176/QĐ-BYT và sửa  |
| XML_DOITUONG_KCB_INVALID | xml | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu mã đối tượng đến KCB (MA_DOITUONG_KCB) với Danh mục mã đối tượng đến khám bệnh, chữa bệnh th |
| XML_DOITUONG_KCB_REDUCED_BENEFIT | xml | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu mã đối tượng KCB (MA_DOITUONG_KCB), mức hưởng (MUC_HUONG) và lộ trình/tỷ lệ hưởng khi KCB ng |
| XML_CHRONIC_VISIT_TYPE_01 | xml | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Kiểm tra mã loại KCB (MA_LOAI_KCB) và số lượt khám đối với bệnh mạn tính theo chuẩn dữ liệu QĐ 130/475 |
| XML_TOTAL_BALANCE | xml | LAW_CITED | PARTIAL | FAIL | (guide) Kiểm tra công thức cân đối chi phí trên Bảng 1 theo chuẩn QĐ 3176/QĐ-BYT và QĐ 3556/QĐ-BYT: T_TONGCHI_ |
| XML_PP_DIEU_TRI_BLANK | xml | LAW_CITED | UNVERIFIED | FAIL | (guide) Kiểm tra trường phương pháp điều trị (PP_DIEU_TRI) theo chuẩn QĐ 130/QĐ-BYT, QĐ 4750/QĐ-BYT, QĐ 3176/Q |
| XML_TRANSFER_IN_INCOMPLETE | xml | LAW_CITED | UNVERIFIED | FAIL | (guide) Kiểm tra thông tin chuyển cơ sở KCB đến (MA_NOI_DI / MA_CSKCB_DI, phiếu chuyển theo Phụ lục VI Thông t |
| XML_TRANSFER_OUT_MISMATCH | xml | LAW_CITED | UNVERIFIED | FAIL | (guide) Đối chiếu mã nơi chuyển đến (MA_NOI_DEN / MA_CSKCB_DEN) với mã loại ra viện (MA_LOAI_RV = 2 hoặc 5) và |
| DQ_RESULT_BEFORE_ORDER | dq | LAW_CITED | UNVERIFIED | FAIL | (guide) Đối chiếu giờ y lệnh và giờ trả kết quả trên HIS/LIS; sửa thời điểm sai trước khi gửi cổng (Tiết 2.6 K |
| DQ_RESULT_AFTER_DISCHARGE | dq | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DQ_ORDER_OUTSIDE_STAY | dq | NONE | UNVERIFIED | FAIL |  |
| DQ_ADMIT_AFTER_DISCHARGE | dq | NONE | UNVERIFIED | FAIL |  |
| DQ_CLS_NO_RESULT_DATE | dq | NONE | UNVERIFIED | FAIL |  |
| DQ_INVALID_GENDER | dq | LAW_CITED | VERIFIED | FAIL | (guide) Mã hóa lại giới tính: 1 nam, 2 nữ, 3 chưa xác định theo chuẩn dữ liệu đầu ra hiện hành (QĐ 130/QĐ-BYT, |
| DQ_ZERO_TREAT_DAYS | dq | LAW_CITED | VERIFIED | REVIEW_REQUIRED | (guide) Nội trú: SO_NGAY_DTRI = ngày ra − ngày vào, cộng 1 theo các trường hợp đặc biệt; ngoại trú ghi số ngày |
| DQ_EXAM_AFTER_DEATH | dq | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DQ_TREAT_DAYS_MISMATCH | dq | NOTICE | VERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu SO_NGAY_DTRI theo MA_LOAI_KCB, phiên bản chuẩn được cổng giám định áp dụng và quy định chuyể |
| DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE | dq | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_SUFFIX_CODE_CHECK | dq | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Rà soát mã dịch vụ kỹ thuật có hậu tố _TB (ngừng thực hiện do diễn biến bệnh/thể trạng người bệnh) hoặ |
| REFERRAL_ONE_YEAR_CONDITION_CHECK | dq | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu mã ICD-10 và tình trạng bệnh lý với danh mục bệnh được sử dụng phiếu chuyển cơ sở khám bệnh, |
| BED_STATISTICAL_EXCESS | inpatient | NONE | VERIFIED | REVIEW_REQUIRED |  |
| BED_SHORT_STAY | inpatient | LAW_CITED | VERIFIED | REVIEW_REQUIRED | (guide) ≤ 4 giờ: không tính tiền giường (tính khám + DVKT + thuốc). Trên 4 giờ đến dưới 24 giờ: chỉ 01 giường  |
| BED_FOLDING_FULL_PRICE | inpatient | NONE | VERIFIED | REVIEW_REQUIRED |  |
| BED_MULTI_DEPT_DAY_OVER | inpatient | NONE | VERIFIED | REVIEW_REQUIRED |  |
| BED_NO_CARE_DAY | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| BED_EARLY_DISCHARGE | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| BED_SURGICAL_PRICE_BEFORE_SURGERY | inpatient | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) Thời gian điều trị trước phẫu thuật áp giá giường nội khoa (TT 39/2024 Điều 4c khoản 14). Đối chiếu ng |
| BED_SURGICAL_PRICE_NO_PROCEDURE | inpatient | NONE | PARTIAL | REVIEW_REQUIRED |  |
| BED_SURGICAL_PRICE_OVER_10_DAYS | inpatient | NONE | PARTIAL | REVIEW_REQUIRED |  |
| BED_OVER_CAPACITY | inpatient | NONE | PARTIAL | REVIEW_REQUIRED |  |
| BED_SHARED_UNDERPAID_RATIO | inpatient | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) Đối chiếu bệnh án và sơ đồ giường: nếu thực tế 2 người/1 giường thì TYLE_TT_DV = 50, từ 3 người = 33.  |
| BED_DAILY_TURNOVER_OVER_6 | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| BED_DELIVERY_OVER_NORM | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EXAM_IN_INPATIENT_WARD | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EXAM_EMERGENCY_ADMIT | inpatient | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Vào thẳng khoa cấp cứu/hồi sức không qua khoa khám bệnh thì không tính tiền khám (TT 39/2024 Điều 4b). |
| EXAM_PICKUP_ONLY | inpatient | NONE | VERIFIED | REVIEW_REQUIRED |  |
| EXAM_OVER_CAPACITY | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EXAM_AFTER_INPATIENT | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EXAM_CHRONIC_UNDER_3W | inpatient | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EXAM_SECOND_SPECIALTY_FULL_PRICE | examfee | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 39/2024/TT-BYT Điều 4b khoản 3: cùng một lần đến khám tại một cơ sở, khám thêm chuyên khoa khác thì |
| EXAM_VISIT_RATIO_SCALE | examfee | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) QĐ 3556 (sửa đổi TYLE_TT_DV): tiền khám ghi 100 cho lần 1, 30 cho lần 2–4, 10 cho lần 5, 0 từ lần 6. L |
| LAB_PAIR_CBC_WITH_HEMATOGRAM | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: huyết đồ nằm trong tổng phân tích tế bào máu |
| LAB_PAIR_CBC_WITH_MANUAL_PLATELET | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: tiểu cầu đã có trong tổng phân tích tế bào máu |
| LAB_PAIR_RETICULOCYTE_WITH_HEMATOGRAM_MARROW | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: hồng cầu lưới đã nằm trong huyết đồ/tủy đồ |
| LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: nhuộm soi nằm trong quy trình nuôi cấy |
| LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: calci ion hóa nội suy từ xét nghiệm khác |
| LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: máy khí máu có sẵn chức năng điện giải, lactat, calci ion hóa |
| LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: NS1 và IgM/IgG không cần làm đồng thời |
| LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: Chlamydia test nhanh làm đồng thời với nhuộm soi viêm âm đạo |
| LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: nội soi dạ dày có sinh thiết đã bao gồm test chẩn đoán H. pylori |
| LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: quy trình nội soi dạ dày có sinh thiết đã bao gồm chẩn đoán H. pylori |
| LAB_PAIR_OXYGEN_WITH_VENTILATOR | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 1904/QĐ-BYT: oxy nằm trong quy trình kỹ thuật thở máy (chuyên đề thuốc) |
| LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | Khoản 4 Điều 3 TT 30/2018/TT-BYT: thuốc tê, mê trong cơ cấu phẫu thuật, thủ thuật (chuyên đề thuốc) |
| LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 2482/QĐ-BYT: thuốc chống đông trong cơ cấu thận nhân tạo (chuyên đề thuốc) |
| LAB_PAIR_OXYTOCIN_IN_DELIVERY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | Khoản 4 Điều 3 TT 30/2018/TT-BYT: oxytocin trong cơ cấu giá đẻ (chuyên đề thuốc) |
| LAB_PAIR_VITAMIN_K1_IN_DELIVERY | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề thuốc: vitamin K1 trong đẻ thường, mổ lấy thai |
| LAB_PAIR_MRI_CONTRAST_IN_PRICE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề thuốc: thuốc cản quang trong cơ cấu giá chụp MRI có thuốc |
| LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề XN.CC.0001 (6.68): cartridge trong cơ cấu giá xét nghiệm Xpert; văn bản gốc CHƯA đối chiếu trong QAR |
| LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề VTYT: VTYT tiêm truyền cùng ngày với dịch vụ tiêm, truyền của người bệnh nội trú |
| LAB_INTERVAL_LIPID_PANEL_60D | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3879/QĐ-BYT: điều trị rối loạn lipid bằng lối sống sau 2–3 tháng (chuyên đề xét nghiệm) |
| LAB_INTERVAL_LIVER_ENZYME_90D_CHRONIC | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | CV 900/BHXH-GĐ1, CV 213/BHXH-GĐ1: định mức 3 tháng cho người bệnh ngoại trú ĐTĐ, THA (nguồn 3 STT 134) |
| LAB_INTERVAL_CBC_180D_CHRONIC | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Định mức thanh toán 6 tháng cho người bệnh ngoại trú ĐTĐ, THA (chuyên đề xét nghiệm) |
| LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: giảm trừ khi làm dưới 01 năm mà không có bệnh lý thận |
| LAB_INTERVAL_HBV_VIRAL_LOAD_90D | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT39/2024 DM2 mục 87: theo mốc điều trị và ngoại lệ; 90 ngày chỉ là mốc sàng lọc cũ |
| LAB_INTERVAL_HCV_VIRAL_LOAD_140D | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT39/2024 DM2 mục 88: theo mốc điều trị; 140 ngày chỉ là mốc sàng lọc cũ |
| LAB_INTERVAL_HBA1C_90D | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT39/2024 DM2 mục 84: mốc 90 ±3 ngày, ngoại lệ thai kỳ điều trị insulin và các điều kiện khác cần hồ sơ |
| LAB_INTERVAL_AFP_90D_NO_LIVER_CA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 2065/QĐ-BYT, QĐ 3129/QĐ-BYT: theo dõi AFP mỗi 3 tháng, 1 tháng ở bệnh nhân ung thư gan (chuyên đề xét nghiệ |
| LAB_INTERVAL_URIC_ACID_90D | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: định mức 90 ngày với dữ liệu ngoại trú (trừ trường hợp đúng chỉ định) |
| LAB_INTERVAL_DIALYSIS_CBC_30D | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm người bệnh thận nhân tạo chu kỳ |
| LAB_INTERVAL_DIALYSIS_3M | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Sổ tay chuyên đề giám định (hướng dẫn giám định, văn bản gốc chưa xác định): người bệnh thận nhân tạo chu kỳ l |
| LAB_INTERVAL_DIALYSIS_6M | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Sổ tay chuyên đề giám định (hướng dẫn giám định, văn bản gốc chưa xác định): người bệnh thận nhân tạo chu kỳ l |
| LAB_INTERVAL_UACR_90D | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | CV 8101/BYT-KCB, QĐ 2388/QĐ-BYT: tần suất tối thiểu 1–4 lần/năm theo phân loại G/A (≥ 4 lần/năm chỉ ở G4–G5 ho |
| LAB_INTERVAL_PALONOSETRON_7D | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc: không lặp lại liều trong vòng 7 ngày (chuyên đề thuốc) |
| LAB_INTERVAL_RANIBIZUMAB_28D | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng: khoảng cách hai liều tiêm cùng một mắt tối thiểu 4 tuần (chuyên đề thuốc) |
| LAB_NEED_PRO_BNP_NO_HEART_FAILURE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT chỉ tiêu 83 danh mục 2 (theo chuyên đề tth XN.SC.0018; văn bản gốc chưa đối chiếu) |
| LAB_NEED_BNP_NO_HEART_FAILURE_RENAL | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (theo chuyên đề tth XN.SC.0007; văn bản gốc chưa đối chiếu) |
| LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 320/QĐ-BYT (quy trình kỹ thuật hóa sinh) theo chuyên đề tth XN.SC.0002 — chưa phải điều kiện thanh toán |
| LAB_NEED_PIVKA_NO_LIVER_TUMOR | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (theo chuyên đề tth XN.SC.0017; văn bản gốc chưa đối chiếu) |
| LAB_NEED_COOMBS_NO_HEMOLYSIS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 2017/QĐ-BYT (quy trình kỹ thuật) theo chuyên đề tth XN.SC.0012 — chưa phải điều kiện thanh toán |
| LAB_NEED_LIPID_PANEL_NO_DISORDER | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: không phù hợp chỉ định ở người bệnh không có chẩn đoán rối loạn lipid và không dùng thuố |
| LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: HBsAg/HCV Ab test nhanh sai chỉ định ở người bệnh không có bệnh gan |
| LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: nuôi cấy vi khuẩn không nhằm mục đích điều trị (không dùng kháng sinh) |
| LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: nuôi cấy vi nấm không nhằm mục đích điều trị (không dùng kháng nấm) |
| LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: định nhóm máu ở người bệnh không truyền máu, không phẫu thuật trong cùng đợt |
| LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: đông máu cơ bản sai chỉ định ở người bệnh không truyền máu, không có phẫu thuật nặng |
| LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT39/2024 phụ lục DM2 STT sửa đổi 45, mục 100 TT35; đối chiếu trang 21 phụ lục và VBHN17 trang 50; ICD là ánh  |
| LAB_NEED_FROZEN_SECTION_NO_SURGERY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3338/QĐ-BYT, QĐ 5199/QĐ-BYT (nguồn 3 STT 129; văn bản gốc chưa đối chiếu trực tiếp) |
| LAB_NEED_EEG_NO_NEURO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3154/QĐ-BYT (nguồn 3 STT 140; quy trình kỹ thuật, không chắc là điều kiện thanh toán) |
| LAB_NEED_HYPOTHERMIA_THERAPEUTIC | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: Hạ thân nhiệt chỉ huy); ánh xạ ICD do QARICA suy từ tên bệnh trong văn b |
| LAB_NEED_BLADDER_PRESSURE_NEURO | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: Đo áp lực bàng quang); ánh xạ ICD do QARICA suy từ tên bệnh trong văn bả |
| LAB_NEED_SPASTICITY_BOTULINUM_PHENOL | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT và TT 35/2016/TT-BYT (DVKT có điều kiện: tiêm Botulinum vào điểm vận động; phong bế thần kin |
| LAB_NEED_CARDIAC_MRI_MYOCARDIUM | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: CHT bệnh lý cơ tim; CHT tim đánh giá khuếch tán sức căng); ánh xạ ICD do |
| LAB_NEED_CARDIAC_MRI_CONGENITAL | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: CHT tim đánh giá bệnh lý tim bẩm sinh); ánh xạ ICD do QARICA suy từ tên  |
| LAB_NEED_CORONARY_MRI | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: CHT động mạch vành); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhận |
| LAB_NEED_THALASSEMIA_GENE_TEST | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: gen Thalassemia, PCR); nghi ngờ bệnh chưa có ICD xác định nên chỉ đối ch |
| LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: Định lượng yếu tố XIII); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác n |
| LAB_NEED_HER2_GENE_NO_CANCER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: đột biến gen Her 2); không thay thế đối chiếu mô bệnh học (ung thư phổi  |
| LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: hóa mô miễn dịch tủy xương); ánh xạ ICD do QARICA suy từ tên bệnh, cần x |
| LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: điện di miễn dịch huyết thanh); ánh xạ ICD do QARICA suy từ tên bệnh, cầ |
| LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: lọc máu hấp phụ bằng quả lọc resin); ánh xạ ICD (chương ngộ độc T36–T65) |
| LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: tập mạnh cơ đáy chậu); điều kiện sau phẫu thuật/xạ trị cần hồ sơ, ICD ch |
| LAB_NEED_PICCO_NO_SHOCK | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: PiCCO — sốc không đáp ứng truyền dịch); điều kiện đáp ứng dịch cần hồ sơ |
| LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: điều trị bơm tắc/tiêm trực tiếp qua da số hóa xóa nền); ánh xạ ICD do QA |
| LAB_NEED_TEE_NO_CARDIAC_INDICATION | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: siêu âm tim qua thực quản); ánh xạ ICD do QARICA suy từ tên bệnh; chỉ đị |
| LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: Body Plethysmography); ánh xạ ICD do QARICA suy từ tên bệnh, cần xác nhậ |
| LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: chụp động mạch vành — NMCT, đau thắt ngực, sau cấp cứu ngừng tuần hoàn,  |
| LAB_NEED_CORONARY_CT_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: CLVT động mạch vành — nghi bệnh mạch vành, đau ngực sau CABG/stent); ánh |
| LAB_NEED_RF_ABLATION_NO_ARRHYTHMIA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: điều trị rối loạn nhịp phức tạp bằng sóng cao tần — nhịp nhanh nhĩ/cuồng |
| LAB_NEED_VIDEO_EEG_NO_EPILEPSY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT, VBHN 17 Danh mục 2 (điện não đồ video: động kinh lần đầu/kháng thuốc/EEG không rõ; nghi độn |
| LAB_NEED_DSA_EPISTAXIS_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: chụp và nút mạch điều trị chảy máu mũi số hóa xóa nền — sau chấn thương/ |
| LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện, đối chiếu VBHN 17/VBHN-BYT Danh mục 2 mục 10 ngày 16/12/2026: ho máu hoặ |
| LAB_NEED_BURN_BATH_NO_BURN_DX | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_NEED_BOTULINUM_BLADDER_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: tiêm botulinum vào cơ thành bàng quang — bàng quang tăng hoạt nguyên phá |
| LAB_NEED_HYPERBARIC_OXYGEN_NO_WOUND | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: oxy cao áp điều trị vết thương mạn tính — không liền sau 6 tuần; thời gi |
| LAB_NEED_SWALLOW_TRAINING_NO_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: tập nuốt — sau PT/xạ trị miệng-hầu-thực quản, TBMMN/CTSN, bại liệt/viêm  |
| LAB_NEED_VORTEX_BATH_NO_SUDECK | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT (DVKT có điều kiện: điều trị bằng bồn xoáy hoặc bể sục — hội chứng đau loạn dưỡng/Sudeck hoặ |
| LAB_NEED_EGD_WITH_HEART_FAILURE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3805/QĐ-BYT (quy trình 14, 15, 63, 64): chống chỉ định NS thực quản-dạ dày-tá tràng với suy tim, trừ phát h |
| LAB_NEED_RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 1981/QĐ-BYT (Hô hấp): chỉ định ở bệnh phổi tắc nghẽn mạn tính, bệnh phổi mạn khác giai đoạn ổn định; giai đ |
| LAB_NEED_TROPONIN_NO_CARDIAC | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: troponin không phù hợp ở người bệnh không có các bệnh lý tim mạch |
| LAB_NEED_PRO_GRP_NO_SCLC | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề xét nghiệm: Pro-GRP chỉ thực hiện cho người bệnh ung thư biểu mô phổi tế bào nhỏ |
| LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT: alpha chymotrypsin thanh toán cho phù nề do chấn thương, phẫu thuật, bỏng |
| LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 24/2025/TT-BYT Điều 1 khoản 6 điểm b (STT 88a, cột 5: thanh toán trong trường hợp người bệnh tiên lượng thở |
| LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 24/2025/TT-BYT Điều 1 khoản 6 điểm b (STT 97a, cột 5: thanh toán trong trường hợp phẫu thuật sọ não) — đã đ |
| LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 24/2025/TT-BYT Điều 1 khoản 6 điểm b (STT 174a: thanh toán khi thực hiện DVKT phẫu thuật đặt điện cực sâu đ |
| LAB_NEED_HLA_TYPING_NO_TRANSPLANT | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Danh mục 2, STT 172–173 (TT 39/2024) — đã đọc văn bản gốc (OCR) và đối chiếu điều kiện thực t |
| LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Danh mục 2 (CD25) — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy từ tên bệnh |
| LAB_NEED_C_DIFFICILE_NO_DIARRHEA | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Danh mục 2 (Clostridium) — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy từ tên bệnh |
| LAB_NEED_COLONY_CULTURE_NO_DX | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Danh mục 2 (colony forming culture) — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy từ t |
| LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 14/VBHN-BYT Phụ lục 01 STT 141 — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy ra |
| LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 14/VBHN-BYT Phụ lục 01 STT 142 — đã đọc văn bản gốc (OCR); ánh xạ ICD do QARICA suy ra |
| LAB_NEED_Y90_MICROSPHERE_NO_LIVER_CANCER | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 24/2025/TT-BYT Điều 1 khoản 6, STT 330 — đã đọc văn bản gốc (PDF có lớp chữ); áp dụng theo tt24Applicabilit |
| LAB_NEED_CATIONIC_EMULSION_NO_OCULAR_SURFACE_PROCEDURE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 14/VBHN-BYT Phụ lục 01 STT 253 — đã đọc văn bản gốc (OCR, ảnh trang cùng trang 26); danh sách tên thủ thu |
| LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Danh mục 2 — đã đọc văn bản gốc (OCR, dòng 'bản chất khối u'); điều kiện tiên quyết kiểm tron |
| LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Danh mục 2 — đã đọc văn bản gốc (OCR, dòng 'kết quả xét nghiệm kháng thể bất thường dương tín |
| DRUG_INDIC_GINKGO_OUT_OF_SCOPE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 36/2015/TT-BYT (theo sổ tay chuyên đề thuốc #11) |
| DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | CV 1455/QLD-ĐK ngày 02/3/2022; TT 30/2018/TT-BYT (theo sổ tay chuyên đề thuốc #3) |
| DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 01/2020/TT-BYT, TT 20/2022/TT-BYT (theo sổ tay chuyên đề thuốc #19) |
| DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT (theo sổ tay chuyên đề thuốc #20) |
| DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | HDSD thuốc; QĐ 3312/QĐ-BYT ngày 07/8/2015 (theo sổ tay chuyên đề thuốc #40) |
| DRUG_INDIC_MYCOPHENOLATE_NOT_TRANSPLANT | labdrug | PROFESSIONAL | PARTIAL | REVIEW_REQUIRED | HDSD thuốc (theo sổ tay chuyên đề thuốc #64) |
| DRUG_INDIC_RITUXIMAB_NOT_NHL | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 20/2022/TT-BYT (theo sổ tay chuyên đề thuốc #68) |
| DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 20/2022/TT-BYT; HDSD thuốc (theo sổ tay chuyên đề thuốc #63, #73) |
| DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | TT 01/2020/TT-BYT (theo sổ tay chuyên đề thuốc #36) |
| DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | CV 5543/QLD-ĐK |
| DRUG_INDIC_NIMODIPINE_NOT_SAH | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT, TT 30/2018/TT-BYT, 5195/BYT-BH |
| DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT (Albumin); sheet Thuốc có ĐK mục 9 (T10.2024) |
| DRUG_INDIC_GALANMER_NOT_B12_ANEMIA | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Thông báo sau kỳ giám định (BHXH tỉnh, thuốc thường bị xuất toán: Galanmer); TT 30/2018, TT 20/2022 — ánh xạ I |
| DRUG_INDIC_OBIKITON_NOT_MALNUTRITION | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Thông báo sau kỳ giám định (Obikiton); TT 30/2018, TT 20/2022 — ánh xạ ICD do QARICA suy, cần khoa Dược xác nh |
| DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Thông báo sau kỳ giám định (A.T Calcium, Calcichew, Caldihasan, Pharmasmooth, Bonevit); QĐ 3879/QĐ-BYT — ánh x |
| DRUG_INDIC_ALFUZOSIN_NOT_BPH | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 01/2020/TT-BYT, TT 36/2015/TT-BYT |
| DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_INDIC_SILYMARIN_NOT_LIVER | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 30/2018/TT-BYT, TT 20/2022/TT-BYT |
| DRUG_CONTRA_CORYOL_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT, TT 30/2018/TT-BYT |
| DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc, Dược thư QG (chuyên đề thuốc, chưa đối chiếu văn bản gốc) |
| DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề thuốc) |
| DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT (chuyên đề thuốc; chưa đối chiếu cột điều kiện trên bản gốc) |
| DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề thuốc) |
| DRUG_INDIC_SGLT2_NOT_DM_CKD_HF | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề thuốc) |
| DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT (chuyên đề thuốc; chưa đối chiếu bản gốc) |
| DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc, Dược thư QG |
| DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc, Dược thư QG |
| DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc, Dược thư QG |
| DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_CONTRA_METFORMIN_CONTRAINDICATED | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT, TT 30/2018/TT-BYT |
| DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT; bảng 'CĐ thuốc' trong tài liệu T10.2024 (nguồn nội bộ, chưa đối chiếu bản ký gốc). I60–I69  |
| DRUG_INDIC_ERLOTINIB_NOT_NSCLC | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT; bảng 'CĐ thuốc' T10.2024 (nguồn nội bộ). C34 do QARICA suy từ vị trí ung thư |
| DRUG_INDIC_TRASTUZUMAB_NOT_HER2_CANCER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022/TT-BYT; bảng 'CĐ thuốc' T10.2024 (nguồn nội bộ). C50/C16 do QARICA suy từ vị trí ung thư |
| DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | VBHN 15/VBHN-BYT STT 401 (ảnh trang gốc); TT 20/2022/TT-BYT. C22/C73/C64 do QARICA suy từ vị trí ung thư |
| DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Danh mục thuốc giám định 2024 của khoa Dược (nguồn nội bộ, chưa đối chiếu bản ký gốc) |
| DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA | labdrug | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Danh mục thuốc giám định 2024 của khoa Dược (cột Mã ICD chẩn đoán: I25; I20) + bảng thanh toán STT 492 trong n |
| DRUG_CONTRA_IVABRADINE_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | CV 5749/QLD-ĐK ngày 27/4/2017 |
| DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 40/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_INDIC_OXYCODONE_NOT_CANCER | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 55/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 82/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_INDIC_PEGINTERFERON_NOT_HCV | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 279/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_INDIC_PEMETREXED_NOT_NSCLC_MESOTHELIOMA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 382/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_INDIC_ABIRATERONE_NOT_PROSTATE_CA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 403/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_INDIC_LEVONORGESTREL_IUS_NOT_MENORRHAGIA | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 20/2022 PL I STT 887/TT 30/2018 (nguồn 4: Cài cảnh báo thuốc và ICD 10) |
| DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc |
| DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề PL7 #9; không phải điều kiện thanh toán trong TT 20/2022) |
| DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề PL7 #2) |
| DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề PL7 #56) |
| DRUG_CONTRA_TIOGA_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề PL7 #59) |
| DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED | labdrug | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Hướng dẫn sử dụng thuốc (chuyên đề PL7 #52) |
| DRUG_INDIC_GEFITINIB_NOT_NSCLC | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 395. C34 do QARICA suy từ vị trí ung t |
| DRUG_INDIC_IMATINIB_NOT_CML_GIST | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 396. ICD của GIST do QARICA suy từ vị  |
| DRUG_INDIC_NILOTINIB_NOT_CML | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 397. C92.1 do QARICA suy |
| DRUG_INDIC_BENDAMUSTINE_OUT_OF_SCOPE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 347. ICD do QARICA suy |
| DRUG_INDIC_CETUXIMAB_OUT_OF_SCOPE | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 393. ICD do QARICA suy |
| DRUG_INDIC_VALGANCICLOVIR_NOT_CMV_TRANSPLANT | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 285. ICD do QARICA suy |
| DRUG_INDIC_APIXABAN_NOT_COVID | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 562. U07/B34.2 do QARICA suy |
| DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 287. U07/B34.2 do QARICA suy |
| DRUG_INDIC_ELTROMBOPAG_NOT_ITP | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 483. D69.3 do QARICA suy |
| DRUG_INDIC_SILIBININ_NOT_MUSHROOM_POISONING | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 142. T62 do QARICA suy |
| DRUG_INDIC_SUCCIMER_NOT_LEAD_POISONING | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 143. T56.0 do QARICA suy |
| DRUG_INDIC_SUGAMMADEX_NO_QUALIFYING_DX | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | VBHN 15/VBHN-BYT (hợp nhất TT 30/2018), đã đối chiếu ảnh trang gốc, STT 144. ICD do QARICA suy; chỉ báo thô |
| DRUG_SAFETY_ICD | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DRUG_P0_SOURCE_REVIEW | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DRUG_SAFETY_AGE | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Nguồn 3 STT 38: danh sách người bệnh ngoại trú cấp kháng sinh từ 2 đợt trong quý để rà soát chuyên môn |
| DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu PL I STT 683 và ghi chú nhóm PPI TT20: HDSD được cấp phép, hướng dẫn điều trị Bộ Y tế hoặc d |
| DRUG_SAFETY_PAIR | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Hai thuốc chống chỉ định phối hợp cùng ngày y lệnh hoặc khoảng ngày kê dùng ngoại trú giao nhau (QĐ 59 |
| DRUG_AGE_MAX_DIACEREIN | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DRUG_AGE_MAX_METHYLPHENIDATE | labdrug | LAW_CITED | VERIFIED | REVIEW_REQUIRED | (guide) VBHN 15 STT 933: quỹ BHYT thanh toán methylphenidat cho trẻ em dưới 16 tuổi, tại bệnh viện hạng đặc bi |
| DRUG_AGE_COLISTIN_UNDER_2_MONTHS | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DRUG_DOSE_OVER_LABEL_MAX | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_AFB_OVER_2_PER_DAY | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_CROSSMATCH_OVER_UNITS | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT26/2013/TT-BYT Điều 43 khoản 5: phân biệt chế phẩm máu, phương pháp hòa hợp và xét nghiệm bổ sung. S |
| LAB_LDL_WITH_LIPID_PANEL | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_CRP_WITH_PROCALCITONIN | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT39/2024, Danh mục 1 mục 7–8 (mục 11–12 TT35): CRP và Procalcitonin có điều kiện riêng; cùng ngày khô |
| DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DRUG_PAY_RATIO_OVER_CAP | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Tỷ lệ thanh toán tối đa theo danh mục thuốc: albumin 70%, đạm 3 ngăn 50%, glutathion 50% (TT 20/2022); |
| DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_CLOSED_SUCTION_OVER_BED_DAYS | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| LAB_PROCALCITONIN_OVER_ONCE_PER_DAY | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT39/2024, Danh mục 1 mục 8 (mục 12 TT35): khi theo dõi đáp ứng điều trị, tối đa 01 lần/24 giờ nếu sốc |
| VTYT_IV_CATHETER_OVER_DAYS | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| VTYT_IOL_OVER_EYES | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| BLOOD_PRICE_OVER_MAX | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Theo giá mua sắm vào nhưng không vượt quá mức giá tối đa theo QĐ 3833/2024/QĐ-BYT (thay thế mức giá tố |
| VTYT_PL01_OVER_PAY_CAP | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) VBHN 14/VBHN-BYT (TT 04/2017) Phụ lục 01 cột 5: mức thanh toán tối đa/1 đơn vị — khớp háng toàn phần 4 |
| VTYT_IOL_OVER_PRICE_CAP | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) TT 24/2025/TT-BYT (từ 01/9/2025; áp dụng cả đợt điều trị nếu ra viện từ ngày này): quỹ BHYT thanh toán |
| VTYT_STENT_MULTI_PAYMENT | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) TT 24/2025/TT-BYT Điều 1 khoản 3b (từ 01/9/2025): đặt nhiều stent mạch vành phủ thuốc thì stent thứ 2  |
| VTYT_TOTAL_OVER_45_SALARY | labdrug | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) TT 24/2025/TT-BYT Điều 1 khoản 3a: tổng chi phí thiết bị y tế cho một lần sử dụng dịch vụ kỹ thuật khô |
| VTYT_TENDER_EXPIRED_AT_ORDER | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| VTYT_OVER_DON_GIA_BH | labdrug | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu đơn giá đề nghị thanh toán với mức thanh toán BHYT thực tế (DON_GIA_BH) trên danh mục VTYT t |
| VTYT_OVERLAP_TENDER_MULTI_PRICE | labdrug | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| PTTT_MULTI_PROCEDURE_RATIO | pttt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Điều 4d khoản 2 TT 39/2024: xác định cùng lần phẫu thuật, kỹ thuật phát sinh ngoài quy trình, cùng kíp |
| PTTT_ENDODONTIC_NO_XRAY | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| CDHA_US_AFTER_DELIVERY | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| CDHA_CT64_MULTI_PER_DAY | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| CDHA_CT_CONTRAST_WITHOUT_DRUG | pttt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Theo TT 15/2018, chụp CT có thuốc cản quang thì tiền thuốc cản quang thanh toán riêng; không có thuốc  |
| DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE | pttt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 22/2023/TT-BYT (17/11/2023), PL3: DVKT truyền hóa chất tĩnh mạch STT 1181 áp dụng cho người bệnh ng |
| CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| CDHA_INTERVAL_ECG_90D_CHRONIC | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| CDHA_INTERVAL_DEXA_2Y | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| CDHA_INTERVAL_PET_CT_1Y | pttt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_DRUG_NOT_IN_CATALOG | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_DRUG_WRONG_GRADE | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Thuốc chỉ được quỹ BHYT thanh toán ở hạng bệnh viện quy định (TT 20/2022/TT-BYT); đối chiếu hạng cơ sở |
| REF_VTYT_NOT_IN_CATALOG | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_VTYT_PAY_SEPARATELY | ref | LAW_CITED | PARTIAL | REVIEW_REQUIRED | (guide) VTYT/thiết bị y tế này đã nằm trong cơ cấu giá dịch vụ nên không thanh toán riêng; giảm trừ. Lưu ý: TT |
| REF_VTYT_NO_PROCEDURE | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_VTYT_OVER_LIMIT | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_EQUIP_UNKNOWN_DEVICE | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Mã máy không thuộc danh mục thiết bị đã đăng ký (QĐ 3176/QĐ-BYT); sửa mã máy hoặc bổ sung danh mục thi |
| REF_EQUIP_NO_DEVICE | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Dịch vụ xét nghiệm/chẩn đoán hình ảnh phải có mã máy thực hiện (QĐ 3176/QĐ-BYT); bổ sung mã máy trên H |
| REF_EQUIP_INSPECTION_EXPIRED | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_EQUIP_OVER_CAPACITY | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Số lượt trong ngày vượt công suất tối đa của máy (TT 39/2024/TT-BYT định mức); rà log máy và số lượt t |
| REF_FILM_OVER_STOCK | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_STAFF_UNKNOWN | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_STAFF_LICENSE_EXPIRED | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_STAFF_OTHER_SITE | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_STAFF_OUT_OF_SCOPE | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Kỹ thuật không có trong danh mục phạm vi hành nghề (TT 32/2023/TT-BYT) của chức danh/chuyên khoa đã cấ |
| REF_CARD_OUTSIDE_VALIDITY | ref | NONE | VERIFIED | REVIEW_REQUIRED |  |
| REF_CARD_MULTI_PER_PATIENT | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_LAB_ALBUMIN_ABOVE_THRESHOLD | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 20/2022/TT-BYT và TT 37/2024/TT-BYT: albumin chỉ thanh toán khi albumin máu ≤ 2,5 g/dl (hoặc sốc, h |
| REF_LAB_METFORMIN_LOW_EGFR | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_GRADE_ZOLEDRONIC | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 20/2022: zoledronic được thanh toán cho ung thư di căn xương ở bệnh viện hạng ĐB, I, II; loãng xươn |
| REF_PTTT_NO_ANESTHESIA_PRICE | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_PTTT_GT_PRICE_AVAILABLE | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_DRUG_GRADE_CONDITION | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 20/2022 (Phụ lục I, cột ghi chú): thuốc chỉ được quỹ BHYT thanh toán khi dùng tại bệnh viện đúng hạ |
| REF_STAFF_NOT_BHYT_REGISTERED | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_STAFF_REG_DEPT_MISMATCH | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| REF_STAFF_REG_TIME_OUTSIDE | ref | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| EQUIP_INSPECTION_DEADLINE_2026 | ref | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Đối chiếu thông tin thiết bị y tế (Mẫu số 06/DM) với mốc kiểm định an toàn và tính năng kỹ thuật theo  |
| ADMIN_OUTPATIENT_EXAM_ONLY | admin | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| ADMIN_STAFF_SAME_TIME_MULTI_PATIENT | admin | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| ADMIN_EXAM_OVER_65_PER_DESK | admin | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 39/2024/TT-BYT Điều 4b khoản 5: đối chiếu bàn khám thực tế, số giờ tổ chức khám, tổng lượt BHYT và  |
| ADMIN_DRUG_DAYS_OVER_LIMIT | admin | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT 26/2025/TT-BYT Điều 6 khoản 8 (từ 01/7/2025): mỗi thuốc hóa dược kê ngoại trú tối đa 30 ngày; riêng |
| ADMIN_SARS_COV2_UNNAMED | admin | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) CV 1715/BHXH-CSYT (25/7/2025) mục 4: chỉ thanh toán xét nghiệm SARS-CoV-2 có tên cụ thể (RT-PCR xác đị |
| DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3805/QĐ-BYT quy trình 73 |
| DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT |
| DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3805/QĐ-BYT |
| DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | VBHN 17/VBHN-BYT Điều 4 |
| DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT gây mê khác |
| DVKT_PAIR_FNA_WITH_MGG_STAIN | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_EAR_MEDICATION_WITH_WAX_REMOVAL | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_BLADDER_WASH_WITH_CATHETER | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT |
| DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT |
| DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_LYMPH_DISSECTION_WITH_LIVER_RESECTION | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_LYMPH_DISSECTION_WITH_GASTRIC_SURGERY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT |
| DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT (DVKT có điều kiện: các DVKT châm tê) |
| DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PAIR_JOINT_ASPIRATION_INJECTION_CO_TAY | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PAIR_JOINT_ASPIRATION_INJECTION_HANG | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Cắt bỏ dây chằng vàng là một bước trong quy trình cố định cột sống (chuyên đề PTTT) |
| DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Quy trình nội soi tán sỏi niệu quản đã bao gồm đặt sonde JJ (chuyên đề PTTT) |
| DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | DVKT nằm trong quy trình của DVKT khác (chuyên đề PTTT) |
| DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Thay/tạo hình van 2 lá làm đồng thời với van động mạch chủ (chuyên đề PTTT) |
| DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Thay/tạo hình van 3 lá làm đồng thời với can thiệp khác trên tim (chuyên đề PTTT) |
| DVKT_PAIR_CABG_WITH_OTHER_CARDIAC | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Bắc cầu ĐMC–ĐMV làm đồng thời với can thiệp khác trên tim (chuyên đề PTTT) |
| DVKT_PAIR_PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT: thanh toán nối tụy ruột, không thanh toán thêm cắt thân đuôi tụy kèm theo |
| DVKT_PAIR_ENTROPION_WITH_ANESTHESIA | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 39/2024/TT-BYT Điều 4d khoản 11 (ngoại lệ chuyên khoa Mắt) |
| DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT (CV 4262/BHXH-CSYT): bệnh nhân thận nhân tạo cấp cứu không thanh toán thêm đặt catheter tĩnh mạ |
| DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT: bơm rửa phế quản không thanh toán thêm nội soi phế quản |
| DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT: không thanh toán thêm điện tâm đồ khi lập trình máy tạo nhịp |
| DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề PTTT: không thanh toán thêm thay băng bỏng |
| DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Quy trình test giãn phế quản đã bao gồm đo chức năng hô hấp (chuyên đề CĐHA) |
| DVKT_PAIR_XRAY_CHEST_TWO_VIEWS | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PAIR_XRAY_KNEE_TWO_VIEWS | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT |
| DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING | dvkt | PROFESSIONAL | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề DVKT (S054.1) |
| DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3906/QĐ-BYT quy trình số 8 và số 69 |
| DVKT_PAIR_KERATOMETRY_WITH_IOL_POWER_MEASUREMENT | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3906/QĐ-BYT quy trình số 88 |
| DVKT_PAIR_HYSTERECTOMY_WITH_ADNEXECTOMY | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 1377/QĐ-BYT quy trình số 30 |
| DVKT_PAIR_ESOPHAGECTOMY_WITH_JEJUNOSTOMY | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 4491/QĐ-BYT (STT 10) |
| DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | QĐ 3906/QĐ-BYT và QĐ 4068/QĐ-BYT (quy trình số 8, 18, 23, 68, 69, 70) |
| DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | TT 35/2016/TT-BYT Danh mục 2 STT 108; chuyên đề KT189_5 |
| DVKT_PAIR_STREPTOKINASE_WITH_PLEURAL_TAP | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | CV 4262/BHXH-CSYT (chuyên đề TINH.DV.74) |
| DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | CV 4262/BHXH-CSYT (chuyên đề cd_HUT_DOM) |
| DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY | dvkt | NOTICE | UNVERIFIED | REVIEW_REQUIRED | Chuyên đề giám định DVKT, Phụ lục 4 STT 11 (nạo vét hạch) |
| DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | Điểm a khoản 4 Điều 4 TT 35/2016/TT-BYT; khoản 1 Điều 4d TT 39/2024/TT-BYT |
| DVKT_PAIR_NERVE_HARVEST_WITH_NERVE_GRAFT | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | Điểm a khoản 4 Điều 4 TT 35/2016/TT-BYT; khoản 1 Điều 4d TT 39/2024/TT-BYT |
| DVKT_CORONARY_SUPPORT | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_SWALLOW_SUPPORT | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_LUNG_SUPPORT | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_SLEEP_SUPPORT | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_OUTPATIENT_REPEAT | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_LAB_OUTPATIENT_REPEAT | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_PARALLEL_STAFF | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_BRAF_RECORD | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_EGFR_RECORD | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_KRAS_RECORD | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_BIOPSY_GUIDANCE | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_ANA_DSDNA_PAIR | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_RESP_BED_DAYS | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_VENT_BOUNDARY_HOURS | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_COMPLEX_RF_RECORD | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_BLADDER_RECORD | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_REHAB_DAILY | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_REHAB_HAND_VISIT_CAP | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_SWALLOW_VISIT_COUNT | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_SEX_MISMATCH | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_OBSTETRIC_MONITOR_REPEAT | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_CHEST_DRAIN_REPEAT | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_HDF_ONLINE_FREQUENCY | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) TT39/2024 DM2 mục 4: lọc máu chu kỳ tối đa 1 lần/tháng; kiểm tra các nhánh chỉ định khác, ngày vào việ |
| DVKT_BIOPSY_WITHOUT_PATHOLOGY | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_CATHETER_IN_SURGERY | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_CESAREAN_DRESSING_OVER_3 | dvkt | LAW_CITED | UNVERIFIED | REVIEW_REQUIRED | (guide) Thay băng vết mổ lấy thai dài 15–30 cm không thanh toán từ lần thứ 4 (TT 39/2024 Điều 4d khoản 4 điểm  |
| DVKT_BURN_BATH_OVER_CASE_CAP | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_WHIRLPOOL_OVER_CASE_CAP | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_JOINT_INJECTION_OVER_CASE_CAP | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_ADL_TRAINING_OVER_CAP | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_COGNITIVE_TRAINING_OVER_CAP | dvkt | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DVKT_WHEELCHAIR_TRAINING_OVER_CAP | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | dvkt | NONE | PARTIAL | REVIEW_REQUIRED |  |
| ENDOSCOPY_DIAG_WITH_INTERVENTION | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| SINUS_SURGERY_WITH_NASAL_POLYP | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| ENT_ENDOSCOPY_WITH_EAR_WAX | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| THYROID_US_WITH_NECK_US | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| HD_WITH_HDF_SAME_DAY | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| HD_AND_HDF_SAME_MONTH | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| DENGUE_NS1_AND_ANTIBODY | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| UTEROTONIC_WITH_NORMAL_DELIVERY | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| ICD_Z_PAID_BY_BHYT | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
| TOPIC_CANDIDATE_REVIEW | notice | NONE | UNVERIFIED | REVIEW_REQUIRED |  |
