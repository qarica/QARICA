# Lịch sử thay đổi bộ quy tắc (Rule Master)

| Ngày | Số quy tắc | Thay đổi | Lý do / căn cứ |
|---|---|---|---|
| 2026-12-13 (trước) | 238 | Bộ gốc theo kiểm toán `rule-audit-238.md` | — |
| 2026-12-13 | 239 | **Thêm** `BED_MULTI_DEPT_DAY_OVER` | Thiếu quy tắc ngày giường nhiều khoa: TT 39/2024/TT-BYT Điều 4c khoản 2; QĐ 3556 TYLE_TT_DV |
| 2026-12-13 | 242 | **Thêm** `REF_STAFF_NOT_BHYT_REGISTERED`, `REF_STAFF_REG_DEPT_MISMATCH`, `REF_STAFF_REG_TIME_OUTSIDE` | Kiểm tra đăng ký KCB BHYT theo khoa/khung giờ/thứ từ danh sách nhân sự nạp vào; căn cứ pháp lý của việc đăng ký CHƯA đối chiếu (ghi "chưa xác minh") |
| 2026-12-13 | 242 | **Sửa** `DQ_ZERO_TREAT_DAYS`, `DQ_TREAT_DAYS_MISMATCH` | SO_NGAY_DTRI theo từng loại KCB và theo chuẩn dữ liệu (3176 / 3556); loại 01/07/09 chuẩn = 0; loại 05/08 không so với khoảng ngày |
| 2026-12-13 | 242 | **Sửa** `BED_FOLDING_FULL_PRICE`, `BED_OVER_CAPACITY` | Không mặc định 100% khi thiếu tỷ lệ; công suất theo kỳ hiệu lực của số giường |
| 2026-12-13 | 242 | **Sửa** nhận diện dòng ngày giường (`isBedDayLine`) | Bỏ mẫu mã dịch vụ `K01.xx` (riêng một cơ sở); dùng MA_NHOM 14/15/16 |
| 2026-12-13 | 243 | **Thêm** `BED_SURGICAL_PRICE_OVER_10_DAYS` | TT 39/2024 Điều 4c khoản 3 (giá giường ngoại khoa tối đa 10 ngày sau phẫu thuật). PARTIAL: cách đếm ngày 11 không nêu rõ; nhận diện phẫu thuật theo MA_NHOM 8 (nguồn thứ cấp) |
| 2026-12-13 | 243 | **Sửa** `BED_MULTI_DEPT_DAY_OVER` | ≥ 3 khoa: chỉ khoa nằm > 4 giờ xét giá cao nhất/thấp nhất; thiếu giờ → chặn dưới chắc chắn, không tính tiền khi chưa đủ điều kiện |
| 2026-12-13 | 243 | **Sửa** `REF_STAFF_*` | Dùng thời điểm THỰC HIỆN (NGAY_TH_YL), không dùng giờ chỉ định; chỉ kết luận khi danh sách khai là ĐẦY ĐỦ (thiếu tên ≠ chưa đăng ký); ngoại lệ trực/tăng cường/luân chuyển do bệnh viện khai |
| 2026-12-13 | 243 | **Sửa** phạm vi liên người bệnh | `ADMIN_EXAM_OVER_65_PER_DESK` được coi là liên người bệnh (trước đây chỉ đúng khi cả file trong một lô); phân vùng theo giường/khoa/bàn khám/ngày |
| 2026-12-13 | 247 | **Thêm** `LAB_INTERVAL_DIALYSIS_3M`, `LAB_INTERVAL_DIALYSIS_6M` | Sổ tay chuyên đề XN #20/#21 (người bệnh thận nhân tạo chu kỳ: sắt/gan/calci/phosphat/PTH/đường huyết/HbA1c/HBsAg/anti-HCV/anti-HIV ≥ 90 ngày; lipid/anti-HBs ≥ 180 ngày). Căn cứ văn bản gốc CHƯA xác định → UNVERIFIED; nhận diện chạy thận bằng ICD Z49/Z99.2/N18.5 |
| 2026-12-13 | 247 | **Thêm** `LAB_PROCALCITONIN_OVER_ONCE_PER_DAY` | Sổ tay XN #53 trích quy định: tối đa 1 lần/24 giờ (sốc nhiễm trùng), 1 lần/48 giờ (nhiễm trùng nặng) → ≥2 lần cùng ngày y lệnh luôn vượt. Số văn bản chưa xác định → UNVERIFIED |
| 2026-12-13 | 247 | **Thêm** `VTYT_IV_CATHETER_OVER_DAYS` | Sổ tay VTYT #3: 01 kim luồn/ngày dùng thuốc tiêm truyền. Chỉ báo khi vượt cận trên chắc chắn (số ngày có thuốc hoặc giường); căn cứ văn bản UNVERIFIED |
| 2026-12-13 | 247 | **Sửa** `BED_SURGICAL_PRICE_OVER_10_DAYS` | Mốc phẫu thuật chỉ lấy từ MA_NHOM 8; thủ thuật (18) hoặc mã trống không được coi là phẫu thuật |
| 2026-12-13 | 250 | **Thêm** `DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY` | Sổ tay DVKT #17: hút dẫn lưu màng phổi áp lực âm liên tục đã tính đủ 24 giờ → >1 lần/ngày y lệnh. Văn bản gốc chưa xác định → UNVERIFIED |
| 2026-12-13 | 250 | **Thêm** `DVKT_CLOSED_SUCTION_OVER_BED_DAYS`, `DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE` | Sổ tay DVKT #35/#36/#59: hút đờm ống thông kín định mức 01 ống/≥3 ngày và chỉ ở người bệnh thở máy/NKQ/mở khí quản. Văn bản gốc chưa xác định → UNVERIFIED |
| 2026-12-13 | 260 | **Thêm** `DRUG_INDIC_{GINKGO,GLUTATHIONE,GALANTAMINE_INJ,GALANTAMINE_ORAL,TACROLIMUS,MYCOPHENOLATE,RITUXIMAB,ZOLEDRONIC,IMMUNE_GLOBULIN}_*` (9 quy tắc) | Sổ tay thuốc #3, #11, #19, #20, #36, #40, #64, #68, #63/#73: thuốc theo ICD chỉ định. Văn bản trích dẫn (TT 36/2015, TT 30/2018, TT 01/2020, TT 20/2022, CV 1455/QLD-ĐK, QĐ 3312/QĐ-BYT) CHƯA đối chiếu bản gốc → UNVERIFIED; danh sách ICD là ánh xạ của QARICA từ mô tả chỉ định, bệnh viện cần rà |
| 2026-12-13 | 260 | **Thêm** `DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS` | Sổ tay thuốc #23 (HDSD: ≤ 11 ngày/đợt) → UNVERIFIED |
| 2026-12-13 | 262 | **Thêm** `BED_SURGICAL_PRICE_BEFORE_SURGERY` | TT 39/2024 Điều 4c khoản 14 (đã đọc bản gốc): điều trị trước phẫu thuật áp giá giường nội khoa; sổ tay giường #4. PARTIAL (mốc mổ theo MA_NHOM 8 chưa đối chiếu PL3 gốc; ca mổ ở cơ sở khác) |
| 2026-12-13 | 262 | **Thêm** `BED_SURGICAL_PRICE_NO_PROCEDURE` | Sổ tay giường #5; suy luận từ Điều 4c khoản 3 → PARTIAL, mức LOW, nêu ngoại lệ mổ ở cơ sở khác |

Không xóa quy tắc nào. Quy tắc có căn cứ đã đối chiếu văn bản gốc: xem `src/lib/bhyt-rule-legal.ts` (8/268: VERIFIED chỉ khi mọi căn cứ của quy tắc đã đọc bản gốc; quy tắc còn một căn cứ PARTIAL → PARTIAL).
| 2026-12-13 | 268 | **Thêm** `LAB_NEED_PRO_BNP_NO_HEART_FAILURE`, `LAB_NEED_BNP_NO_HEART_FAILURE_RENAL`, `LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY`, `LAB_NEED_PIVKA_NO_LIVER_TUMOR`, `LAB_NEED_COOMBS_NO_HEMOLYSIS` | Chuyên đề tth XN.SC.0018/0007/0002/0017/0012 (TT 35/2016, QĐ 320, QĐ 2017). Ánh xạ ICD là của QARICA; CK-MB và Coombs chỉ dựa trên quy trình kỹ thuật → LOW, chưa phải điều kiện thanh toán. UNVERIFIED |
| 2026-12-13 | 268 | **Thêm** `DRUG_AGE_COLISTIN_UNDER_2_MONTHS` | Chuyên đề tth TH.SC.0048 (HDSD; cột cơ sở pháp lý chỉ ghi HDSD → chưa đủ căn cứ pháp lý). Tuổi tính theo tháng từ ngày sinh; thiếu ngày sinh → đếm vào `age` (không đủ dữ liệu). UNVERIFIED |
| 2026-12-13 | 268 | **Sửa** `DRUG_INDIC_GALANTAMINE_*`, `LAB_PROCALCITONIN_OVER_ONCE_PER_DAY`, `DVKT_CLOSED_SUCTION_OVER_BED_DAYS`, `VTYT_IV_CATHETER_OVER_DAYS` | Galantamin: đường dùng không chồng lấn, thiếu đường dùng → `drug_route_unknown`; Procalcitonin: theo giờ y lệnh thực tế (24/48 giờ), không mặc định số lượng 1; hút đờm ống kín và kim luồn: không tính tiền khi chưa đủ căn cứ (thay ống theo chỉ định, thời gian dùng thực tế, ngày tiêm truyền thực tế); kim luồn: cận trên ngày gồm cả ngày giường gộp. 6 thuốc theo ICD (Glutathion, Tacrolimus, Mycophenolat, Rituximab, Zoledronic, Immune globulin): ICD phù hợp KHÔNG đồng nghĩa đủ điều kiện thanh toán — mô tả nêu rõ các điều kiện còn phải đối chiếu |

## 13/12/2026 — lượt 3 (không đổi số quy tắc: 268)
- (ĐÃ THAY THẾ 13/12/2026) `ruleEvaluated` suy bằng chứng từ số dòng bị loại bỏ; nay bằng chứng ghi tại điểm chạy (`EvidenceRecorder`) + `rule_master` version theo nội dung, commit, config_version trong báo cáo lượt chạy; bảng báo cáo không còn giới hạn 400 dòng.
- Hút đờm ống thông kín: tính theo ngày lẻ (ceil(ngày/3)), ngày sử dụng thực tế (giờ vào–ra viện), không quy ra tiền, nêu ngoại lệ thay ống.
- `REF_VTYT_PAY_SEPARATELY`: chỉ áp cho ra viện trước 01/09/2025 (TT 24/2025 Điều 2 khoản 2).
- `VTYT_TOTAL_OVER_45_SALARY`: MEDIUM→LOW, không quy ra tiền (TT 24/2025 loại thiết bị có mức ở cột 5 và nhân theo mức hưởng).
- Mycophenolat, Globulin miễn dịch, Tacrolimus: chỉnh chỉ định theo TT 20/2022 PL I; thêm 10 căn cứ PARTIAL vào `RULE_LEGAL`.
- (checkpoint 2) `REF_VTYT_PAY_SEPARATELY` yêu cầu ngày ra viện; RPC nguyên tử department-codes; cắt nhóm nhân sự theo ngày; test dữ liệu lớn và hai tổ chức. Số quy tắc: 268.
- (checkpoint 3) +11 quy tắc thuốc từ chuyên đề TH_TP* (268 → 279): 6 chỉ định (Gabapentin/Pregabalin, Itoprid, Oseltamivir, Permixon/Tadimax, Dapagliflozin/Empagliflozin, Flunarizin), 4 chống chỉ định (Etoricoxib, Levofloxacin/Ofloxacin–động kinh, codein–hen, Melanov-M–suy thận) và `DRUG_DOSE_OVER_LABEL_MAX` (Amlodipin/Meloxicam/Saxagliptin theo ngày, Azithromycin theo đợt; chỉ khi đủ hàm lượng, số lượng, số ngày; không quy tiền). Căn cứ: HDSD/Dược thư — UNVERIFIED (chưa có văn bản gốc); ICD là ánh xạ của QARICA.
- (checkpoint 4) `RULE_LEGAL`: +4 ORIGINAL_READ (XML_ICD_MAIN_MULTIPLE, XML_ICD_SECONDARY_OVER_12, XML_ICD_SEPARATOR, DQ_INVALID_GENDER — QĐ 3556 Bảng 1, đọc từ file Excel gốc) và XML_TOTAL_BALANCE PARTIAL. Thống kê: 12 VERIFIED / 16 PARTIAL / 251 UNVERIFIED trên 279 quy tắc. Số quy tắc không đổi.
- (checkpoint 5) Không đổi quy tắc. Phân vùng giường ghép theo ngày khi một giường > 3,5 MB; kiểm tra tiền nguy cơ ≤ tổng chi phí ca; `DEPLOY-ROLLBACK.md`.

## 12/2026 — 279 → 297 quy tắc (đồng bộ lại, kèm sửa logic)
- **Thêm (18)**: `DRUG_INDIC_*`/`*_NO_INFECTION`/`*_CONTRAINDICATED` (ampicillin+sulbactam, cefotaxim/Goldcefo, Phalintop, Tioga, Gelactive Fort), PL I TT 20/2022: `FENTANYL_PATCH_NOT_CANCER`, `OXYCODONE_NOT_CANCER` (nay chỉ dạng uống; tiêm/không rõ đường dùng → không kết luận), `ALENDRONATE_NOT_OSTEOPOROSIS`, `PEGINTERFERON_NOT_HCV`, `PEMETREXED_NOT_NSCLC_MESOTHELIOMA`, `ABIRATERONE_NOT_PROSTATE_CA`, `LEVONORGESTREL_IUS_NOT_MENORRHAGIA`, `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION`, `LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER`, `LAB_NEED_FROZEN_SECTION_NO_SURGERY`, `LAB_NEED_EEG_NO_NEURO_DX`, `LAB_INTERVAL_LIVER_ENZYME_90D_CHRONIC`, `DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE`. **Gỡ** `CEFTAZIDIME_AVIBACTAM_NOT_COVID` (U07.1 làm ICD duy nhất không có căn cứ). Tuổi tối thiểu cetirizin (6), loratadin (2) — HDSD.
- **Sửa logic**: quy tắc "quá số lần" (AFB, màng phổi, procalcitonin, giám sát sản khoa, thay băng mổ lấy thai, CT64, meglumin) tính tiền theo dòng (`bhyt-excess.ts`), dòng thiếu số lượng không đếm; `BED_MULTI_DEPT_DAY_OVER` thống nhất tổng/phân bổ nguyên (`allocateIntegral`); `ADMIN_EXAM_OVER_65_PER_DESK` theo trình tự thời gian; `ADMIN_STAFF_SAME_TIME_MULTI_PATIENT` theo giờ thực hiện NGAY_TH_YL; mọi `quantity ?? 1` ở quy tắc đếm/tiền → cận dưới/null (money-formula-matrix §5, §7).
- **Tiền**: `MA_PTTT ≠ 1` → tiền null; `amount` ưu tiên THANH_TIEN_BH, ghi `amount_basis`; ước tính quỹ BHYT chỉ khi basis BH + nhất quán đầy đủ (money-formula-matrix §9–10).
- **Dữ liệu**: nạp `DUONG_DUNG`, `DANG_BAO_CHE`, `HAM_LUONG`, `DON_VI_TINH`, `TAI_SU_DUNG`, `TT_THAU`, `T_BHTT`, `T_BNCCT`, `T_BNTT`, `T_NGUONKHAC`, `TYLE_TT_BH`, `THANH_TIEN_BV`; `docs/bhyt/data-master-fields.md` liệt kê từng chỉ tiêu.
- **Không có thay đổi số quy tắc** ở các lượt sửa logic sau mốc 297.

## 14/12/2026 — thêm `EXAM_VISIT_RATIO_SCALE` (298 quy tắc)
Tiền khám lần ≥3 trong ca: thang TYLE_TT_DV 100/30/10/0 (QĐ 3556 sửa đổi, nguồn 3176; `xml-fields-3556.md`). Thứ tự theo thời điểm y lệnh; thiếu thời điểm/tỷ lệ → noData; tiền null khi thiếu thành tiền; số lần là cận dưới. Lần 2 vẫn do `EXAM_SECOND_SPECIALTY_FULL_PRICE`.
## Đợt tiếp theo PR #839 ngày 14/12/2026

- 302 mã, thêm bốn kiểm tra dữ liệu và DVKT_SWALLOW_VISIT_COUNT (3.78). Cả năm mới đối chiếu một phần căn cứ. Xem legal-sources-read.md.
- Tách ngày thực hiện khỏi ngày y lệnh khi file chỉ có NGAY_TH_YL. Không dùng mã bệnh án thay MA_LK trong giới hạn tập nuốt.
- Các khoảng ICD mới lưu đúng phần thập phân. So sánh ngoại tuyến trên hai bản Excel hướng dẫn cho thấy file thuốc không đổi, còn file DVKT có khác biệt tại K85–K86.1 và E10.1–E14.1. Chưa xác định phiên bản file trùng dữ liệu đang chạy. Không tự nạp lại hoặc sửa dữ liệu cũ.

## PHCN và kiểm soát cập nhật ngày 14/12/2026

Danh mục có 303 mã. Bổ sung DVKT_REHAB_DAILY, đối tượng bằng chứng là lượt và ngày thực hiện. Tình trạng pháp lý PARTIAL. Không thay đổi số tiền và không sửa bản ghi cũ. Xem bhyt-rehab-daily.test.ts và legal-sources-read.md.

Phân quyền trả lời được kiểm tra lại khi cập nhật. Ghi hàng loạt cần bản xem trước khớp và RPC nguyên tử. Xem bhyt-workflow-api.test.ts và DEPLOY-ROLLBACK.md.
