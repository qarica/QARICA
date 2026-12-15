# Data Master — từng chỉ tiêu (sinh tự động, 12/2026)

Nguồn: `src/lib/bhyt-xml-fields.ts` (16 bảng, 482 dòng) × bí danh parser (`LINE_ALIASES` của dòng chi phí, `ALIASES` của XML1 trong `bhyt-xml-standard.ts`) × tìm tên trường trong mã nguồn `bhyt-*.ts`.

Trạng thái: **PARSED** = có bí danh/parse vào ReviewLine hoặc XmlExtras (phiên bản chuẩn, kiểu số/chuỗi do parser: số qua parseNumber, ngày qua parseDate, chuỗi trim); **NAME_REF_ONLY** = tên xuất hiện trong mã (kiểm kích thước/mô tả) nhưng KHÔNG có parser nạp giá trị; **NOT_PARSED** = thuộc bảng trong phạm vi chi phí (G/B) mà chưa nạp; **OUT_OF_SCOPE** = bảng ngoài phạm vi rà soát chi phí (HIV, chứng sinh, nghỉ dưỡng thai, nghỉ BHXH, GĐYK, hẹn khám, lao, …).
Phạm vi bảng: G = cần cho giám định/tiền, B = báo cáo/chất lượng dữ liệu. Khóa liên kết: MA_LK (XML1–5), MA_BN (người bệnh), STT/MA_DICH_VU theo dòng. Xử lý thiếu/mâu thuẫn: quy tắc dùng `R.noData`/`noRef` (không suy diễn); trường số không phải số → null.

**PARSED_LOCAL** áp dụng cho 128 cặp bảng và trường trên 16 bảng. Các mục có ký hiệu N ở cột phạm vi chỉ kiểm tra định dạng tại thiết bị. XML10 và XML11 kiểm tra thứ tự TU_NGAY, DEN_NGAY trên cùng dòng khi cả hai ngày hợp lệ. Trong màn hình nhập HIS, chọn file, mở “Kiểm tra 128 trường bổ sung trên thiết bị”, chọn mẫu bảng nếu cần rồi kiểm tra. Trình duyệt đọc cột đúng theo từng bảng. Báo cáo chỉ giữ số đếm và tối đa 5 vị trí lỗi cho mỗi cột. Không ghi giá trị vào sổ, không gửi các ô từ chức năng này và không tự kết luận về thanh toán. Cột C giữ chuỗi, kể cả mã có số 0 đầu và nội dung dự phòng. Ngày giờ cố định 8/12 chữ số được kiểm tra lịch. Cột N trong nhóm này nhận số nguyên không âm. Không coi cột thiếu là lỗi bắt buộc.

Tổng: PARSED 198, NAME_REF_ONLY 0, PARSED_LOCAL 128, NOT_PARSED 0, OUT_OF_SCOPE 156.

Các trường `line.*` chỉ được nạp trên dòng chi phí. Không suy ra rằng bộ đọc XML1 độc lập đã nạp các trường này. Khi có nhiều cột đơn giá, ưu tiên DON_GIA_BH, DON_GIA_BHYT, DON_GIA rồi DON_GIA_BV. Ô trống ở cột đã chọn được giữ trống.

| Bảng | Chỉ tiêu | Kiểu | Phạm vi | Trạng thái | Nạp vào | Mã nguồn tham chiếu |
|---|---|---|---|---|---|---|
| XML0 | MA_LK | C(100) | B | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML0 | STT | N(10) | B | PARSED_LOCAL | local.XML0.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML0 | MA_BN | C(100) | B | PARSED | line.patient_code | admin-rules, coverage, shared-bed |
| XML0 | HO_TEN | C(255) | B | PARSED_LOCAL | local.XML0.HO_TEN | bhyt-supplemental |
| XML0 | SO_CCCD | C | B | PARSED_LOCAL | local.XML0.SO_CCCD | bhyt-supplemental |
| XML0 | NGAY_SINH | C(12) | B | PARSED | line.birth_date | — |
| XML0 | GIOI_TINH | N(1) | B | PARSED | line.gender | rule-legal, rule-meta |
| XML0 | MA_THE_BHYT | C | B | PARSED | line.card_no | — |
| XML0 | MA_DKBD | C(5) | B | PARSED_LOCAL | local.XML0.MA_DKBD | bhyt-supplemental |
| XML0 | GT_THE_TU | C | B | PARSED | line.card_from | — |
| XML0 | GT_THE_DEN | C | B | PARSED | line.card_to | — |
| XML0 | MA_DOITUONG_KCB | C(50) | B | PARSED | xml1.doituong_kcb | rule-meta, xml-standard |
| XML0 | NGAY_VAO | C(12) | B | PARSED | line.admit_date, xml1.ngay_vao | rule-meta |
| XML0 | NGAY_VAO_NOI_TRU | C(12) | B | PARSED_LOCAL | local.XML0.NGAY_VAO_NOI_TRU | bhyt-supplemental |
| XML0 | LY_DO_VNT | C | B | PARSED_LOCAL | local.XML0.LY_DO_VNT | bhyt-supplemental |
| XML0 | MA_LY_DO_VNT | C(5) | B | PARSED_LOCAL | local.XML0.MA_LY_DO_VNT | bhyt-supplemental |
| XML0 | MA_LOAI_KCB | C(10) | B | PARSED | line.visit_type, xml1.loai_kcb | data-quality, rule-legal, rule-meta, xml-standard |
| XML0 | MA_CSKCB | C(5) | B | PARSED_LOCAL | local.XML0.MA_CSKCB | bhyt-supplemental, department-codes, rule-meta |
| XML0 | MA_DICH_VU | C(50) | B | PARSED | line.item_code, xml1.item_code | review-engine, review, rule-meta, xml-standard |
| XML0 | TEN_DICH_VU | C(1024) | B | PARSED | line.item_name | — |
| XML0 | MA_THUOC | C(255) | B | PARSED | line.item_code, xml1.item_code | review-engine |
| XML0 | TEN_THUOC | C(1024) | B | PARSED | line.item_name | review-engine |
| XML0 | MA_VAT_TU | C(255) | B | PARSED | line.item_code, xml1.item_code | review-engine, rule-meta, vtyt-tender |
| XML0 | TEN_VAT_TU | C(1024) | B | PARSED | line.item_name | review-engine |
| XML0 | NGAY_YL | C(12) | B | PARSED | line.order_date | admin-rules, inpatient-rules, review-engine, rule-meta |
| XML0 | DU_PHONG | C | B | PARSED_LOCAL | local.XML0.DU_PHONG | bhyt-supplemental |
| XML1 | MA_LK | C(100) | G | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML1 | STT | N(10) | G | PARSED_LOCAL | local.XML1.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML1 | MA_BN | C(100) | G | PARSED | line.patient_code | admin-rules, coverage, shared-bed |
| XML1 | HO_TEN | C(255) | G | PARSED_LOCAL | local.XML1.HO_TEN | bhyt-supplemental |
| XML1 | SO_CCCD | C | G | PARSED_LOCAL | local.XML1.SO_CCCD | bhyt-supplemental |
| XML1 | NGAY_SINH | C(12) | G | PARSED | line.birth_date | — |
| XML1 | GIOI_TINH | N(1) | G | PARSED | line.gender | rule-legal, rule-meta |
| XML1 | NHOM_MAU | C(5) | G | PARSED_LOCAL | local.XML1.NHOM_MAU | bhyt-supplemental |
| XML1 | MA_QUOCTICH | C(3) | G | PARSED_LOCAL | local.XML1.MA_QUOCTICH | bhyt-supplemental |
| XML1 | MA_DANTOC | C(2) | G | PARSED_LOCAL | local.XML1.MA_DANTOC | bhyt-supplemental |
| XML1 | MA_NGHE_NGHIEP | C(2) | G | PARSED_LOCAL | local.XML1.MA_NGHE_NGHIEP | bhyt-supplemental |
| XML1 | DIA_CHI | C(1024) | G | PARSED_LOCAL | local.XML1.DIA_CHI | bhyt-supplemental |
| XML1 | MATINH_CU_TRU | C(3) | G | PARSED_LOCAL | local.XML1.MATINH_CU_TRU | bhyt-supplemental |
| XML1 | MAHUYEN_CU_TRU | C(3) | G | PARSED | xml1.huyen_cu_tru | xml-standard |
| XML1 | MAXA_CU_TRU | C(5) | G | PARSED_LOCAL | local.XML1.MAXA_CU_TRU | bhyt-supplemental |
| XML1 | DIEN_THOAI | C(15) | G | PARSED_LOCAL | local.XML1.DIEN_THOAI | bhyt-supplemental |
| XML1 | MA_THE_BHYT | C | G | PARSED | line.card_no | — |
| XML1 | MA_DKBD | C | G | PARSED | xml1.ma_dkbd | xml-standard |
| XML1 | GT_THE_TU | C | G | PARSED | line.card_from | — |
| XML1 | GT_THE_DEN | C | G | PARSED | line.card_to | — |
| XML1 | NGAY_MIEN_CCT | C(12) | G | PARSED_LOCAL | local.XML1.NGAY_MIEN_CCT | bhyt-supplemental, rule-meta |
| XML1 | LY_DO_VV | C | G | PARSED_LOCAL | local.XML1.LY_DO_VV | bhyt-supplemental |
| XML1 | LY_DO_VNT | C | G | PARSED_LOCAL | local.XML1.LY_DO_VNT | bhyt-supplemental |
| XML1 | MA_LY_DO_VNT | C(5) | G | PARSED | xml1.ma_ly_do_vnt | xml-standard |
| XML1 | CHAN_DOAN_VAO | C | G | PARSED_LOCAL | local.XML1.CHAN_DOAN_VAO | bhyt-supplemental |
| XML1 | CHAN_DOAN_RV | C | G | PARSED_LOCAL | local.XML1.CHAN_DOAN_RV | bhyt-supplemental |
| XML1 | MA_BENH_CHINH | C(7) | G | PARSED | line.icd, xml1.icd_main | rule-legal, rule-meta, xml-standard |
| XML1 | MA_BENH_KT | C(100) | G | PARSED | xml1.icd_secondary | rule-legal, rule-meta, xml-standard |
| XML1 | MA_BENH_KHAC | C | G | PARSED | xml1.icd_other | rule-meta, xml-standard |
| XML1 | MA_BENH_YHCT | C(150) | G | PARSED | xml1.ma_benh_yhct | rule-meta |
| XML1 | MA_PTTT_QT | C(125) | G | PARSED | line.payment_qt, xml1.ma_pttt_qt | review-engine |
| XML1 | MA_DOITUONG_KCB | C(50) | G | PARSED | xml1.doituong_kcb | rule-meta, xml-standard |
| XML1 | MA_NOI_DI | C(5) | G | PARSED | xml1.ma_noi_di | rule-meta, xml-standard |
| XML1 | MA_NOI_DEN | C(5) | G | PARSED | xml1.ma_noi_den | rule-meta, xml-standard |
| XML1 | MA_TAI_NAN | N(1) | G | PARSED | xml1.ma_tai_nan | xml-standard |
| XML1 | NGAY_VAO | C(12) | G | PARSED | line.admit_date, xml1.ngay_vao | rule-meta |
| XML1 | NGAY_VAO_NOI_TRU | C(12) | G | PARSED | xml1.ngay_vao_noi_tru | xml-standard |
| XML1 | NGAY_RA | C(12) | G | PARSED | line.discharge_date, xml1.ngay_ra | rule-meta |
| XML1 | GIAY_CHUYEN_TUYEN | C(50) | G | PARSED | xml1.giay_chuyen_tuyen | xml-standard |
| XML1 | SO_NGAY_DTRI | N(3) | G | PARSED | line.treat_days, xml1.so_ngay_dtri | data-quality, explain, rule-legal, rule-meta |
| XML1 | PP_DIEU_TRI | C | G | PARSED | xml1.pp_dieu_tri | rule-assurance, rule-labels, rule-meta, rule-owner |
| XML1 | KET_QUA_DTRI | N(1) | G | PARSED | line.treat_result | inpatient-rules |
| XML1 | MA_LOAI_RV | N(1) | G | PARSED | line.discharge_type, xml1.ma_loai_rv | inpatient-rules, rule-meta, xml-standard |
| XML1 | GHI_CHU | C | G | PARSED_LOCAL | local.XML1.GHI_CHU | bhyt-supplemental |
| XML1 | NGAY_TTOAN | C(12) | G | PARSED | xml1.ngay_ttoan | xml-standard |
| XML1 | T_THUOC | N(15) | G | PARSED | xml1.t_thuoc | xml-standard |
| XML1 | T_VTYT | N(15) | G | PARSED | xml1.t_vtyt | xml-standard |
| XML1 | T_TONGCHI_BV | N(15) | G | PARSED | xml1.t_tongchi | rule-legal, rule-meta |
| XML1 | T_TONGCHI_BH | N(15) | G | PARSED | xml1.t_tongchi_bh | rule-legal, rule-meta, xml-standard |
| XML1 | T_BNTT | N(15) | G | PARSED | line.patient_paid, xml1.t_bntt | money, review-engine, rule-legal, rule-meta |
| XML1 | T_BNCCT_LK | N(15) | G | PARSED | xml1.t_bncct_lk | rule-legal, xml-standard |
| XML1 | T_BNCCT | N(15) | G | PARSED | line.copay, xml1.t_bncct | money, review-engine, rule-legal, rule-meta |
| XML1 | T_BHTT | N(15) | G | PARSED | line.fund_paid, xml1.t_bhtt | money, review-engine, rule-legal, rule-meta |
| XML1 | T_NGUONKHAC | N(15) | G | PARSED | line.other_source, xml1.t_nguonkhac | money, review-engine, rule-meta |
| XML1 | T_BHTT_GDV | N(15) | G | PARSED | line.fund_paid_gdv, xml1.t_bhtt_gdv | review-engine |
| XML1 | NAM_QT | N(4) | G | PARSED | xml1.nam_qt | xml-standard |
| XML1 | THANG_QT | N(2) | G | PARSED | xml1.thang_qt | xml-standard |
| XML1 | MA_LOAI_KCB | C(10) | G | PARSED | line.visit_type, xml1.loai_kcb | data-quality, rule-legal, rule-meta, xml-standard |
| XML1 | MA_KHOA | C(50) | G | PARSED | line.department, xml1.ma_khoa | bed-code, department-codes, review-engine, staff-registration |
| XML1 | MA_CSKCB | C(5) | G | PARSED | xml1.ma_cskcb | department-codes, rule-meta |
| XML1 | MA_KHUVUC | C(2) | G | PARSED | xml1.ma_khuvuc | xml-standard |
| XML1 | CAN_NANG | C(6) | G | PARSED_LOCAL | local.XML1.CAN_NANG | bhyt-supplemental |
| XML1 | CAN_NANG_CON | C(100) | G | PARSED_LOCAL | local.XML1.CAN_NANG_CON | bhyt-supplemental |
| XML1 | NAM_NAM_LIEN_TUC | C(8) | G | PARSED_LOCAL | local.XML1.NAM_NAM_LIEN_TUC | bhyt-supplemental, rule-meta |
| XML1 | NGAY_TAI_KHAM | C(50) | G | PARSED_LOCAL | local.XML1.NGAY_TAI_KHAM | bhyt-supplemental |
| XML1 | MA_HSBA | C(100) | G | PARSED | line.case_ref, xml1.case_ref | — |
| XML1 | MA_TTDV | C(255) | G | PARSED | xml1.ma_ttdv | xml-standard |
| XML1 | DU_PHONG | C | G | PARSED_LOCAL | local.XML1.DU_PHONG | bhyt-supplemental |
| XML2 | MA_LK | C(100) | G | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML2 | STT | N(10) | G | PARSED_LOCAL | local.XML2.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML2 | MA_THUOC | C(255) | G | PARSED | line.item_code, xml1.item_code | review-engine |
| XML2 | MA_PP_CHEBIEN | C(255) | G | PARSED | line.preparation_code | review-engine |
| XML2 | MA_CSKCB_THUOC | C(10) | G | PARSED | line.drug_facility_code | review-engine |
| XML2 | MA_NHOM | N(2) | G | PARSED | line.group_code | cost-type, data-quality, file-read, inpatient-rules |
| XML2 | TEN_THUOC | C(1024) | G | PARSED | line.item_name | review-engine |
| XML2 | DON_VI_TINH | C(50) | G | PARSED | line.unit_name | — |
| XML2 | HAM_LUONG | C(1024) | G | PARSED | line.strength | review-engine |
| XML2 | DUONG_DUNG | C(4) | G | PARSED | line.route | review-engine |
| XML2 | DANG_BAO_CHE | C(1024) | G | PARSED | line.dosage_form | review-engine |
| XML2 | LIEU_DUNG | C(1024) | G | PARSED | line.dose_text | review-engine |
| XML2 | CACH_DUNG | C(1024) | G | PARSED | line.usage_text | review-engine |
| XML2 | SO_DANG_KY | C(255) | G | PARSED | line.registration_number | review-engine |
| XML2 | TT_THAU | C(50) | G | PARSED | line.tender_info | review-engine |
| XML2 | PHAM_VI | N(1) | G | PARSED | line.scope_code | review-engine |
| XML2 | TYLE_TT_BH | N(3) | G | PARSED | line.bh_ratio | money, review-engine |
| XML2 | SO_LUONG | N(10) | G | PARSED | line.quantity | inpatient-rules, rule-meta |
| XML2 | DON_GIA | N(15) | G | PARSED | line.unit_price | money, review-engine, rule-meta, rule-owner |
| XML2 | THANH_TIEN_BV | N(15) | G | PARSED | line.amount, line.hospital_amount | money, review-engine |
| XML2 | THANH_TIEN_BH | N(15) | G | PARSED | line.amount | money, review-engine |
| XML2 | T_NGUONKHAC_NSNN | N(15) | G | PARSED | line.other_source_nsnn | review-engine |
| XML2 | T_NGUONKHAC_VTNN | N(15) | G | PARSED | line.other_source_vtnn | review-engine |
| XML2 | T_NGUONKHAC_VTTN | N(15) | G | PARSED | line.other_source_vttn | review-engine |
| XML2 | T_NGUONKHAC_CL | N(15) | G | PARSED | line.other_source_cl | review-engine |
| XML2 | T_NGUONKHAC | N(15) | G | PARSED | line.other_source | money, review-engine, rule-meta |
| XML2 | MUC_HUONG | N(4) | G | PARSED | line.benefit_rate | money, rule-meta |
| XML2 | T_BNTT | N(15) | G | PARSED | line.patient_paid, xml1.t_bntt | money, review-engine, rule-legal, rule-meta |
| XML2 | T_BNCCT | N(15) | G | PARSED | line.copay, xml1.t_bncct | money, review-engine, rule-legal, rule-meta |
| XML2 | T_BHTT | N(15) | G | PARSED | line.fund_paid, xml1.t_bhtt | money, review-engine, rule-legal, rule-meta |
| XML2 | MA_KHOA | C(50) | G | PARSED | line.department | bed-code, department-codes, review-engine, staff-registration |
| XML2 | MA_BAC_SI | C(255) | G | PARSED | line.ordering_staff | — |
| XML2 | MA_DICH_VU | C(255) | G | PARSED | line.item_code, xml1.item_code | review-engine, review, rule-meta, xml-standard |
| XML2 | NGAY_YL | C(12) | G | PARSED | line.order_date | admin-rules, inpatient-rules, review-engine, rule-meta |
| XML2 | NGAY_TH_YL | C(12) | G | PARSED | line.order_date, line.exec_date | admin-rules, coverage, review-engine, staff-registration |
| XML2 | MA_PTTT | N(1) | G | PARSED | line.pay_method | amount-guard, review-engine |
| XML2 | NGUON_CTRA | N(1) | G | PARSED | line.payment_source_code | review-engine |
| XML2 | VET_THUONG_TP | N(1) | G | PARSED | line.wound_code | review-engine |
| XML2 | DU_PHONG | C | G | PARSED_LOCAL | local.XML2.DU_PHONG | bhyt-supplemental |
| XML3 | MA_LK | C(100) | G | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML3 | STT | N(10) | G | PARSED_LOCAL | local.XML3.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML3 | MA_DICH_VU | C(50) | G | PARSED | line.item_code, xml1.item_code | review-engine, review, rule-meta, xml-standard |
| XML3 | MA_PTTT_QT | C(255) | G | PARSED | line.payment_qt | review-engine |
| XML3 | MA_VAT_TU | C(255) | G | PARSED | line.item_code, xml1.item_code | review-engine, rule-meta, vtyt-tender |
| XML3 | MA_NHOM | N(2) | G | PARSED | line.group_code | cost-type, data-quality, file-read, inpatient-rules |
| XML3 | GOI_VTYT | C(3) | G | PARSED | line.supply_package | review-engine |
| XML3 | TEN_VAT_TU | C(1024) | G | PARSED | line.item_name | review-engine |
| XML3 | TEN_DICH_VU | C(1024) | G | PARSED | line.item_name | — |
| XML3 | MA_XANG_DAU | C(20) | G | PARSED | line.fuel_code | review-engine |
| XML3 | DON_VI_TINH | C(50) | G | PARSED | line.unit_name | — |
| XML3 | PHAM_VI | N(1) | G | PARSED | line.scope_code | review-engine |
| XML3 | SO_LUONG | N(10) | G | PARSED | line.quantity | inpatient-rules, rule-meta |
| XML3 | DON_GIA_BV | N(15) | G | PARSED | line.unit_price | money, review-engine, rule-meta |
| XML3 | DON_GIA_BH | N(15) | G | PARSED | line.unit_price | money, review-engine, rule-meta, rule-owner |
| XML3 | TT_THAU | C(50) | G | PARSED | line.tender_info | review-engine |
| XML3 | TYLE_TT_DV | N(3) | G | PARSED | line.pay_ratio | bed-code, explain, inpatient-rules, money |
| XML3 | TYLE_TT_BH | N(3) | G | PARSED | line.bh_ratio | money, review-engine |
| XML3 | THANH_TIEN_BV | N(15) | G | PARSED | line.amount, line.hospital_amount | money, review-engine |
| XML3 | THANH_TIEN_BH | N(15) | G | PARSED | line.amount | money, review-engine |
| XML3 | T_TRANTT | N(15) | G | PARSED | line.max_pay | review-engine |
| XML3 | MUC_HUONG | N(4) | G | PARSED | line.benefit_rate | money, rule-meta |
| XML3 | T_NGUONKHAC_NSNN | N(15) | G | PARSED | line.other_source_nsnn | review-engine |
| XML3 | T_NGUONKHAC_VTNN | N(15) | G | PARSED | line.other_source_vtnn | review-engine |
| XML3 | T_NGUONKHAC_VTTN | N(15) | G | PARSED | line.other_source_vttn | review-engine |
| XML3 | T_NGUONKHAC_CL | N(15) | G | PARSED | line.other_source_cl | review-engine |
| XML3 | T_NGUONKHAC | N(15) | G | PARSED | line.other_source | money, review-engine, rule-meta |
| XML3 | T_BNTT | N(15) | G | PARSED | line.patient_paid, xml1.t_bntt | money, review-engine, rule-legal, rule-meta |
| XML3 | T_BNCCT | N(15) | G | PARSED | line.copay, xml1.t_bncct | money, review-engine, rule-legal, rule-meta |
| XML3 | T_BHTT | N(15) | G | PARSED | line.fund_paid, xml1.t_bhtt | money, review-engine, rule-legal, rule-meta |
| XML3 | MA_KHOA | C(50) | G | PARSED | line.department | bed-code, department-codes, review-engine, staff-registration |
| XML3 | MA_GIUONG | C(50) | G | PARSED | line.bed_code, xml1.bed_code | bed-code, inpatient-rules, rule-legal, rule-meta |
| XML3 | MA_BAC_SI | C(255) | G | PARSED | line.ordering_staff | — |
| XML3 | NGUOI_THUC_HIEN | C(255) | G | PARSED | line.performing_staff | — |
| XML3 | MA_BENH | C(100) | G | PARSED | line.icd, xml1.icd_main | review-engine, rule-legal, rule-meta, xml-standard |
| XML3 | MA_BENH_YHCT | C(150) | G | PARSED | line.traditional_diagnosis | review-engine |
| XML3 | NGAY_YL | C(12) | G | PARSED | line.order_date | admin-rules, inpatient-rules, review-engine, rule-meta |
| XML3 | NGAY_TH_YL | C(12) | G | PARSED | line.order_date, line.exec_date | admin-rules, coverage, review-engine, staff-registration |
| XML3 | NGAY_KQ | C(12) | G | PARSED | line.result_date | data-quality, explain, inpatient-rules |
| XML3 | MA_PTTT | N(1) | G | PARSED | line.pay_method | amount-guard, review-engine |
| XML3 | VET_THUONG_TP | N(1) | G | PARSED | line.wound_code | review-engine |
| XML3 | PP_VO_CAM | N(1) | G | PARSED | line.anesthesia_code | review-engine |
| XML3 | VI_TRI_TH_DVKT | N(3) | G | PARSED | line.service_location_code | review-engine |
| XML3 | MA_MAY | C(1024) | G | PARSED | line.device_code | reference-rules |
| XML3 | MA_HIEU_SP | C(255) | G | PARSED | line.product_model | review-engine |
| XML3 | TAI_SU_DUNG | N(1) | G | PARSED | line.reuse_flag | review-engine |
| XML3 | DU_PHONG | C | G | PARSED_LOCAL | local.XML3.DU_PHONG | bhyt-supplemental |
| XML4 | MA_LK | C(100) | B | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML4 | STT | N(10) | B | PARSED_LOCAL | local.XML4.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML4 | MA_DICH_VU | C(50) | B | PARSED | line.item_code, xml1.item_code | review-engine, review, rule-meta, xml-standard |
| XML4 | MA_CHI_SO | C(255) | B | PARSED_LOCAL | local.XML4.MA_CHI_SO | bhyt-supplemental |
| XML4 | TEN_CHI_SO | C(255) | B | PARSED_LOCAL | local.XML4.TEN_CHI_SO | bhyt-supplemental |
| XML4 | GIA_TRI | C(255) | B | PARSED_LOCAL | local.XML4.GIA_TRI | bhyt-supplemental |
| XML4 | DON_VI_DO | C(50) | B | PARSED_LOCAL | local.XML4.DON_VI_DO | bhyt-supplemental |
| XML4 | MO_TA | C | B | PARSED_LOCAL | local.XML4.MO_TA | bhyt-supplemental |
| XML4 | KET_LUAN | C | B | PARSED_LOCAL | local.XML4.KET_LUAN | bhyt-supplemental |
| XML4 | NGAY_KQ | C(12) | B | PARSED | line.result_date | data-quality, explain, inpatient-rules |
| XML4 | MA_BS_DOC_KQ | C(255) | B | PARSED_LOCAL | local.XML4.MA_BS_DOC_KQ | bhyt-supplemental |
| XML4 | DU_PHONG | C | B | PARSED_LOCAL | local.XML4.DU_PHONG | bhyt-supplemental |
| XML5 | MA_LK | C(100) | B | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML5 | STT | N(10) | B | PARSED_LOCAL | local.XML5.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML5 | DIEN_BIEN_LS | C | B | PARSED_LOCAL | local.XML5.DIEN_BIEN_LS | bhyt-supplemental |
| XML5 | GIAI_DOAN_BENH | C | B | PARSED_LOCAL | local.XML5.GIAI_DOAN_BENH | bhyt-supplemental |
| XML5 | HOI_CHAN | C | B | PARSED_LOCAL | local.XML5.HOI_CHAN | bhyt-supplemental |
| XML5 | PHAU_THUAT | C | B | PARSED_LOCAL | local.XML5.PHAU_THUAT | bhyt-supplemental |
| XML5 | THOI_DIEM_DBLS | C(12) | B | PARSED_LOCAL | local.XML5.THOI_DIEM_DBLS | bhyt-supplemental |
| XML5 | NGUOI_THUC_HIEN | C(255) | B | PARSED | line.performing_staff | — |
| XML5 | DU_PHONG | C | B | PARSED_LOCAL | local.XML5.DU_PHONG | bhyt-supplemental |
| XML6 | MA_LK | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML6 | MA_THE_BHYT | C | N(ngoài phạm vi chi phí) | PARSED | line.card_no | — |
| XML6 | SO_CCCD | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_SINH | C(12) | N(ngoài phạm vi chi phí) | PARSED | line.birth_date | — |
| XML6 | GIOI_TINH | N(1) | N(ngoài phạm vi chi phí) | PARSED | line.gender | rule-legal, rule-meta |
| XML6 | DIA_CHI | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MATINH_CU_TRU | C(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MAHUYEN_CU_TRU | C(3) | N(ngoài phạm vi chi phí) | PARSED | xml1.huyen_cu_tru | xml-standard |
| XML6 | MAXA_CU_TRU | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAYKD_HIV | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NOI_LAY_MAU_XN | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NOI_XN_KD | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NOI_BDDT_ARV | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | BDDT_ARV | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_PHAC_DO_DIEU_TRI_BD | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_BAC_PHAC_DO_BD | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_LYDO_DTRI | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | LOAI_DTRI_LAO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | SANG_LOC_LAO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | PHACDO_DTRI_LAO | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAYBD_DTRI_LAO | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAYKT_DTRI_LAO | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | KQ_DTRI_LAO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_LYDO_XNTL_VR | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_XN_TLVR | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | KQ_XNTL_VR | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_KQ_XN_TLVR | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_LOAI_BN | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | GIAI_DOAN_LAM_SANG | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NHOM_DOI_TUONG | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_TINH_TRANG_DK | C(18) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | LAN_XN_PCR | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_XN_PCR | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_KQ_XN_PCR | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_KQ_XN_PCR | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_NHAN_TT_MANG_THAI | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_BAT_DAU_DT_CTX | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_XU_TRI | C(10) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_BAT_DAU_XU_TRI | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_KET_THUC_XU_TRI | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_PHAC_DO_DIEU_TRI | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_BAC_PHAC_DO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | SO_NGAY_CAP_THUOC_ARV | N(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | NGAY_CHUYEN_PHAC_DO | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | LY_DO_CHUYEN_PHAC_DO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML6 | MA_CSKCB | C(5) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML6.MA_CSKCB | bhyt-supplemental, department-codes, rule-meta |
| XML6 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML7 | MA_LK | C(100) | B | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML7 | SO_LUU_TRU | C(200) | B | PARSED_LOCAL | local.XML7.SO_LUU_TRU | bhyt-supplemental |
| XML7 | MA_YTE | C(200) | B | PARSED_LOCAL | local.XML7.MA_YTE | bhyt-supplemental |
| XML7 | MA_KHOA_RV | C(200) | B | PARSED_LOCAL | local.XML7.MA_KHOA_RV | bhyt-supplemental |
| XML7 | NGAY_VAO | C(12) | B | PARSED | line.admit_date, xml1.ngay_vao | rule-meta |
| XML7 | NGAY_VAO_NOI_TRU | C(12) | B | PARSED_LOCAL | local.XML7.NGAY_VAO_NOI_TRU | bhyt-supplemental |
| XML7 | NGAY_RA | C(12) | B | PARSED | line.discharge_date | rule-meta |
| XML7 | MA_DINH_CHI_THAI | N(1) | B | PARSED_LOCAL | local.XML7.MA_DINH_CHI_THAI | bhyt-supplemental |
| XML7 | NGUYENNHAN_DINHCHI | C | B | PARSED_LOCAL | local.XML7.NGUYENNHAN_DINHCHI | bhyt-supplemental |
| XML7 | THOIGIAN_DINHCHI | C(12) | B | PARSED_LOCAL | local.XML7.THOIGIAN_DINHCHI | bhyt-supplemental |
| XML7 | TUOI_THAI | N(2) | B | PARSED_LOCAL | local.XML7.TUOI_THAI | bhyt-supplemental |
| XML7 | CHAN_DOAN_RV | C(1500) | B | PARSED_LOCAL | local.XML7.CHAN_DOAN_RV | bhyt-supplemental |
| XML7 | PP_DIEUTRI | C | B | PARSED_LOCAL | local.XML7.PP_DIEUTRI | bhyt-supplemental |
| XML7 | GHI_CHU | C(1500) | B | PARSED_LOCAL | local.XML7.GHI_CHU | bhyt-supplemental |
| XML7 | MA_TTDV | C(255) | B | PARSED_LOCAL | local.XML7.MA_TTDV | bhyt-supplemental |
| XML7 | MA_BS | C(255) | B | PARSED_LOCAL | local.XML7.MA_BS | bhyt-supplemental |
| XML7 | TEN_BS | C(255) | B | PARSED_LOCAL | local.XML7.TEN_BS | bhyt-supplemental |
| XML7 | NGAY_CT | C(8) | B | PARSED_LOCAL | local.XML7.NGAY_CT | bhyt-supplemental |
| XML7 | MA_CHA | C(10) | B | PARSED_LOCAL | local.XML7.MA_CHA | bhyt-supplemental |
| XML7 | MA_ME | C(10) | B | PARSED_LOCAL | local.XML7.MA_ME | bhyt-supplemental |
| XML7 | MA_THE_TAM | C | B | PARSED_LOCAL | local.XML7.MA_THE_TAM | bhyt-supplemental |
| XML7 | HO_TEN_CHA | C(255) | B | PARSED_LOCAL | local.XML7.HO_TEN_CHA | bhyt-supplemental |
| XML7 | HO_TEN_ME | C(255) | B | PARSED_LOCAL | local.XML7.HO_TEN_ME | bhyt-supplemental |
| XML7 | SO_NGAY_NGHI | N(3) | B | PARSED_LOCAL | local.XML7.SO_NGAY_NGHI | bhyt-supplemental |
| XML7 | NGOAITRU_TUNGAY | C(8) | B | PARSED_LOCAL | local.XML7.NGOAITRU_TUNGAY | bhyt-supplemental |
| XML7 | NGOAITRU_DENNGAY | C(8) | B | PARSED_LOCAL | local.XML7.NGOAITRU_DENNGAY | bhyt-supplemental |
| XML7 | DU_PHONG | C | B | PARSED_LOCAL | local.XML7.DU_PHONG | bhyt-supplemental |
| XML8 | MA_LK | C(100) | B | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML8 | MA_LOAI_KCB | C(10) | B | PARSED | line.visit_type, xml1.loai_kcb | data-quality, rule-legal, rule-meta, xml-standard |
| XML8 | HO_TEN_CHA | C(255) | B | PARSED_LOCAL | local.XML8.HO_TEN_CHA | bhyt-supplemental |
| XML8 | HO_TEN_ME | C(255) | B | PARSED_LOCAL | local.XML8.HO_TEN_ME | bhyt-supplemental |
| XML8 | NGUOI_GIAM_HO | C(255) | B | PARSED_LOCAL | local.XML8.NGUOI_GIAM_HO | bhyt-supplemental |
| XML8 | DON_VI | C(1024) | B | PARSED_LOCAL | local.XML8.DON_VI | bhyt-supplemental |
| XML8 | NGAY_VAO | C(12) | B | PARSED | line.admit_date, xml1.ngay_vao | rule-meta |
| XML8 | NGAY_RA | C(12) | B | PARSED | line.discharge_date | rule-meta |
| XML8 | CHAN_DOAN_VAO | C | B | PARSED_LOCAL | local.XML8.CHAN_DOAN_VAO | bhyt-supplemental |
| XML8 | CHAN_DOAN_RV | C | B | PARSED_LOCAL | local.XML8.CHAN_DOAN_RV | bhyt-supplemental |
| XML8 | QT_BENHLY | C | B | PARSED_LOCAL | local.XML8.QT_BENHLY | bhyt-supplemental |
| XML8 | TOMTAT_KQ | C | B | PARSED_LOCAL | local.XML8.TOMTAT_KQ | bhyt-supplemental |
| XML8 | PP_DIEUTRI | C | B | PARSED_LOCAL | local.XML8.PP_DIEUTRI | bhyt-supplemental |
| XML8 | NGAY_SINHCON | C(8) | B | PARSED_LOCAL | local.XML8.NGAY_SINHCON | bhyt-supplemental |
| XML8 | NGAY_CONCHET | C(8) | B | PARSED_LOCAL | local.XML8.NGAY_CONCHET | bhyt-supplemental |
| XML8 | SO_CONCHET | N(2) | B | PARSED_LOCAL | local.XML8.SO_CONCHET | bhyt-supplemental |
| XML8 | KET_QUA_DTRI | N(1) | B | PARSED | line.treat_result | inpatient-rules |
| XML8 | GHI_CHU | C | B | PARSED_LOCAL | local.XML8.GHI_CHU | bhyt-supplemental |
| XML8 | MA_TTDV | C(255) | B | PARSED_LOCAL | local.XML8.MA_TTDV | bhyt-supplemental |
| XML8 | NGAY_CT | C(8) | B | PARSED_LOCAL | local.XML8.NGAY_CT | bhyt-supplemental |
| XML8 | MA_THE_TAM | C | B | PARSED_LOCAL | local.XML8.MA_THE_TAM | bhyt-supplemental |
| XML8 | DU_PHONG | C | B | PARSED_LOCAL | local.XML8.DU_PHONG | bhyt-supplemental |
| XML9 | MA_LK | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML9 | MA_BHXH_NND | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MA_THE_NND | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | HO_TEN_NND | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NGAYSINH_NND | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MA_DANTOC_NND | C(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | SO_CCCD_NND | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NGAYCAP_CCCD_NND | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NOICAP_CCCD_NND | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NOI_CU_TRU_NND | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MA_QUOCTICH | C(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MATINH_CU_TRU | C(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MAHUYEN_CU_TRU | C(3) | N(ngoài phạm vi chi phí) | PARSED | xml1.huyen_cu_tru | xml-standard |
| XML9 | MAXA_CU_TRU | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | HO_TEN_CHA | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MA_THE_TAM | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | HO_TEN_CON | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | GIOI_TINH_CON | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | SO_CON | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | LAN_SINH | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | SO_CON_SONG | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | CAN_NANG_CON | N(10) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NGAY_SINH_CON | C(12) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NOI_SINH_CON | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | TINH_TRANG_CON | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | SINHCON_PHAUTHUAT | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | SINHCON_DUOI32TUAN | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | GHI_CHU | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NGUOI_DO_DE | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NGUOI_GHI_PHIEU | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | NGAY_CT | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | SO | C(200) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML9.SO | bhyt-supplemental, coverage, cross-partition, dashboard, data-quality |
| XML9 | QUYEN_SO | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | MA_TTDV | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML9 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | MA_LK | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML10 | SO_SERI | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | SO_CT | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | SO_NGAY | N(3) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML10.SO_NGAY | bhyt-supplemental, data-quality, explain, rule-legal, rule-meta |
| XML10 | DON_VI | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | CHAN_DOAN_RV | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | TU_NGAY | C(8) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML10.TU_NGAY | bhyt-supplemental, department-codes, rule-meta, staff-registration, vtyt-tender |
| XML10 | DEN_NGAY | C(8) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML10.DEN_NGAY | bhyt-supplemental, department-codes, rule-meta, staff-registration, vtyt-tender |
| XML10 | MA_TTDV | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | TEN_BS | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | MA_BS | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | NGAY_CT | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML10 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MA_LK | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML11 | SO_CT | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | SO_SERI | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | SO_KCB | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | DON_VI | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MA_BHXH | C | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML11.MA_BHXH | bhyt-supplemental, staff-registration |
| XML11 | MA_THE_BHYT | C | N(ngoài phạm vi chi phí) | PARSED | line.card_no | — |
| XML11 | CHAN_DOAN_RV | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | PP_DIEUTRI | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MA_DINH_CHI_THAI | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | NGUYENNHAN_DINHCHI | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | TUOI_THAI | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | SO_NGAY_NGHI | N(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | TU_NGAY | C(8) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML11.TU_NGAY | bhyt-supplemental, department-codes, rule-meta, staff-registration, vtyt-tender |
| XML11 | DEN_NGAY | C(8) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML11.DEN_NGAY | bhyt-supplemental, department-codes, rule-meta, staff-registration, vtyt-tender |
| XML11 | HO_TEN_CHA | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | HO_TEN_ME | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MA_TTDV | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MA_BS | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | NGAY_CT | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MA_THE_TAM | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | MAU_SO | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML11 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NGUOI_CHU_TRI | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | CHUC_VU | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NGAY_HOP | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | HO_TEN | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NGAY_SINH | C(8) | N(ngoài phạm vi chi phí) | PARSED | line.birth_date | — |
| XML12 | SO_CCCD | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NGAY_CAP_CCCD | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NOI_CAP_CCCD | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DIA_CHI | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | MATINH_CU_TRU | C(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | MAHUYEN_CU_TRU | C(3) | N(ngoài phạm vi chi phí) | PARSED | xml1.huyen_cu_tru | xml-standard |
| XML12 | MAXA_CU_TRU | C(5) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | MA_BHXH | C | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML12.MA_BHXH | bhyt-supplemental, staff-registration |
| XML12 | MA_THE_BHYT | C | N(ngoài phạm vi chi phí) | PARSED | line.card_no | — |
| XML12 | NGHE_NGHIEP | C(100) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DIEN_THOAI | C(15) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | MA_DOI_TUONG | C(20) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | KHAM_GIAM_DINH | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | SO_BIEN_BAN | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | TYLE_TTCT_CU | N(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DANG_HUONG_CHE_DO | C(10) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NGAY_CHUNG_TU | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | SO_GIAY_GIOI_THIEU | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | NGAY_DE_NGHI | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | MA_DONVI | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | GIOI_THIEU_CUA | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | KET_QUA_KHAM | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | SO_VAN_BAN_CAN_CU | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | TYLE_TTCT_MOI | N(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | TONG_TYLE_TTCT | N(3) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DANG_KHUYETTAT | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | MUC_DO_KHUYETTAT | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DE_NGHI | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DUOC_XACDINH | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML12 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML13 | MA_LK | C(100) | B | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML13 | SO_HOSO | C(50) | B | PARSED_LOCAL | local.XML13.SO_HOSO | bhyt-supplemental |
| XML13 | SO_CHUYENTUYEN | C(50) | B | PARSED_LOCAL | local.XML13.SO_CHUYENTUYEN | bhyt-supplemental |
| XML13 | GIAY_CHUYEN_TUYEN | C(50) | B | PARSED | xml1.giay_chuyen_tuyen | xml-standard |
| XML13 | MA_CSKCB | C(5) | B | PARSED_LOCAL | local.XML13.MA_CSKCB | bhyt-supplemental, department-codes, rule-meta |
| XML13 | MA_NOI_DI | C(100) | B | PARSED | xml1.ma_noi_di | rule-meta, xml-standard |
| XML13 | MA_NOI_DEN | C(5) | B | PARSED | xml1.ma_noi_den | rule-meta, xml-standard |
| XML13 | HO_TEN | C(255) | B | PARSED_LOCAL | local.XML13.HO_TEN | bhyt-supplemental |
| XML13 | NGAY_SINH | C(12) | B | PARSED | line.birth_date | — |
| XML13 | GIOI_TINH | N(1) | B | PARSED | line.gender | rule-legal, rule-meta |
| XML13 | MA_QUOCTICH | C(3) | B | PARSED_LOCAL | local.XML13.MA_QUOCTICH | bhyt-supplemental |
| XML13 | MA_DANTOC | C(2) | B | PARSED_LOCAL | local.XML13.MA_DANTOC | bhyt-supplemental |
| XML13 | MA_NGHE_NGHIEP | C(5) | B | PARSED_LOCAL | local.XML13.MA_NGHE_NGHIEP | bhyt-supplemental |
| XML13 | DIA_CHI | C(1024) | B | PARSED_LOCAL | local.XML13.DIA_CHI | bhyt-supplemental |
| XML13 | MA_THE_BHYT | C | B | PARSED | line.card_no | — |
| XML13 | GT_THE_DEN | C | B | PARSED | line.card_to | — |
| XML13 | NGAY_VAO | C(100) | B | PARSED | line.admit_date, xml1.ngay_vao | rule-meta |
| XML13 | NGAY_VAO_NOI_TRU | C(12) | B | PARSED_LOCAL | local.XML13.NGAY_VAO_NOI_TRU | bhyt-supplemental |
| XML13 | NGAY_RA | C(100) | B | PARSED | line.discharge_date | rule-meta |
| XML13 | DAU_HIEU_LS | C | B | PARSED_LOCAL | local.XML13.DAU_HIEU_LS | bhyt-supplemental |
| XML13 | CHAN_DOAN_RV | C | B | PARSED_LOCAL | local.XML13.CHAN_DOAN_RV | bhyt-supplemental |
| XML13 | QT_BENHLY | C | B | PARSED_LOCAL | local.XML13.QT_BENHLY | bhyt-supplemental |
| XML13 | TOMTAT_KQ | C | B | PARSED_LOCAL | local.XML13.TOMTAT_KQ | bhyt-supplemental |
| XML13 | PP_DIEUTRI | C | B | PARSED_LOCAL | local.XML13.PP_DIEUTRI | bhyt-supplemental |
| XML13 | MA_BENH_CHINH | C(7) | B | PARSED | line.icd, xml1.icd_main | rule-legal, rule-meta, xml-standard |
| XML13 | MA_BENH_KT | C(100) | B | PARSED | xml1.icd_secondary | rule-legal, rule-meta, xml-standard |
| XML13 | MA_BENH_YHCT | C(255) | B | PARSED_LOCAL | local.XML13.MA_BENH_YHCT | bhyt-supplemental, rule-meta |
| XML13 | TINH_TRANG_CT | C | B | PARSED_LOCAL | local.XML13.TINH_TRANG_CT | bhyt-supplemental |
| XML13 | MA_LOAI_RV | N(1) | B | PARSED | line.discharge_type, xml1.ma_loai_rv | inpatient-rules, rule-meta, xml-standard |
| XML13 | MA_LYDO_CT | N(1) | B | PARSED_LOCAL | local.XML13.MA_LYDO_CT | bhyt-supplemental, rule-meta |
| XML13 | HUONG_DIEU_TRI | C | B | PARSED_LOCAL | local.XML13.HUONG_DIEU_TRI | bhyt-supplemental |
| XML13 | PHUONGTIEN_VC | C(255) | B | PARSED_LOCAL | local.XML13.PHUONGTIEN_VC | bhyt-supplemental |
| XML13 | HOTEN_NGUOI_HT | C(255) | B | PARSED_LOCAL | local.XML13.HOTEN_NGUOI_HT | bhyt-supplemental |
| XML13 | CHUCDANH_NGUOI_HT | C(255) | B | PARSED_LOCAL | local.XML13.CHUCDANH_NGUOI_HT | bhyt-supplemental |
| XML13 | MA_BAC_SI | C(255) | B | PARSED | line.ordering_staff | — |
| XML13 | MA_TTDV | C(255) | B | PARSED_LOCAL | local.XML13.MA_TTDV | bhyt-supplemental |
| XML13 | DU_PHONG | C | B | PARSED_LOCAL | local.XML13.DU_PHONG | bhyt-supplemental |
| XML14 | MA_LK | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML14 | SO_GIAYHEN_KL | C(50) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | MA_CSKCB | C(5) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML14.MA_CSKCB | bhyt-supplemental, department-codes, rule-meta |
| XML14 | HO_TEN | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | NGAY_SINH | C(12) | N(ngoài phạm vi chi phí) | PARSED | line.birth_date | — |
| XML14 | GIOI_TINH | N(1) | N(ngoài phạm vi chi phí) | PARSED | line.gender | rule-legal, rule-meta |
| XML14 | DIA_CHI | C(1024) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | MA_THE_BHYT | C | N(ngoài phạm vi chi phí) | PARSED | line.card_no | — |
| XML14 | GT_THE_DEN | C | N(ngoài phạm vi chi phí) | PARSED | line.card_to | — |
| XML14 | NGAY_VAO | C(12) | N(ngoài phạm vi chi phí) | PARSED | line.admit_date, xml1.ngay_vao | rule-meta |
| XML14 | NGAY_VAO_NOI_TRU | C(12) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | NGAY_RA | C(12) | N(ngoài phạm vi chi phí) | PARSED | line.discharge_date | rule-meta |
| XML14 | NGAY_HEN_KL | C(200) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | CHAN_DOAN_RV | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | MA_BENH_CHINH | C(7) | N(ngoài phạm vi chi phí) | PARSED | line.icd, xml1.icd_main | rule-legal, rule-meta, xml-standard |
| XML14 | MA_BENH_KT | C(100) | N(ngoài phạm vi chi phí) | PARSED | xml1.icd_secondary | rule-legal, rule-meta, xml-standard |
| XML14 | MA_BENH_YHCT | C(255) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML14.MA_BENH_YHCT | bhyt-supplemental, rule-meta |
| XML14 | MA_DOITUONG_KCB | C(50) | N(ngoài phạm vi chi phí) | PARSED | xml1.doituong_kcb | rule-meta, xml-standard |
| XML14 | MA_BAC_SI | C(255) | N(ngoài phạm vi chi phí) | PARSED | line.ordering_staff | — |
| XML14 | MA_TTDV | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | NGAY_CT | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML14 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | MA_LK | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.case_ref, xml1.case_ref | admin-rules, file-read, interval-rules, review-engine |
| XML15 | STT | N(10) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML15.STT | bhyt-supplemental, drug-interaction-data, dvkt-rules, lab-drug-rules, referral-one-year |
| XML15 | MA_BN | C(100) | N(ngoài phạm vi chi phí) | PARSED | line.patient_code | admin-rules, coverage, shared-bed |
| XML15 | HO_TEN | C(255) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | SO_CCCD | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | PHANLOAI_LAO_VITRI | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | PHANLOAI_LAO_TS | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | PHANLOAI_LAO_HIV | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | PHANLOAI_LAO_VK | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | PHANLOAI_LAO_KT | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | LOAI_DTRI_LAO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | NGAYBD_DTRI_LAO | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | PHACDO_DTRI_LAO | N(2) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | NGAYKT_DTRI_LAO | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | KET_QUA_DTRI_LAO | N(1) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | MA_CSKCB | C(5) | N(ngoài phạm vi chi phí) | PARSED_LOCAL | local.XML15.MA_CSKCB | bhyt-supplemental, department-codes, rule-meta |
| XML15 | NGAYKD_HIV | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | BDDT_ARV | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | NGAY_BAT_DAU_DT_CTX | C(8) | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
| XML15 | DU_PHONG | C | N(ngoài phạm vi chi phí) | OUT_OF_SCOPE | — | — |
