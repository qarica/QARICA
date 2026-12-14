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

## 4. Sửa công thức đã làm (12/2026)
- Rule "quá số lần/ngày" (`DVKT_OBSTETRIC_MONITOR_REPEAT`, `DVKT_CESAREAN_DRESSING_OVER_3`, `LAB_AFB_OVER_2_PER_DAY`, `LAB_PROCALCITONIN_OVER_ONCE_PER_DAY`, `DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY`): công thức cũ gán toàn bộ tiền (hoặc tổng nhiều dòng) vào MỘT dòng neo → khi nhiều dòng cùng ngày, amount guard đặt null (mất thông tin) hoặc, với AFB/PCT, ghi nguyên thành tiền dòng cuối (sai). Mới: `excessByLine` (`bhyt-excess.ts`) giữ lại số đơn vị được phép có đơn giá cao nhất, phần vượt tính theo từng dòng (≤ thành tiền dòng). Test kỳ vọng độc lập: `bhyt-dvkt-money.test.ts`.
- `DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS`: trước gộp tổng các dòng ngày ≥12 vào dòng đầu → mới mỗi dòng ngày ≥12 một phát hiện với thành tiền chính nó.
- `CDHA_CT64_MULTI_PER_DAY`: trước gán nguyên thành tiền dòng CT thứ hai, nhưng quy định chỉ trừ phần chênh so với giá "CT toàn thân" (không có giá này trong dữ liệu) → số tiền null (chưa xác định).
- Chưa rà: các rule còn lại trong bảng mục 2 (giường, khám, giá trần, VTYT) — NOT_DONE.
- Đã biết, chưa sửa: `BED_MULTI_DEPT_DAY_OVER` neo vào dòng đầu nhưng số tiền tính trên nhiều dòng (tổng đề nghị − mức tối đa); khi ≥ 3 khoa số tiền có thể lớn hơn thành tiền dòng neo → amount guard đặt null (an toàn nhưng mất số tiền). Theo dõi bằng `summary.amount_guard.by_rule`. NOT_DONE: chia số tiền theo từng dòng giường.

## 5. Số lượng thiếu (12/2026) — không tự điền 1
- Các công thức nhân `(đơn giá − trần) × số lượng` (PRICE_ABOVE_NQ, BLOOD_PRICE_OVER_MAX, VTYT_IOL_OVER_PRICE_CAP, VTYT_OVER_DON_GIA_BH), fallback `đơn giá × số lượng` ở `/import` (amountOf) và `bhyt-excess.amountOf`: thiếu/≤0 số lượng ⇒ số tiền = null (trước đây coi =1 hoặc lấy nguyên đơn giá).
- Quy tắc đếm số lần (AFB, tràn dịch màng phổi, procalcitonin, giám sát sản khoa, thay băng mổ lấy thai, CT64): dòng thiếu số lượng không được cộng và ghi `noData` (xem `bhyt-excess.ts`).
- (ĐÃ XỬ LÝ ở §7) Các `?? 1` ở quy tắc ĐẾM từng liệt kê: admin 65 lượt/bàn (`bhyt-admin-rules` 126/129), máu/IOL (`lab-drug` 447/453), stent (482), thiết bị (`reference-rules` 206/219), LIMIT (`review-engine` 422), giường (`inpatient` bedQty/241), `cross-partition` 39/167. Số tiền ở các quy tắc này không dùng số lượng mặc định để nhân thành tiền ngoài admin-65 (tiền = ½ thành tiền dòng).
- Phương pháp chọn dòng được thanh toán trong nhóm "quá số lần": hiện chọn dòng đơn giá CAO NHẤT được giữ — chỉ là ước tính bảo thủ, KHÔNG phải công thức pháp lý; chưa có căn cứ chọn theo thời điểm thực hiện (NOT_DONE).

## 6. BED_MULTI_DEPT_DAY_OVER (12/2026) — phân bổ tiền về từng dòng
- Trước: một finding/ngày gắn vào dòng giường đầu tiên; tổng phần vượt của ngày thường lớn hơn thành tiền dòng đó nên `bhyt-amount-guard` đặt tiền = null. Nay: một finding/dòng giường của ngày, bằng chứng `R.ok/noData(code, số dòng)` nên evaluated = failed = số dòng (hợp lệ).
- 2 khoa, mỗi khoa 1 dòng: mỗi dòng vượt = thành tiền − ½ đơn giá (công thức theo TT 39/2024 Điều 4c khoản 2; tổng = đề nghị − ½(cao+thấp)).
- ≥ 3 khoa hoặc nhiều dòng/khoa: TỔNG vượt của ngày tính theo luật (trung bình cao nhất & thấp nhất trong các khoa nằm > 4 giờ; thiếu giờ → chỉ tính phần chắc chắn, hoặc null + cảnh báo); CHIA về từng dòng theo tỷ lệ thành tiền là QUY ƯỚC phân bổ, ghi rõ trong mô tả — luật không quy định dòng nào là dòng thừa.
- Sửa kèm: dedup cuối `runInpatientChecks` trước đây gộp 2 dòng cùng mã giường/cùng ngày khác khoa thành 1; với quy tắc này khoá dedup nay có thêm line_id + khoa.
- Test độc lập: `bhyt-bed-v3.test.ts` (2 khoa → 100.000 + 50.000; 3 khoa qua guard → tổng 350.000, evidence 3/3).

## 7. Ngữ nghĩa số lượng ở quy tắc đếm — cận dưới (12/2026, sau kiểm toán HEAD 4c0d47aa)
Nguyên tắc: quy tắc dạng "vượt ngưỡng" chỉ kết luận khi cận DƯỚI chắc chắn đã vượt; dòng thiếu số lượng KHÔNG được cộng (không coi là 1) và không bị tính tiền. Riêng đại lượng đối chiếu ở vế phải (số túi máu) phải ĐỦ dữ liệu.
| Quy tắc | Trước | Nay |
|---|---|---|
| ADMIN_EXAM_OVER_65_PER_DESK | thiếu SL = 1; tiền = ½ thành tiền cả dòng | thiếu SL → bỏ qua; tiền = ½ × thành tiền × (số lượt vượt 65 của dòng / SL dòng) |
| LAB_CROSSMATCH_OVER_UNITS | thiếu SL = 1 cả hai vế | hòa hợp: cận dưới; máu thiếu SL ở bất kỳ dòng → `noData`, không kết luận |
| VTYT_IOL_OVER_EYES | thiếu SL = 1 | cận dưới |
| VTYT_STENT_MULTI_PAYMENT | thiếu SL → 1 stent; thiếu giá → 0 | dòng thiếu SL/đơn giá bị bỏ qua (không bịa số stent/giá 0) |
| REF_EQUIP_OVER_CAPACITY, REF_FILM_OVER_STOCK, LIMIT_EXCEEDED | thiếu SL = 1 | cận dưới |
| `bedQty` (giường thống kê/ngắn ngày) | thiếu SL = 1 | thiếu SL = 0 (cận dưới); thiếu tỷ lệ → 100 (QĐ 3556: "các trường hợp còn lại ghi 100") |
| BED_OVER_CAPACITY (số người/ngày/khoa), cross-partition `span` | thiếu SL = 1 ngày | GIỮ: là cận dưới số ngày nằm (dòng có ngày y lệnh chiếm ≥ 1 ngày); với phân vùng chỉ ảnh hưởng cửa sổ ngày, không ảnh hưởng số tiền |

## 8. BED_MULTI_DEPT_DAY_OVER — thống nhất công thức tổng và công thức dòng (sửa §6)
- Văn bản gốc (QĐ 3556 TYLE_TT_DV; TT 39/2024 Điều 4c khoản 2): khoa có giá cao nhất và thấp nhất mỗi khoa 0,5 ngày, khoa khác 0 ⇒ mức tối đa của ngày = ½(cao nhất + thấp nhất) (≥ 3 khoa: trong các khoa nằm > 4 giờ; 240 phút KHÔNG tính, 241 phút tính).
- Công thức theo dòng ở §6 (`thành tiền − ½ đơn giá` từng dòng) KHÔNG nhất quán với tổng khi một khoa đề nghị ít hơn phần được hưởng (vd hai khoa 200k, SL 1 và 0,25: tổng đề nghị 250k, tối đa 200k ⇒ vượt 50k; công thức dòng cho 100k) — đã bỏ.
- Số tiền duy nhất có căn cứ = TỔNG vượt của ngày (đề nghị − mức tối đa, không bù trừ ngầm). Phân bổ về dòng chỉ để gắn vào dòng nguồn: bước 1 chia cho khoa theo trọng số "phần thành tiền khoa vượt mức được phép của khoa" (không xác định được khoa cao/thấp nhất → theo thành tiền khoa); bước 2 chia trong khoa theo thành tiền dòng; phần dư làm tròn theo phần lẻ giảm dần, hòa theo khóa dòng (`allocateIntegral`, `bhyt-excess.ts`). Đảm bảo: Σ = round(tổng vượt), mỗi dòng ≤ thành tiền dòng, độc lập thứ tự dòng/phân vùng; không đủ cap → null (không cắt để che mâu thuẫn).
- Test: `bhyt-bed-v3.test.ts` (SL 1 & 0,25; giá/tỷ lệ khác nhau; ≥ 3 khoa; nhiều dòng/khoa; mốc 240/241 phút; thiếu giờ; sai số làm tròn; đảo thứ tự; trùng mã giường khác khoa; dữ liệu thiếu/mâu thuẫn) và `bhyt-dvkt-money.test.ts` (`allocateIntegral`).
- Lưu ý còn mở: tỷ lệ TYLE_TT_DV 50/33 (nằm ghép) chưa làm giảm mức tối đa của ngày (mức tối đa hiện là cận trên ⇒ thận trọng).

## 9. Các khái niệm tiền — module `bhyt-money.ts` (12/2026)
Công thức nguyên văn từ chuẩn dữ liệu (`docs/bhyt/xml-fields-3556.md`, đã đọc):
| Khái niệm | Trường | Công thức chuẩn |
|---|---|---|
| Bệnh viện | THANH_TIEN_BV | SL × DON_GIA_BV × TYLE_TT_DV/100 |
| BHYT công nhận | THANH_TIEN_BH | SL × DON_GIA_BH × TYLE_TT_DV/100 × TYLE_TT_BH/100 |
| Quỹ BHYT | T_BHTT | THANH_TIEN_BV × TYLE_TT_BH/100 × MUC_HUONG/100 (nguyên văn) |
| Người bệnh cùng chi trả | T_BNCCT | THANH_TIEN_BH × MUC_HUONG_BH/100 − T_BHTT (tổng ≤ 6 TLCS; vượt thì phần dư chuyển về T_BHTT khi tham gia BHYT ≥ 5 năm liên tục — cấp XML1) |
| Người bệnh tự trả | T_BNTT | THANH_TIEN_BV − T_BHTT − T_BNCCT |
| Nguồn khác | T_NGUONKHAC | giảm trừ lần lượt T_BNTT, T_BNCCT, T_BHTT |
| Mức hưởng | MUC_HUONG | MUC_HUONG_BH/100 × MUC_HUONG_THE/100 (THE ∈ {80,95,100}; BH theo PL1 QĐ 3276: 100 đúng tuyến, 40/50/… trái tuyến) |
Nay đọc vào ReviewLine: `hospital_amount`, `fund_paid`, `copay`, `patient_paid`, `other_source`, `bh_ratio` (TYLE_TT_BH — đặt TRƯỚC `pay_ratio` trong bảng bí danh để cột TYLE_TT_BH không bị nhận nhầm là TYLE_TT_DV), cùng `amount` (ưu tiên THANH_TIEN_BH) và `benefit_rate` (MUC_HUONG).
- `amount_at_risk` của mọi quy tắc = phần THANH_TIEN_BH nghi vấn (KHÔNG phải số quỹ phải thu hồi, không phải giá bệnh viện).
- `annotateFund` (route import, sau guard): khi dòng có T_BHTT và THANH_TIEN_BH nhất quán, ghi thêm vào mô tả "Quỹ BHYT ước tính = tiền nghi vấn × T_BHTT/THANH_TIEN_BH"; dòng không nhất quán (T_BHTT+T_BNCCT+T_BNTT+T_NGUONKHAC ≠ THANH_TIEN_BV quá 1 đồng, hoặc T_BHTT > THANH_TIEN_BH) bị bỏ qua và đếm `fund_estimate.line_money_mismatch` trong summary. KHÔNG đổi `amount_at_risk` (không migration/schema).
- Chưa làm (NOT_DONE): kiểm tra MUC_HUONG theo mã đối tượng/tuyến (cần PL1 QĐ 3276 + hồ sơ thẻ ở XML1), kiểm tra công thức T_BHTT cho từng dòng như quy tắc XML_*, trần giá theo hạng bệnh viện (cần danh mục giá), xác định phiên bản T_TRANTT áp dụng theo ngày.
- Tiền khám: `EXAM_SECOND_SPECIALTY_FULL_PRICE` = thành tiền dòng × (1 − 0,3/tỷ lệ) — tính trên THANH_TIEN_BH đã gồm TYLE_TT_DV nên đúng với 30% giá khám; thang 100/30/10/0 theo lần khám (QĐ 3556) chỉ kiểm ở quy tắc này cho lần 2 (lần 3–6 NOT_DONE).

## 10. Nguồn gốc `amount` và ước tính quỹ (sửa §9, 12/2026)
- `ReviewLine.amount_basis` ("BH" | "BV" | "UNKNOWN") suy từ tiêu đề cột `amount`. `fundEstimate`/`annotateFund` chỉ ước tính khi basis = BH và kiểm nhất quán ĐẦY ĐỦ = OK; basis BV/UNKNOWN, INCOMPLETE (thiếu BV/BNCCT/BNTT) hoặc MISMATCH ⇒ không ước tính (summary `fund_estimate.line_money_incomplete` / `line_money_mismatch`).
- Quy tắc 65 lượt/bàn: lượt 66+ xác định theo trình tự thời gian (không theo thứ tự dòng file) — phát hiện bởi test bất biến thứ tự `bhyt-order-invariance.test.ts`.

### Cập nhật LIMIT_EXCEEDED ngày 14/12/2026

Ngưỡng cấu hình không xác định dòng nào bị từ chối hoặc mức tiền tương ứng. Cả giới hạn theo ca và công suất cơ sở trả tiền chưa xác định (null). Không cộng toàn bộ nhóm vào tiền nguy cơ. Theo ca chỉ cộng số lượng dương hữu hạn và ghi thiếu dữ liệu cho các dòng còn lại. Công suất đếm ca riêng biệt theo ngày. Chưa xác minh mã, ngưỡng, đơn vị và ngoại lệ cho 3.6, 3.7, 3.101.
