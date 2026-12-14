# Ma trận đối chiếu ngữ nghĩa chuyên đề giám định BHYT ↔ quy tắc chạy được (12/2026)

Phạm vi: đối chiếu từng chuyên đề trong `chuyen-de-matrix.md` (453 dòng; gồm cả 48 chuyên đề Phụ lục 9 xuất hiện lặp ở cuối bảng), `topic-reconciliation.md` (278 chuyên đề nguồn TTH, 58 chuyên đề tinh78, 7 sheet thuoc2024), `chuyen-de-phan-loai.md` (chỉ là bảng đếm theo kiểu quy tắc, không có dòng chuyên đề), `pl9-matrix.md` (48 chuyên đề PL9) với 297 quy tắc trong `docs/bhyt-rule-master.md` và `src/lib/bhyt-*.ts`. Tài liệu chỉ phân tích, không sửa mã nguồn.

## Cập nhật sau mốc 297 quy tắc

Bảng dưới là mốc bàn giao. Danh mục hiện có 303 mã. DVKT_REHAB_DAILY sàng lọc 3.7 và 3.101 theo từng lượt và ngày thực hiện, chưa nghiệm thu thanh toán. DVKT_SWALLOW_VISIT_COUNT bổ sung đối chiếu số lần theo lượt cho 3.78, chưa nghiệm thu thanh toán. Bốn mã sau chỉ kiểm tra sự hiện diện của dữ liệu trong cùng ca. Thiếu bằng chứng hoặc có nhiều mã người bệnh trong ca thì ghi INSUFFICIENT_DATA. Có bằng chứng chỉ xác nhận tìm thấy tín hiệu. Không sinh phát hiện, không tính tiền, không dùng làm căn cứ xuất toán. Chưa nâng trạng thái nghiệm thu của 51 chuyên đề.

| Nguồn 1 | Mã kiểm tra | Dữ liệu tìm trong ca | Còn cần xác minh |
|---|---|---|---|
| 3.27 | DVKT_CORONARY_SUPPORT | Tên thủ thuật can thiệp tim mạch cho IVUS/FFR | Danh mục mã và quan hệ giữa thủ thuật |
| 3.78 | DVKT_SWALLOW_SUPPORT | R13 hoặc mã con khi có tập nuốt | Hồ sơ rối loạn nuốt, đơn vị, giới hạn và ngoại lệ. Trích đoạn nguồn bị cắt |
| 3.84 | DVKT_LUNG_SUPPORT | Dòng đặt ống nội khí quản hai nòng khi thở máy hai phổi độc lập | Trình tự, hồ sơ đặt ống trước ca, dịch vụ gộp |
| 3.88 | DVKT_SLEEP_SUPPORT | G47.3 hoặc mã con khi đo đa ký hô hấp | Chỉ định chẩn đoán nghi ngờ, kể cả khi kết quả âm tính |

Chưa xác minh văn bản gốc và thời gian hiệu lực cho bốn chuyên đề. Xem bhyt-evidence-engines.test.ts để kiểm tra thiếu dữ liệu, ca khác và mã người bệnh khác.

## Cách làm và giới hạn

- Việc phân lớp từng chuyên đề do người đọc quyết định; script chỉ dùng để tách bảng markdown, gán mã định danh, kiểm tra mã quy tắc có thật (297/297 mã đều tồn tại) và tính số lượng. Điểm từ khóa trong các bảng cũ KHÔNG được dùng làm bằng chứng (nhiều khớp từ khóa là sai, ví dụ chuyên đề YHCT/PHCN không đủ thời gian bị gán `EXAM_REPEATED_SPECIALTY`, chuyên đề KT147 bị gán `VTYT_TOTAL_OVER_45_SALARY`).
- Một quy tắc chỉ được ghi cho chuyên đề khi đã đọc tên + mô tả logic hiện tại của quy tắc đó trong Rule Master (và, với các cặp DVKT, định nghĩa trong `bhyt-dvkt-rules.ts`/`bhyt-pttt-cdha-rules.ts`) và điều kiện khớp về mặt ngữ nghĩa. Nội dung điều kiện của chuyên đề lấy từ chính các bảng trong docs (nhiều ô văn bản bị cắt cụt trong bản trích; chỗ nào cắt cụt thì ghi rõ và hạ lớp).
- Đánh dấu cạnh mã quy tắc: `[V]` mọi căn cứ trong `RULE_LEGAL` đều `ORIGINAL_READ`; `[P]` có căn cứ nhưng có ít nhất một mục `PARTIAL`; `[-]` quy tắc không có trong `bhyt-rule-legal.ts` (chưa xác minh pháp lý). Chỉ 12 quy tắc có `[V]` (4 trong số đó là quy tắc XML_* không ứng với chuyên đề nào) nên chỉ một số ít chuyên đề đạt COVERED.
- Không đối chiếu Supabase sống: lớp IMPLEMENTED_UNVERIFIED/COVERED chỉ nói về mã nguồn trong repo, không khẳng định đã áp lên production (xem CLAUDE.md mục 6). Không chạy lại test.
- Mã định danh: `PL.STT` theo `chuyen-de-matrix.md`; `9.n` = Phụ lục 9 (trong ma trận cũ nằm ở cuối bảng, đánh số lại 8.1-8.48 trùng với PL8; `9.0` là dòng tiếp theo của 9.17); hậu tố `b` = dòng lặp cùng số thứ tự (`5.29b`, `6.2b`); `TTH:<mã>` = nguồn TTH; `T78:<n>` = thứ tự trong bảng tinh78 (xếp theo số tiền từ chối); `TH24:<sheet>` = sheet thuoc2024.
- Tên chuyên đề trùng khớp hoàn toàn (sau chuẩn hóa dấu/khoảng trắng) với một dòng của ma trận nguồn 1 được ghi DUPLICATE trỏ về dòng đó; các dòng tên khác nhau nhưng cùng nội dung được kiểm tra thủ công và ghi DUPLICATE kèm lý do.

## Định nghĩa lớp

COVERED: điều kiện + ngoại lệ + dữ liệu khớp và căn cứ pháp lý của quy tắc là `ORIGINAL_READ` (`bhyt-rule-legal.ts`). IMPLEMENTED_UNVERIFIED: có quy tắc cùng nội dung nhưng căn cứ/ngoại lệ chưa đối chiếu gốc. PARTIAL: quy tắc chỉ phủ một phần điều kiện hoặc phụ thuộc cấu hình/danh mục chưa nạp. WRONG_LOGIC: quy tắc mâu thuẫn văn bản chuyên đề. MISSING_RULE: thực hiện được bằng các trường hiện có của `ReviewLine` nhưng chưa có quy tắc. MISSING_DATA: cần trường/danh mục chưa phân tích được hoặc điều kiện lâm sàng/nội dung văn bản chưa có. NO_LEGAL_BASIS: nguồn không ghi căn cứ và không đủ nội dung để soạn quy tắc. OUT_OF_SCOPE: cần dữ liệu ngoài hoặc không phải hạng mục rà soát hồ sơ. DUPLICATE: gộp vào chuyên đề khác. Khi do dự dùng lớp thấp hơn.

Kết quả phân lớp: không phát hiện chuyên đề nào có quy tắc mâu thuẫn trực tiếp với văn bản (WRONG_LOGIC = 0); các điểm lệch nhẹ (rule hẹp hơn chuyên đề) được xếp PARTIAL kèm ghi chú.

## Tổng hợp số lượng

| Lớp | Nguồn 1 (453 dòng, gồm PL9) | TTH (278) | tinh78 (58) | thuoc2024 (7) | Tổng dòng (796) | Chuyên đề duy nhất sau gộp |
|---|---:|---:|---:|---:|---:|---:|
| COVERED | 5 | 0 | 0 | 0 | 5 | 5 |
| IMPLEMENTED_UNVERIFIED | 194 | 0 | 2 | 2 | 198 | 198 |
| PARTIAL | 49 | 1 | 4 | 1 | 55 | 55 |
| WRONG_LOGIC | 0 | 0 | 0 | 0 | 0 | 0 |
| MISSING_RULE | 49 | 0 | 2 | 0 | 51 | 51 |
| MISSING_DATA | 112 | 1 | 1 | 1 | 115 | 115 |
| NO_LEGAL_BASIS | 9 | 0 | 0 | 0 | 9 | 9 |
| OUT_OF_SCOPE | 8 | 0 | 0 | 3 | 11 | 11 |
| DUPLICATE | 27 | 276 | 49 | 0 | 352 | — |
| **Cộng** | 453 | 278 | 58 | 7 | 796 | 444 |

Lưu ý: TTH (278 mã) và tinh78 (58) phần lớn là cùng chuyên đề với nguồn 1 nên chủ yếu rơi vào DUPLICATE; số chuyên đề duy nhất là 444. Ma trận cũ báo "chưa chuyên đề nào loại A"; ở đây chỉ 5 chuyên đề đạt COVERED.

## 30 chuyên đề MISSING_RULE ưu tiên (thực hiện được bằng trường ReviewLine hiện có)

Trường `ReviewLine` dùng được: `item_code/item_name/quantity/unit_price/amount`, `order_date/order_at/exec_at/result_at/admit_at/discharge_at`, `icd`, `department`, `gender/birth_date/age_years`, `ordering_staff/performing_staff`, `device_code`, `visit_type/treat_days/treat_result/discharge_type`, `patient_code`, `result_value`, thẻ BHYT, các trường tiền. Xếp hạng theo tổng số tiền tinh78 bị từ chối của các chuyên đề trùng (nếu có), sau đó theo mã. Với các hạng mục này, nguồn chưa mô tả đủ ngưỡng thì phần quy tắc cần soạn dựa vào điều kiện nêu trong ô nguồn.

**Chỉ 9 chuyên đề MISSING_RULE vừa thực hiện được vừa có số văn bản pháp lý được ghi trong docs** (tiêu chí chặt: ô "Cơ sở pháp lý" hoặc tên chuyên đề nêu số TT/QĐ/CV). Nhóm A liệt kê đủ 9 chuyên đề đó; nhóm B bổ sung các chuyên đề MISSING_RULE xếp hạng tiếp theo (đủ 30) nhưng nguồn chỉ ghi điều kiện, chưa ghi số văn bản (cần tra căn cứ trước khi soạn quy tắc).

**Nhóm A — có trích dẫn pháp lý trong docs**

| # | ID | Chuyên đề | Trích dẫn pháp lý tìm thấy | Tiền tinh78 từ chối (đ) |
|---:|---|---|---|---:|
| 1 | 7.72 | Thuốc có hoạt chất Tenofovir alafenamide, không thuộc danh mục thanh toán BHYT tại Thông tư số 20/2022/TT-BYT | TT 20/2022/TT-BYT ngày 31/12/2022 | 22,413,504 |
| 2 | 3.101 | Thanh toán dịch vụ kỹ thuật vật lý trị liệu vượt quá số lượng quy định tại Thông tư số 50/2017/TT-BYT (các kỹ | Thanh toán dịch vụ kỹ thuật vật lý trị liệu vượt quá số lượng quy định tại Thông tư số 50/2017/TT-BYT (các kỹ | 17,141,580 |
| 3 | 3.97 | Thanh toán các DVKT phục hồi chức năng đối với các trường hợp chống chỉ định theo Quyết định 3553/QĐ-BYT ngày | Thanh toán các DVKT phục hồi chức năng đối với các trường hợp chống chỉ định theo Quyết định 3553/QĐ-BYT ngày | 251,440 |
| 4 | 3.22 | Siêu âm thực hiện đồng thời với DVKT điện quang can thiệp | Theo hướng dẫn tại quy trình số 145-159 của Quyết định số 25/QĐ-BYT ngày 03/01/2014, Quyết định số 654/QĐ-BYT | 0 |
| 5 | 3.44 | Truyền hóa chất tĩnh mạch ở bệnh nhân nội trú áp sai giá ngoại trú | DVKT truyền hóa chất TM (STT 1181 của PL3, TT22) áp dụng cho BN ngoại trú, có giá cao hơn BN nội trú (STT 1182 | 0 |
| 6 | 3.58 | Nội soi tai mũi họng không đúng chỉ định theo Quyết định: 5643/QĐ - BYT ngày 31/12/2015 của Bộ y tế. | Nội soi tai mũi họng không đúng chỉ định theo Quyết định: 5643/QĐ - BYT ngày 31/12/2015 của Bộ y tế. | 0 |
| 7 | 6.68 | Thanh toán chí phí Cartrige trong cơ cấu giá Xét nghiệm Mycobacterium tuberculosis định danh và kháng RMP Xper | Cartrige mà chi phí định mức có trong cơ cấu giá quy định tại QĐ 3955/QĐ-BYT bao gồm Cartrige (định mức số lượ | 0 |
| 8 | 7.70 | Thanh toán thuốc cản quang ở BN không thực hiện DVKT được thanh toán thuốc cản quang ngoài giá DVKT | TT22/2023/TT-BYT ngày 17/11/2023 | 0 |
| 9 | 8.1 | Vật tư y tế của bệnh nhân nội trú không sử dụng thuốc tiêm | TT 39/2018/TT-BYT ngày 30/11/2018; TT 22/2023/TT-BYT | 0 |

**Nhóm B — thực hiện được, chưa thấy số văn bản trong docs**

| # | ID | Chuyên đề | Cơ sở ghi trong docs | Tiền tinh78 từ chối (đ) |
|---:|---|---|---|---:|
| 10 | 9.27 | Một người bệnh được thực hiện đồng thời nhiều DVKT khác nhau bởi nhiều nhân viên y tế khác nhau | (ô trống) | 66,615,104 |
| 11 | T78:25 | Không thanh toán thêm dịch vụ Siêu âm khi đã thanh toán dịch vụ Chọc sinh thiết u, hạch dưới hướng d | tinh78 (không ghi văn bản) | 14,832,246 |
| 12 | T78:43 | Không thanh toán DVKT tiêm bắp, tiêm tĩnh mạch, truyền tĩnh mạch, tháo bột, cắt chỉ, thay băng trong | tinh78 (không ghi văn bản) | 1,595,680 |
| 13 | 3.48 | Nội soi thực quản, dạ dày, tá tràng sai chỉ định | Quy trình số 14, 15, 63, 64: Nội soi thực quản, dạ dày, tá tràng không thực hiện với bệnh nhân suy tim. | 915,140 |
| 14 | 4.2 | Bơm thông lệ đạo | Chỉ định: Chít hẹp điểm lệ, tắc lệ quản ngang hoặc ống lệ mũi. (Mã bệnh liên quan: H04, H04.0, H04.1, H04.2,H0 | 276,700 |
| 15 | 3.10 | PHCN: Bó Parafin, Hồng ngoại, Chườm nóng, từ trường nhiệt, bùn khoáng | không thanh toán khi thực hiện trong cùng ngày y lệnh cho một vùng, vị trí hoặc một bộ phận đối với BN Thoái h | 0 |
| 16 | 3.11 | DVKT Đông y, PHCN sai chỉ định | Các DVKT đông y, PHCN ko thực hiện trong các trường hợp chống chỉ định: - Điện phân dẫn thuốc: Người mang máy | 0 |
| 17 | 3.13 | Dịch vụ kỹ thuật không được thực hiện cho bệnh nhân điều trị nội trú | Một số dịch vụ chỉ được thực hiện cho bệnh nhân ngoại trú | 0 |
| 18 | 3.18 | Thở máy, Oxy vượt quá số ngày điều trị | Thở máy và thở O2 là dịch vụ tính theo số lượng ngày điều trị tại BV, số lượng thanh toán vượt quá số ngày điề | 0 |
| 19 | 3.27 | Các dịch vụ kỹ thuật: Siêu âm trong lòng mạch hoặc Đo dự trữ lưu lượng động mạch vành FFR/Siêu âm trong lòng m | Có thực hiện can thiệp tim mạch. | 0 |
| 20 | 3.31 | Bệnh nhân thừa dịch vụ kỹ thuật ngoại trú | Đa phần các dịch vụ ở BN ngoại trú được thực hiện 01 lần/ ngày | 0 |
| 21 | 3.37 | Truyền hóa chất tĩnh mạch thống kê thanh toán nhiều hơn ngày sử dụng hóa chất | DVKT, thuốc, VTYT được thanh toán theo thực tế sử dụng của người bệnh | 0 |
| 22 | 3.43 | Thở máy thống kê thừa so với thời gian ra, vào viện | Thở máy là dịch vụ tính theo số giờ thực tế sử dụng. Nguyên giá trong Thông tư được tính là 24 giờ | 0 |
| 23 | 3.57 | Lấy nút biểu bì ống tai ngoài | Danh mục ICD X không có mã bệnh "Nút biểu bì ống tai", Quy trình kỹ thuật của BYT không có hướng dẫn kỹ thuật | 0 |
| 24 | 3.6 | Dịch vụ kỹ thuật PHCN đề nghị thanh toán BHYT vượt định mức | 1. Các DVKT phục hồi chức năng phải do người hành nghề có phạm vi hoạt động chuyên môn ghi trên chứng chỉ hành | 0 |
| 25 | 3.7 | Các dịch vụ kỹ thuật phục hồi chức năng thanh toán vượt liệu trình | Tổng số dịch vụ kỹ thuật phục hồi chức năng thanh toán tối đa không quá 06 dịch vụ kỹ thuật /ngày, trong đó: a | 0 |
| 26 | 3.74 | Tắm điều trị bệnh nhân bỏng | Thanh toán 01 lần/đợt điều trị đối với Vết bỏng ô nhiễm; thanh toán tối đa 2 lần/tuần đối với vết bỏng nhiễm k | 0 |
| 27 | 3.78 | Tập nuốt | Thanh toán đối với người bệnh có rối loạn nuốt cho một lượt khám bệnh, chữa bệnh: tối đa không quá 05 lần cho | 0 |
| 28 | 3.79 | Điều trị bằng bồn xoáy hoặc bể sục | Thanh toán tối đa 5 lần cho một lượt khám bệnh, chữa bệnh\[50\] đối với Hội chứng đau loạn dưỡng do chấn thươn | 0 |
| 29 | 3.8 | DVKT PHCN không có tác dụng với bệnh Thoái hóa cột sống cổ/ cột sống thắt lưng- cùng | Các DVKT thực hiện trong bệnh Thoái hóa cột sống cổ, Thoái hóa cột sống thắt lưng-cùng: Điều trị bằng nhiệt, Đ | 0 |
| 30 | 3.84 | Thở máy xâm nhập hai phổi độc lập | Người bệnh đã được đặt ống nội khí quản hai nòng. | 0 |

Còn 21 chuyên đề MISSING_RULE khác (không ghi số văn bản) nằm trong các bảng chi tiết bên dưới.

## Chi tiết A. Nguồn 1 (chuyen-de-matrix.md + pl9-matrix.md)

### PL1 Tiền khám (16 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 1.1 | Thanh toán chi phí khám bệnh sau đợt điều trị nội trú | IMPLEMENTED_UNVERIFIED | `EXAM_AFTER_INPATIENT`[-] | Rule chỉ bắt khi ICD 3 ký tự đầu của ca ngoại trú trùng ca nội trú và cùng ngày ra viện; ngoại lệ (bệnh khác/cấp cứu) chưa đối chiếu CV 4262, TT 52/2017. |
| 1.2 | Khám răng hàm mặt nhiều lần | IMPLEMENTED_UNVERIFIED | `EXAM_REPEATED_SPECIALTY`[-] | Rule gộp RHM/YHCT/PHCN, nhận diện chuyên khoa bằng từ khóa tên; ngoại lệ CV 285 chưa đối chiếu. |
| 1.3 | Khám YHCT, PHCN nhiều lần | IMPLEMENTED_UNVERIFIED | `EXAM_REPEATED_SPECIALTY`[-] | Như 1.2 (cùng một rule cho cả RHM, YHCT, PHCN). |
| 1.4 | Lượt khám ngoại trú BN ĐTĐ, THA dưới 3 tuần | IMPLEMENTED_UNVERIFIED | `EXAM_CHRONIC_UNDER_3W`[-] | Chỉ ICD E10-E14/I10-I15, cần patient_code; căn cứ TT 52/2017 chưa đọc gốc. |
| 1.5 | Khám Tai mũi họng đồng thời với Nội soi Tai mũi họng | IMPLEMENTED_UNVERIFIED | `EXAM_WITH_ENT_ENDOSCOPY`[-] | Nhận diện bằng tên dịch vụ; chưa đọc CV 285/CV 4861. |
| 1.6 | Tiền công khám của BN cấp cứu | IMPLEMENTED_UNVERIFIED | `EXAM_EMERGENCY_ADMIT`[-] | Rule dựa tên khoa giường chứa cấp cứu; ngoại lệ (khám trước khi vào cấp cứu) chưa kiểm. |
| 1.7 | Tách lượt KCB ngtru ở BN thực hiện DVKT cùng nhóm (Thay băng, cắt chỉ; YHCT, PHCN, Khí dung) | MISSING_DATA |  | Cần định nghĩa nhóm DVKT cùng loại + chuỗi lượt ngoại trú liên tiếp theo người bệnh (danh mục nhóm chưa có); căn cứ QĐ 4210 Bảng 1 chỉ tiêu 35 là chuẩn dữ liệu. |
| 1.8 | Tách lượt KCB ngtru ở BN chạy Thận nhân tạo chu kỳ | MISSING_DATA |  | Cần định nghĩa chu kỳ thận nhân tạo và cách gộp lượt (chưa có tham số); LAB_INTERVAL_DIALYSIS_CBC_30D là khớp từ khóa, không phải rule của chuyên đề này. |
| 1.9 | Tiền công khám của BN giường ban ngày | PARTIAL | `EXAM_IN_INPATIENT_WARD`[-] | Rule bắt công khám cùng khoa có giường nhưng không phân biệt giường ban ngày; điều kiện riêng của TT 01/2017, TT 01/2019 chưa mã hóa. |
| 1.10 | Tiền công khám của BN nội trú | IMPLEMENTED_UNVERIFIED | `EXAM_IN_INPATIENT_WARD`[-] | Dựa khoa giường = khoa dòng khám (so tên); chưa đối chiếu CV 285. |
| 1.11 | Nhân viên y tế KCB vượt công suất | PARTIAL | `EXAM_OVER_CAPACITY`[-], `ADMIN_EXAM_OVER_65_PER_DESK`[-] | Rule đếm dòng khám theo bác sĩ/ngày >65; nội dung khoản 6 Điều 5 TT 39/2018 (công suất nhân viên) chưa đọc nên chưa xác nhận trùng khớp. |
| 1.12 | Tiền khám lao ở bệnh nhân tuyến dưới, lĩnh thuốc theo đơn của đơn vị tuyến trên. | MISSING_DATA |  | Cần biết đơn thuốc của tuyến trên (dữ liệu ngoài ca) và ICD lao; EXAM_PICKUP_ONLY chỉ bắt MA_LOAI_KCB=07, không phải ca này. |
| 1.13 | Tiền công khám áp sai giá | PARTIAL | `PRICE_ABOVE_NQ`[-] | Chỉ bắt đơn giá vượt trần; chưa có kiểm tra áp sai mức giá khám theo hạng/tuyến (TT 22/2023 Điều 4 khoản 3). |
| 1.14 | Thống kê thanh toán tiền khám ở BN không thực hiện khám bệnh | PARTIAL | `EXAM_PICKUP_ONLY`[V] | Chỉ phủ trường hợp MA_LOAI_KCB=07; các ca khác "không thực hiện khám" (không có chỉ định/y lệnh) chưa có quy tắc. |
| 1.15 | Tiền khám ở BN lĩnh thuốc theo hẹn (không khám bệnh) | COVERED | `EXAM_PICKUP_ONLY`[V] | QĐ 1804 Phụ lục 01 mã 07 đã đọc gốc (ORIGINAL_READ); căn cứ chuyên đề ghi QĐ 824/2023 chưa đọc, nội dung khớp. |
| 1.16 | Thanh toán tiền khám bệnh đối với người bệnh khám bệnh và vào điều trị nội trú tại khoa cấp cứu, không đúng qu | IMPLEMENTED_UNVERIFIED | `EXAM_EMERGENCY_ADMIT`[-], `EXAM_IN_INPATIENT_WARD`[-] | Nguồn không ghi căn cứ pháp lý (ô trống); tinh78 KT223 là chuyên đề này. |

### PL2 Tiền giường (29 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 2.1 | Giường Hồi sức tích cực | MISSING_DATA |  | Cần cấu hình khoa/hạng HSTC và định nghĩa điều kiện giường HSTC; chưa có rule. |
| 2.2 | Giường Hồi sức cấp cứu | MISSING_DATA |  | Cần cấu hình khoa hồi sức cấp cứu; chưa có rule. |
| 2.3 | Giường điều trị Ngoại khoa áp sai giá theo phân loại PTTT | MISSING_DATA |  | Cần danh mục phân loại PTTT (loại 1/2/3/đặc biệt) theo mã DVKT; BED_SURGICAL_PRICE_* không kiểm phân loại. |
| 2.4 | Giường điều trị Ngoại khoa áp sai giá so với thời gian PT | IMPLEMENTED_UNVERIFIED | `BED_SURGICAL_PRICE_BEFORE_SURGERY`[P], `BED_SURGICAL_PRICE_OVER_10_DAYS`[P] | Căn cứ PARTIAL (TT39 Điều 4c k3, k14); chưa kiểm ngoại lệ chuyển khoa/chuyển cơ sở. |
| 2.5 | Giường điều trị Ngoại khoa ở BN không phẫu thuật | IMPLEMENTED_UNVERIFIED | `BED_SURGICAL_PRICE_NO_PROCEDURE`[P] | Căn cứ PARTIAL (TT39 Điều 4c k3). |
| 2.6 | Giường Ngoại khoa BN PT Phaco sai phân loại | MISSING_DATA |  | Cần phân loại PT Phaco/PTTT theo mã; chưa có rule. |
| 2.7 | Thanh toán tiền giường ngoại khoa sau phẫu thuật không đúng phân loại phẫu thuật | DUPLICATE | → 2.3 (MISSING_DATA) | Cùng nội dung 2.3. |
| 2.8 | Giường điều trị BN mổ Phaco 01 mắt | MISSING_DATA |  | Quy định QĐ 4068/2016 (số ngày giường Phaco 1 mắt) chưa đọc gốc, chưa có tham số. |
| 2.9 | Giường điều trị BN mổ Phaco 02 mắt | MISSING_DATA |  | Như 2.8 (Phaco 2 mắt). |
| 2.10 | Giường đẻ thường | IMPLEMENTED_UNVERIFIED | `BED_DELIVERY_OVER_NORM`[-] | Ngưỡng >3 ngày đẻ thường; nguồn chuyên đề không ghi căn cứ pháp lý. |
| 2.11 | Giường đẻ mổ | IMPLEMENTED_UNVERIFIED | `BED_DELIVERY_OVER_NORM`[-] | Ngưỡng >7 ngày mổ lấy thai; nguồn chuyên đề không ghi căn cứ pháp lý; nhận diện theo từ khóa tên. |
| 2.12 | Giường điều trị bất hợp lý ( các bệnh không cần thiết điều trị nội trú) | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ; cần danh mục bệnh không cần nội trú (giám định chuyên môn). tinh78 "chỉ định nội trú bệnh nhẹ" trùng chuyên đề này. |
| 2.13 | Giường Nội khoa loại 1 sai Thông tư 37, 15,39 | MISSING_DATA |  | Cần phân loại giường nội khoa loại 1/2 theo bệnh/khoa; chưa có rule. |
| 2.14 | Giường Nội khoa loại 2 sai Thông tư37, 15,39 | MISSING_DATA |  | Như 2.13 (loại 2). |
| 2.15 | Giường không chăm sóc y tế | IMPLEMENTED_UNVERIFIED | `BED_NO_CARE_DAY`[-] | Chỉ chạy khi file có MA_NHOM; căn cứ CV 4262 chưa đọc gốc. |
| 2.16 | Giường BN sử dụng thuốc đơn giản | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ và không định nghĩa "thuốc đơn giản". |
| 2.17 | Giường thống kê thừa | COVERED | `BED_STATISTICAL_EXCESS`[V] | TT39 Điều 4c k1 a,b đã đọc gốc (ORIGINAL_READ); chuyên đề trích TT 39/2018 (bản gốc), nội dung ngày ra-ngày vào(+1) khớp. |
| 2.18 | Tiền giường sơ sinh thanh toán bất hợp lý | MISSING_DATA |  | Luật BHYT Điều 21 k1a chỉ là cơ sở chung; chưa định nghĩa "bất hợp lý" (sơ sinh nằm cùng mẹ?) nên chưa mã hóa. |
| 2.19 | Giường \<=4h, \<24h thanh toán sai quy định | COVERED | `BED_SHORT_STAY`[V] | TT39 Điều 4c k1 c,d đã đọc gốc; ngưỡng ≤240 phút/<1440 phút khớp. |
| 2.20 | Giường của bệnh nhân ra viện trước 09h sáng | IMPLEMENTED_UNVERIFIED | `BED_EARLY_DISCHARGE`[-] | Căn cứ chuyên đề là Chỉ thị 25/CT-BYT (không phải quy phạm thanh toán); chưa đối chiếu. |
| 2.21 | Tiền Giường bệnh nhân YHCT, PHCN | MISSING_DATA |  | Cần loại cơ sở YHCT/giường YHCT/PHCN; TT 01/2019, TT 13/2019 chưa đọc gốc. |
| 2.22 | Giường BN không nằm ghép | IMPLEMENTED_UNVERIFIED | `BED_SHARED_UNDERPAID_RATIO`[P] | Căn cứ PARTIAL (TT39 4c k4b đã đọc; CV 644 chưa tìm được bản gốc); chuyên đề cite TT 22/2023 Điều 6 k4. |
| 2.23 | Thanh toán số ngày giường điều trị nội trú không đúng quy định tại điểm a và điểm b khoản 1 Điều 6 Thông tư số | DUPLICATE | → 2.17 (COVERED) | Cùng nội dung 2.17 (điểm a,b khoản 1 Điều 6 TT 22/2023). |
| 2.24 | Thanh toán tiền giường ở CS KCB có số giường thực kê cao hơn phê duyệt sai quy định | PARTIAL | `BED_OVER_CAPACITY`[P] | Rule so số ca/ngày với số giường THỰC KÊ cấu hình; chuyên đề so thực kê với số giường được PHÊ DUYỆT (NĐ 96 Điều 67): chưa có cấu hình giường phê duyệt/giấy phép. |
| 2.25 | Thanh toán ngày giường băng ca, giường gấp nguyên giá | PARTIAL | `BED_FOLDING_FULL_PRICE`[V] | Chỉ bắt mã K (chuẩn cũ); chuẩn QĐ 3556 ghi TYLE_TT_DV=50 không còn tiền tố K; xem legal ORIGINAL_READ (TT39 k13, QĐ 3556 Bảng 3). |
| 2.26 | Thanh toán giường điều trị nội trú ban ngày tại cơ sở khám bệnh chữa bệnh YHCT không đúng quy định tại Thông t | MISSING_DATA |  | Cần loại cơ sở YHCT và giường ban ngày YHCT; TT 01/2019, CV 4712 chưa đọc gốc. |
| 2.27 | Giường YHCT ban ngày có thời gian thực hiện thủ thuật \<04h | PARTIAL | `BED_SHORT_STAY`[V] | Chỉ bắt tổng thời gian nằm ≤4h, chưa tính thời gian thực hiện thủ thuật YHCT (exec_at có trong ReviewLine nhưng chưa dùng). |
| 2.28 | Thanh toán tiền giường bệnh đối với các trường hợp người bệnh điều trị nhiều bệnh cùng lúc tại các khoa theo h | IMPLEMENTED_UNVERIFIED | `BED_MULTI_DEPT_DAY_OVER`[V] | Rule có căn cứ ORIGINAL_READ (TT39 Điều 4c k2) nhưng văn bản chuyên đề bị cắt cụt trong nguồn nên chưa xác nhận điều kiện khớp hoàn toàn; rule không có dòng kiểm toán thực tế. |
| 2.29 | Giường BN điều trị Ngoại trú không cần thiết nhập viện PHCN; YHCT. CXK, Dạ Dày | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ; cần danh mục bệnh/DVKT ngoại trú; chưa có rule. |

### PL3 Dịch vụ kỹ thuật (101 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 3.1 | Dịch vụ kỹ thuật Tiêm hậu nhãn cầu, tiêm cạnh nhãn cầu trong cơ cấu phẫu thuật mắt | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY`[-] | Căn cứ quy trình số 18 chưa đọc gốc. |
| 3.2 | Áp sai giá Phẫu thuật mộng có ghép | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ; cần danh mục giá mộng có ghép/không ghép. |
| 3.3 | DVKT tiền phẫu thuật Phaco | MISSING_DATA |  | Cần danh mục DVKT tiền phẫu thuật + ICD H25 không bệnh kèm (điều kiện ICD kèm theo chưa mã hóa). |
| 3.4 | Phẫu thuật Cắt mống mắt chu biên làm đồng thời với Cắt bè củng giác mạc hoặc PT lấy thủy tinh thể trong bao | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION`[-] | Chưa đối chiếu văn bản gốc. |
| 3.5 | Thanh toán chi phí các dịch vụ kỹ thuật thủy châm do người chỉ định hoặc người thực hiện không đúng chức danh | PARTIAL | `REF_STAFF_OUT_OF_SCOPE`[-] | Rule dùng RPC phạm vi hành nghề theo kỹ thuật PL1, không có danh mục chức danh cho thủy châm (TT 32/2023 Điều 10 k2). |
| 3.6 | Dịch vụ kỹ thuật PHCN đề nghị thanh toán BHYT vượt định mức | MISSING_RULE |  | Engine LIMIT_EXCEEDED có sẵn (ReviewLimit) nhưng không có dữ liệu định mức PHCN theo DVKT trong repo; thực hiện được; nguồn không ghi số văn bản (chỉ ghi nội dung định mức). |
| 3.7 | Các dịch vụ kỹ thuật phục hồi chức năng thanh toán vượt liệu trình | MISSING_RULE |  | Engine LIMIT_EXCEEDED (scope CASE) có sẵn nhưng chưa có dữ liệu liệu trình PHCN; thực hiện được; nguồn không ghi số văn bản. |
| 3.8 | DVKT PHCN không có tác dụng với bệnh Thoái hóa cột sống cổ/ cột sống thắt lưng- cùng | MISSING_RULE |  | ICD DENY theo DVKT PHCN (thoái hóa cột sống) thực hiện được với cơ chế ICD_CONTRAINDICATED nhưng chưa có rule/danh mục nạp; nguồn chỉ ghi nội dung lâm sàng, không có số văn bản. |
| 3.9 | Vận động trị liệu hô hấp | MISSING_RULE |  | Chỉ định theo ICD bệnh hô hấp; thực hiện được bằng cơ chế ICD allow nhưng chưa có rule cụ thể; nguồn không ghi số văn bản. |
| 3.10 | PHCN: Bó Parafin, Hồng ngoại, Chườm nóng, từ trường nhiệt, bùn khoáng | MISSING_RULE |  | Cặp/nhóm PHCN nhiệt không thanh toán cùng ngày y lệnh: thực hiện được bằng cặp loại trừ NOT_CONCURRENT nhưng chưa có rule; nguồn không ghi số văn bản. |
| 3.11 | DVKT Đông y, PHCN sai chỉ định | MISSING_RULE |  | Chống chỉ định PHCN/Đông y theo ICD; chưa có rule/danh mục; nguồn không ghi số văn bản. |
| 3.12 | Thay băng sai quy định | MISSING_DATA |  | Điều kiện chiều dài vết thương không có trong ReviewLine; chưa có rule (chỉ có DVKT_CESAREAN_DRESSING_OVER_3 cho mổ lấy thai). |
| 3.13 | Dịch vụ kỹ thuật không được thực hiện cho bệnh nhân điều trị nội trú | MISSING_RULE |  | Danh mục DVKT chỉ ngoại trú + visit_type: thực hiện được nhưng chưa có rule; nguồn không ghi số văn bản. |
| 3.14 | Hút đờm trong quy trình DVKT khác | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE`[-] | Chưa đối chiếu văn bản gốc. |
| 3.15 | Chụp động mạch dưới DSA đồng thời với can thiệp tim mạch | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION`[-] | Chưa đối chiếu văn bản gốc. |
| 3.16 | Gây mê khác trong Nội soi đại tràng | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA`[-] | Chưa đối chiếu văn bản gốc. |
| 3.17 | Hút dẫn lưu khoang màng phổi bằng máy hút áp lực âm liên tục | IMPLEMENTED_UNVERIFIED | `DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY`[-], `DVKT_CHEST_DRAIN_REPEAT`[-] | Hai rule trùng nội dung nhau; chưa đối chiếu văn bản gốc. |
| 3.18 | Thở máy, Oxy vượt quá số ngày điều trị | MISSING_RULE |  | Chưa có rule so số lượng thở máy/oxy với số ngày điều trị (ReviewLine có quantity, treat_days); nguồn không ghi số văn bản. |
| 3.19 | Hút huyết khối ĐMV đồng thời với Chụp, nong và đặt Stent ĐMV | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING`[-] | QĐ 3983/2014 chưa đọc gốc. |
| 3.20 | Siêu âm tuyến giáp làm đồng thời với Siêu âm hạch cổ, tuyến nước bọt, cơ phần mềm vùng cổ mặt | IMPLEMENTED_UNVERIFIED | `THYROID_US_WITH_NECK_US`[-] | Chưa đối chiếu văn bản gốc. |
| 3.21 | Siêu âm ổ bụng làm đồng thời với siêu âm hệ tiết niệu, siêu âm tử cung phần phụ qua đường bụng | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN`[-] | Chưa đối chiếu văn bản gốc (tinh78 KT217). |
| 3.22 | Siêu âm thực hiện đồng thời với DVKT điện quang can thiệp | MISSING_RULE |  | Cặp siêu âm + DVKT điện quang can thiệp (quy trình 145-159, QĐ 25/QĐ-BYT) thực hiện được theo tên dịch vụ; chưa có rule. |
| 3.23 | Siêu âm Doppler tim | PARTIAL | `DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO`[-] | Rule chỉ ghép Doppler tim với siêu âm tim cản âm; chuyên đề nói "không thanh toán khi thực hiện siêu âm tim" (văn bản bị cắt), chưa xác nhận ghép với siêu âm tim thường. |
| 3.24 | Siêu âm tim cản âm | MISSING_DATA |  | Chỉ định lâm sàng (phát hiện ...) không có trong dữ liệu. |
| 3.25 | Siêu âm tim qua thực quản | MISSING_DATA |  | Chỉ định lâm sàng (phẫu thuật/can thiệp) không có trong dữ liệu. |
| 3.26 | Siêu âm tim 4D | MISSING_DATA |  | Chỉ định lâm sàng (cho PT/can thiệp tim) không có trong dữ liệu. |
| 3.27 | Các dịch vụ kỹ thuật: Siêu âm trong lòng mạch hoặc Đo dự trữ lưu lượng động mạch vành FFR/Siêu âm trong lòng m | MISSING_RULE |  | Siêu âm trong lòng mạch/FFR chỉ thanh toán khi có can thiệp tim mạch cùng ca: thực hiện được theo tên dịch vụ; chưa có rule; nguồn không ghi số văn bản. |
| 3.28 | Có thực hiện can thiệp tim mạch. | MISSING_DATA |  | Dòng nguồn bị lệch (tiêu đề là điều kiện, tên chuyên đề thật không trích được); cần đối chiếu lại nguồn. |
| 3.29 | HDF-online thống kê thừa | IMPLEMENTED_UNVERIFIED | `DVKT_HDF_ONLINE_FREQUENCY`[-], `HD_WITH_HDF_SAME_DAY`[-], `HD_AND_HDF_SAME_MONTH`[-] | Rule kiểm tần suất/đồng thời, không kiểm chỉ định lâm sàng (a, b ...). |
| 3.30 | DVKT làm nhiều lần trong cùng ngày YL | PARTIAL | `DUPLICATE_ITEM`[-], `LIMIT_EXCEEDED`[-] | DUPLICATE_ITEM chỉ bắt cùng mã/ngày; "cùng một phương pháp" khác mã chưa phủ; LIMIT_EXCEEDED cần cấu hình. |
| 3.31 | Bệnh nhân thừa dịch vụ kỹ thuật ngoại trú | MISSING_RULE |  | Engine LIMIT_EXCEEDED/DUPLICATE_ITEM có sẵn nhưng chưa có giới hạn 1 lần/ngày cho DVKT ngoại trú theo mã; thực hiện được; nguồn không ghi số văn bản. |
| 3.32 | DVKT không phù hợp giới tính | IMPLEMENTED_UNVERIFIED | `DVKT_SEX_MISMATCH`[-] | Danh mục DVKT-giới tính chưa đối chiếu; chuẩn GIOI_TINH 1/2/3 đã đọc ở QĐ 3556. |
| 3.33 | DVKT trong quy trình của DVKT khác | PARTIAL | `NOT_CONCURRENT`[-] | Chỉ là tập hợp các cặp trong quy trình; chỉ phủ các cặp đã cấu hình/DVKT_PAIR_*; chuyên đề tổng quát. |
| 3.34 | Dịch vụ kỹ thuật ngoài danh mục tương đương | PARTIAL | `DVKT_SUFFIX_CODE_CHECK`[-] | Rule chỉ kiểm hậu tố _TB/0000 có giá; chưa kiểm danh mục tương đương theo khoản 1,2 Điều ... (văn bản bị cắt). |
| 3.35 | Dịch vụ kỹ thuật Hút đờm qua ống NKQ/canuyn mở khí quản bằng ống thông kín ở BN không đặt NKQ/ mở khí quản | IMPLEMENTED_UNVERIFIED | `DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE`[-] | Chưa đối chiếu văn bản gốc. |
| 3.36 | Dịch vụ kỹ thuật Hút đờm qua ống NKQ/canuyn mở khí quản bằng ống thông kín thống kê thừa | IMPLEMENTED_UNVERIFIED | `DVKT_CLOSED_SUCTION_OVER_BED_DAYS`[-] | Ngưỡng ngày giường/3 chưa đối chiếu văn bản gốc. |
| 3.37 | Truyền hóa chất tĩnh mạch thống kê thanh toán nhiều hơn ngày sử dụng hóa chất | MISSING_RULE |  | So số lần truyền hóa chất với số ngày có thuốc hóa chất: thực hiện được theo tên/quantity; chưa có rule; nguồn không ghi số văn bản. |
| 3.38 | Dịch vụ Monitoring sản khoa thanh toán nhiều hơn 01 lần/ngày | IMPLEMENTED_UNVERIFIED | `DVKT_OBSTETRIC_MONITOR_REPEAT`[-] | Chưa đối chiếu văn bản gốc. |
| 3.39 | Đặt sonde bàng quang trong phẫu thuật | IMPLEMENTED_UNVERIFIED | `DVKT_CATHETER_IN_SURGERY`[-] | Chưa đối chiếu văn bản gốc. |
| 3.40 | Lọc máu cấp cứu | MISSING_DATA |  | Chỉ định lâm sàng (quá tải dịch...) không có trong dữ liệu. |
| 3.41 | Lọc máu cấp cứu ở người bệnh đã có cầu tay | PARTIAL | `DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER`[-] | Rule bắt cặp lọc máu cấp cứu + catheter nhưng không biết người bệnh đã có cầu tay AVF (ngoại lệ chính). |
| 3.42 | Thanh toán DVKT cận lâm sàng sai quy định về ký hợp đồng chuyền DVKT CLS | MISSING_DATA |  | Cần danh mục hợp đồng chuyển DVKT CLS của cơ sở (dữ liệu ngoài file). |
| 3.43 | Thở máy thống kê thừa so với thời gian ra, vào viện | MISSING_RULE |  | So số giờ thở máy với thời gian vào-ra viện: thực hiện được (admit_at/discharge_at/quantity); chưa có rule; nguồn không ghi số văn bản. |
| 3.44 | Truyền hóa chất tĩnh mạch ở bệnh nhân nội trú áp sai giá ngoại trú | MISSING_RULE |  | Truyền hóa chất ngoại trú (STT 1181 PL3 TT 22/2023) áp cho nội trú: thực hiện được theo mã DVKT + MA_LOAI_KCB; chưa có rule. |
| 3.45 | DVKT sử dụng giá cũ cao hơn giá mới | PARTIAL | `PRICE_ABOVE_NQ`[-] | Rule dùng bảng giá theo kỳ hiệu lực nhưng nguồn giá theo kỳ chưa nạp đủ; đơn giá bệnh viện vs "giá cũ cao hơn giá mới" phụ thuộc cấu hình. |
| 3.46 | Nội soi thực quản dạ dày tá tràng có sinh thiết làm đồng thời với Nội soi thực quản dạ dày tá tràng không sinh | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN`[-] | Chưa đối chiếu văn bản gốc. |
| 3.47 | Nội soi đại trực tràng làm đồng thời với can thiệp ống tiêu hóa | IMPLEMENTED_UNVERIFIED | `ENDOSCOPY_DIAG_WITH_INTERVENTION`[-] | Rule phạm vi đại/trực/sigma chẩn đoán + can thiệp; chưa đối chiếu văn bản gốc. |
| 3.48 | Nội soi thực quản, dạ dày, tá tràng sai chỉ định | MISSING_RULE |  | Chỉ định nội soi TQ-DD-TT theo ICD (QĐ 5643/ quy trình 14,15,63,64): thực hiện được bằng cơ chế ICD allow; chưa có rule (tinh78 KT84 suy tim). |
| 3.49 | Nội soi thực quản- dạ dày- tá tràng làm đồng thời với Nội soi can thiệp thực quản- dạ dày- tá tràng | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION`[-] | Chưa đối chiếu văn bản gốc (tinh78 KT01_18). |
| 3.50 | Nội soi tiêu hóa có sinh thiết không thực hiện giải phẫu bệnh | IMPLEMENTED_UNVERIFIED | `DVKT_BIOPSY_WITHOUT_PATHOLOGY`[-] | Rule nhận diện bằng tên; chưa đối chiếu văn bản gốc. |
| 3.51 | Thanh toán DV Nội soi có sinh thiết (Nội soi thực quản dạ dày tá tràng, nội soi ổ bụng,...) nhưng không làm xé | DUPLICATE | → 3.50 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.50 (tinh78 KT64). |
| 3.52 | DVKT Điều trị đích trong ung thư | MISSING_DATA |  | Nguồn nêu BYT chưa ban hành hướng dẫn; cần danh mục thuốc/phác đồ đích; chưa mã hóa. |
| 3.53 | Chọc hút kim nhỏ làm đồng thời với Nhuộm May | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_FNA_WITH_MGG_STAIN`[-] | Chưa đối chiếu văn bản gốc. |
| 3.54 | Vi khuẩn nuôi cấy, định danh và kháng thuốc hệ thống tự động làm đồng thời với Vi khuẩn kháng thuốc hệ thống t | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE`[-] | Chưa đối chiếu văn bản gốc. |
| 3.55 | Thanh toán DVKT chuyên khoa Nhi đối với BN \>16t | MISSING_DATA |  | Cần phân loại mã DVKT chuyên khoa Nhi (danh mục); ReviewLine có tuổi nhưng không có danh mục. |
| 3.56 | Làm thuốc tai làm đồng thời với Lấy nút biểu bì ống tai | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_EAR_MEDICATION_WITH_WAX_REMOVAL`[-] | Chưa đối chiếu văn bản gốc. |
| 3.57 | Lấy nút biểu bì ống tai ngoài | MISSING_RULE |  | Chỉ định lấy nút biểu bì ống tai theo ICD (H61.2): thực hiện được theo ICD; chưa có rule; nguồn nêu danh mục ICD X không có mã bệnh. |
| 3.58 | Nội soi tai mũi họng không đúng chỉ định theo Quyết định: 5643/QĐ - BYT ngày 31/12/2015 của Bộ y tế. | MISSING_RULE |  | Chỉ định nội soi TMH theo ICD (QĐ 5643/2015): thực hiện được; chưa có rule (ENT_ENDOSCOPY_WITH_EAR_WAX là cặp khác). |
| 3.59 | Thanh toán dịch vụ “Hút đờm qua ống nội khí quản/canuyn mở khí quản bằng ống thông kín (có thở máy)” khi người | DUPLICATE | → 3.35 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.35 (hút đờm ống thông kín khi không có thở máy/NKQ). |
| 3.60 | Phẫu thuật nội soi ruột thừa không thanh toán giải phẫu bệnh hoặc mô bệnh học | IMPLEMENTED_UNVERIFIED | `DVKT_BIOPSY_WITHOUT_PATHOLOGY`[-] | Rule gồm "phẫu thuật nội soi cắt ruột thừa" không GPB; nguồn không ghi căn cứ. |
| 3.61 | Thanh toán DVKT Rửa bàng quang đồng thời Đặt ống sonde bàng quang | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BLADDER_WASH_WITH_CATHETER`[-] | Nguồn không ghi căn cứ. |
| 3.62 | Thanh toán sai giá DVKT XQ Blondeau + hirtz (chụp số hóa 2 tư thế hoặc 2 phim) | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ; chưa có rule về chụp XQ Blondeau-Hirtz. |
| 3.63 | Cắt u phì đại lành tính tuyến tiền liệt qua nội soi áp sai giá, trừ về giá Nội soi cắt đốt u lành tuyến tiền l | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ; chưa có rule trừ giá cắt đốt u tuyến tiền liệt qua nội soi. |
| 3.64 | Không thanh toán thêm phẫu thuật mở sào bào khi đã thanh toán các phẫu thuật tạo hình tai giữa | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY`[-] | Chưa đối chiếu văn bản gốc. |
| 3.65 | Thanh toán Phẫu thuật gan các loại, không thanh toán thêm Phẫu thuật Cắt túi mật | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY`[-] | Chưa đối chiếu văn bản gốc. |
| 3.66 | Thanh toán Phẫu thuật cắt ruột thừa, Phẫu thuật chửa ngoài tử cung vỡ, Phẫu thuật lấy thai, không thanh toán t | PARTIAL | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY`[-] | Văn bản chuyên đề bị cắt cụt ("không thanh toán thêm ..."); chỉ ghép được một phần theo quy trình QĐ 201/QĐ-BYT. |
| 3.67 | Thanh toán Phẫu thuật mở sụn giáp dây thanh không thanh toán thêm Phẫu thuật mở khí quản | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY`[-] | Chưa đối chiếu văn bản gốc. |
| 3.68 | Thanh toán Phẫu thuật nội soi cắt gan, cắt gan trái mở rộng, cắt thuỳ gan trái, không thanh toán thêm Phẫu thu | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_LYMPH_DISSECTION_WITH_LIVER_RESECTION`[-] | Văn bản chuyên đề bị cắt, đối tượng "không thanh toán thêm" suy ra từ rule; nguồn ghi căn cứ "-". |
| 3.69 | Thanh toán Phẫu thuật cắt nang thừng tinh một bên, không thanh toán thêm phẫu thuật thoát vị bẹn | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST`[-] | QĐ 196/2014 chưa đọc gốc. |
| 3.70 | Phẫu thuật vá màng cứng hoặc tạo hình màng cứng đồng thời Phẫu thuật u não các loại | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR`[-] | QĐ 200/2014, QĐ 4485/2016 chưa đọc gốc. |
| 3.71 | Thanh toán Phẫu thuật dạ dày các loại, không thanh toán thêm Phẫu thuật Nạo vét hạch | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_LYMPH_DISSECTION_WITH_GASTRIC_SURGERY`[-] | QĐ 4491/2016 chưa đọc gốc. |
| 3.72 | Thanh toán “Phẫu thuật khâu lỗ thủng dạ dày tá tràng”, không thanh toán thêm phẫu thuật "Mở bụng thăm dò, lau | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR`[-] | Chưa đối chiếu văn bản gốc. |
| 3.73 | Không thanh toán dịch vụ “thay băng vết mổ có chiều dài trên 15cm đến 30cm” lần thứ 4 trở đi đối với các trườn | IMPLEMENTED_UNVERIFIED | `DVKT_CESAREAN_DRESSING_OVER_3`[-] | TT 39/2024 Điều 1 k4 điểm d chưa có trong bhyt-rule-legal.ts. |
| 3.74 | Tắm điều trị bệnh nhân bỏng | MISSING_RULE |  | Tắm bỏng 01 lần/đợt: giới hạn số lượng theo ca, thực hiện được; chưa có rule/ReviewLimit; nguồn không ghi số văn bản. |
| 3.75 | Đo áp lực bàng quang bằng máy niệu động học | MISSING_DATA |  | Chỉ định lâm sàng (rối loạn bàng quang) cần ICD + điều kiện chức năng; chưa có rule. |
| 3.76 | Đo áp lực bàng quang bằng cột thước nước | MISSING_DATA |  | Chỉ định lâm sàng (tổn thương tủy sống) chưa có rule. |
| 3.77 | Tập mạnh cơ đáy chậu (cơ sàn chậu, Pelvis floor) | NO_LEGAL_BASIS |  | Nguồn không ghi nội dung/căn cứ. |
| 3.78 | Tập nuốt | MISSING_RULE |  | Tập nuốt cho NB rối loạn nuốt: thực hiện được theo ICD (R13...); chưa có rule; nguồn không ghi số văn bản. |
| 3.79 | Điều trị bằng bồn xoáy hoặc bể sục | MISSING_RULE |  | Bồn xoáy tối đa 5 lần/lượt KCB: giới hạn số lượng theo ca, thực hiện được; chưa có rule/ReviewLimit; nguồn không ghi số văn bản. |
| 3.80 | Thăm dò huyết động theo phương pháp PiCCO | MISSING_DATA |  | Chỉ định lâm sàng (sốc, không đáp ứng truyền dịch) không có trong dữ liệu. |
| 3.81 | Hạ thân nhiệt chỉ huy | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 3.82 | Lọc máu hấp phụ bằng quả lọc resin | MISSING_DATA |  | Chỉ định lâm sàng (ngộ độc...) không có trong dữ liệu. |
| 3.83 | Thẩm tách siêu lọc máu (Hemodiafiltration offline: HDF ON - LINE) | DUPLICATE | → 3.29 (IMPLEMENTED_UNVERIFIED) | Cùng dịch vụ HDF-online với 3.29. |
| 3.84 | Thở máy xâm nhập hai phổi độc lập | MISSING_RULE |  | Thở máy hai phổi độc lập chỉ khi có đặt ống NKQ hai nòng cùng ca: thực hiện được theo tên dịch vụ; chưa có rule; nguồn không ghi số văn bản. |
| 3.85 | Đặt nội khí quản có cửa hút trên bóng chèn | MISSING_DATA |  | Tiên lượng thở máy >48 giờ là điều kiện lâm sàng, không có trong dữ liệu. |
| 3.86 | Điều trị rối loạn nhịp tim phức tạp bằng sóng cao tần | MISSING_RULE |  | Chỉ định theo ICD rối loạn nhịp (I47-I49): thực hiện được; chưa có rule; nguồn không ghi số văn bản. |
| 3.87 | Điện não đồ video | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 3.88 | Đo đa ký hô hấp | MISSING_RULE |  | Đo đa ký hô hấp chỉ định chẩn đoán ngừng thở khi ngủ (ICD G47.3): thực hiện được; chưa có rule; nguồn không ghi số văn bản. |
| 3.89 | Đặt nội khí quản 2 nòng | MISSING_DATA |  | Chỉ định lâm sàng (ho máu) không có trong dữ liệu. |
| 3.90 | Đo biến đổi thể tích toàn thân - Body Plethysmography | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 3.91 | Tiêm khớp (khớp/gân /điểm bám gân/ cân/cạnh cột sống /ngoài màng cứng) | MISSING_RULE |  | Tiêm khớp ≤3 vị trí/đợt: giới hạn số lượng theo ca, thực hiện được; chưa có rule; nguồn không ghi số văn bản. |
| 3.92 | Tắm điều trị người bệnh trong hồi sức, cấp cứu bỏng | MISSING_DATA |  | Điều kiện diện tích bỏng không có trong dữ liệu. |
| 3.93 | Tiêm Botulinum toxine vào cơ thành bàng quang để điều trị bàng quang tăng hoạt động | MISSING_RULE |  | Chỉ định tiêm Botulinum bàng quang theo ICD bàng quang tăng hoạt: thực hiện được; chưa có rule; nguồn không ghi số văn bản. |
| 3.94 | Sử dụng oxy cao áp điều trị vết thương mạn tính | MISSING_DATA |  | Điều kiện vết thương không liền >6 tuần không có trong dữ liệu. |
| 3.95 | Thanh toán dịch vụ “Hút dịch khớp gối”, không thanh toán thêm dịch vụ “Tiêm khớp gối ; Thanh toán dịch vụ “Hú | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI`[-], `DVKT_PAIR_JOINT_ASPIRATION_INJECTION_CO_TAY`[-], `DVKT_PAIR_JOINT_ASPIRATION_INJECTION_HANG`[-] | Văn bản chuyên đề cắt cụt; ba rule gối/cổ tay/háng, chưa đối chiếu gốc. |
| 3.96 | Thanh toán siêu âm hệ tiết niệu hoặc siêu âm tử cung phần phụ đồng thời với siêu âm ổ bụng, không đúng quy trì | DUPLICATE | → 3.21 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.21. |
| 3.97 | Thanh toán các DVKT phục hồi chức năng đối với các trường hợp chống chỉ định theo Quyết định 3553/QĐ-BYT ngày | MISSING_RULE |  | Chống chỉ định PHCN (QĐ 3553/QĐ-BYT) theo ICD (khối u...): thực hiện được bằng ICD DENY; chưa có rule (tinh78 KT79). |
| 3.98 | DVKT chưa được cấp có thẩm quyền phê duyệt | PARTIAL | `TECHNIQUE_NOT_APPROVED_FOR_DEPT`[-] | Rule chỉ xét mã đã có trong danh mục kỹ thuật PL1 và khoa chưa được duyệt; không bắt DVKT hoàn toàn chưa được phê duyệt. |
| 3.99 | DVKT " chích nhọt ống tai ngoài " bác sỹ thực hiện không đúng quy trình 2831/QĐ-BYT ngày 4/7/2018 ( người thực | PARTIAL | `REF_STAFF_OUT_OF_SCOPE`[-] | Chỉ qua RPC phạm vi hành nghề; chưa mã hóa điều kiện riêng QĐ 2831/2018 cho chích nhọt ống tai. |
| 3.100 | Lấy cao răng không đúng quyết định 3207/QĐ-BYT ngày 29/08/2013 của Bộ y tế về việc ban hành Hướng dẫn Quy trìn | MISSING_DATA |  | Nội dung hạn chế của QĐ 3207/2013 (lấy cao răng) chưa đọc gốc, chưa có tham số. |
| 3.101 | Thanh toán dịch vụ kỹ thuật vật lý trị liệu vượt quá số lượng quy định tại Thông tư số 50/2017/TT-BYT (các kỹ | MISSING_RULE |  | Engine LIMIT_EXCEEDED có sẵn nhưng chưa có ReviewLimit cho DVKT vật lý trị liệu theo TT 50/2017/TT-BYT (tinh78 KT147; VTYT_TOTAL_OVER_45_SALARY là khớp từ khóa sai); thực hiện được. |

### PL4 Phẫu thuật, thủ thuật (39 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 4.1 | Điều trị tủy răng không chụp phim cận chóp | IMPLEMENTED_UNVERIFIED | `PTTT_ENDODONTIC_NO_XRAY`[-] | Chưa đối chiếu văn bản gốc (tinh78 KT04). |
| 4.2 | Bơm thông lệ đạo | MISSING_RULE |  | Bơm thông lệ đạo chỉ định ICD chít hẹp điểm lệ/tắc lệ quản: thực hiện được; chưa có rule (tinh78 KT25); nguồn không ghi số văn bản. |
| 4.3 | Phẫu thuật,thủ thuật lần 2 trở đi trong cùng ca thực hiện | IMPLEMENTED_UNVERIFIED | `PTTT_MULTI_PROCEDURE_RATIO`[-] | Rule nhận diện PTTT bằng MA_NHOM/tên, ghi chú nghi ngờ trong audit; chưa đối chiếu văn bản gốc (tinh78 KT08). |
| 4.4 | Nội soi Tai mũi họng sai chỉ định | DUPLICATE | → 3.58 (MISSING_RULE) | Cùng nội dung 3.58. |
| 4.5 | Phẫu thuật Viêm phúc mạc ruột thừa | MISSING_RULE |  | Viêm phúc mạc ruột thừa cần ICD K35.x phù hợp (người lớn/trẻ em): thực hiện được; chưa có rule. |
| 4.6 | Tạo thông Động tĩnh mạch | MISSING_RULE |  | Tạo thông động tĩnh mạch chỉ cho BN chạy thận (ICD N18...): thực hiện được; chưa có rule. |
| 4.7 | Đặt catheter | PARTIAL | `DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER`[-] | Như 3.41: chưa biết đã có AVF. |
| 4.8 | Điều trị bằng máy kéo giãn cột sống | MISSING_RULE |  | Chống chỉ định máy kéo giãn cột sống theo ICD: thực hiện được bằng ICD DENY; chưa có rule. |
| 4.9 | PT Cắt bỏ dây chằng vàng làm đồng thời với PT Cố định cột sống | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM`[-] | Chưa đối chiếu văn bản gốc. |
| 4.10 | Nội soi đặt sonde JJ làm đồng thời với Nội soi tán sỏi niệu quản | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ`[-] | Chưa đối chiếu văn bản gốc. |
| 4.11 | PT Nạo vét hạch làm đồng thời với các PT khác | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY`[-] | Chưa đối chiếu văn bản gốc. |
| 4.12 | PT Vá màng cứng/ Tạo hình màng cứng làm đồng thời với PT Sọ não | DUPLICATE | → 3.70 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.70. |
| 4.13 | PT Cắt túi mật làm đồng thời với PT Cắt gan/ Cắt khối tá tụy | DUPLICATE | → 3.65 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.65 (cắt túi mật + phẫu thuật gan). |
| 4.14 | PT Ghép xương làm đồng thời với PT Kết hợp xương | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS`[-] | Chưa đối chiếu văn bản gốc. |
| 4.15 | Phẫu thuật Thay/Tạo hình van 2 lá làm đồng thời với phẫu thuật Thay/Tạo hình van động mạch chủ | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC`[-] | Chưa đối chiếu văn bản gốc. |
| 4.16 | Phẫu thuật Thay/Tạo hình van 3 lá làm đồng thời với can thiệp khác trên tim (thay, tạo hình… các van tim khác) | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC`[-] | Chưa đối chiếu văn bản gốc. |
| 4.17 | Phẫu thuật Bắc cầu động mạch chủ- động mạch vành làm đồng thời với can thiệp khác trên tim (thay van, cắt khối | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_CABG_WITH_OTHER_CARDIAC`[-] | Chưa đối chiếu văn bản gốc. |
| 4.18 | Phẫu thuật gây tê thanh toán giá gây mê | IMPLEMENTED_UNVERIFIED | `REF_PTTT_GT_PRICE_AVAILABLE`[-], `REF_PTTT_NO_ANESTHESIA_PRICE`[-] | Cần danh mục giá gây tê/gây mê (REF); chưa đối chiếu văn bản gốc. |
| 4.19 | Phẫu thuật Mở bụng thăm dò, lau rửa ổ bụng, đặt dẫn lưu đồng thời với PT Khâu lỗ thủng dạ dày tá tràng | DUPLICATE | → 3.72 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.72. |
| 4.20 | Phẫu thuật mở sào bào thực hiện đồng thời với Phẫu thuật tạo hình tai giữa | DUPLICATE | → 3.64 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.64. |
| 4.21 | Phẫu thuật Mở khí quản thực hiện đồng thời với PT Mở sụn giáp dây thanh | DUPLICATE | → 3.67 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.67. |
| 4.22 | Phẫu thuật Thoát vị bẹn làm đồng thời với Cắt nang thừng tinh | DUPLICATE | → 3.69 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.69. |
| 4.23 | Dẫn lưu cùng đồ Douglas đồng thời với PT ổ bụng | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY`[-] | Chưa đối chiếu văn bản gốc. |
| 4.24 | Thay băng vết mổ có chiều dài trên 15cm đến 30cm trong mổ lấy thai | DUPLICATE | → 3.73 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 3.73. |
| 4.25 | Thanh toán Phẫu thuật Nối tụy ruột, không thanh toán thêm đồng thời Phẫu thuật Cắt thân đuôi tụy kèm cắt lách | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY`[-] | Chưa đối chiếu văn bản gốc. |
| 4.26 | Thanh toán chi phí dịch vụ “Phẫu thuật quặm” không thanh toán thêm dịch vụ “Gây mê trong phẫu thuật mắt” | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_ENTROPION_WITH_ANESTHESIA`[-] | Chưa đối chiếu văn bản gốc. |
| 4.27 | Không thanh toán dịch vụ Điều trị tủy răng khi không chụp Xquang xác định hệ thống ống tủy (do không đúng hướn | DUPLICATE | → 4.1 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 4.1. |
| 4.28 | Thanh toán dịch vụ “Bơm thông lệ đạo” đối với người bệnh không có bệnh chít hẹp điểm lệ, tắc lệ quản ngang hoặ | DUPLICATE | → 4.2 (MISSING_RULE) | Cùng nội dung 4.2. |
| 4.29 | Thanh toán dịch vụ PHCN trong điều trị thoái hóa cột sống cổ/cột sống thắt lưng: Hồng ngoại, đắp paraphin, ... | DUPLICATE | → 3.8 (MISSING_RULE) | Cùng nội dung 3.8. |
| 4.30 | Thanh toán dịch vụ Đo mật độ xương không đúng hướng dẫn tại Quyết định số 361/QĐ-BYT ngày 25/01/2014 (thực hiệ | DUPLICATE | → 5.6 (IMPLEMENTED_UNVERIFIED) | Đo mật độ xương theo QĐ 361/2014: cùng 5.6 (DEXA 2 năm). |
| 4.31 | Bơm rửa phế quản | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY`[-] | Chưa đối chiếu văn bản gốc. |
| 4.32 | Lập trình máy tạo nhịp tim | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG`[-] | Chưa đối chiếu văn bản gốc. |
| 4.33 | Khâu cầm máu, thắt mạch máu để cấp cứu chảy máu trong bỏng sâu | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING`[-] | Regex rule có "cầm máu/thắt mạch ... bỏng"; chưa đối chiếu văn bản gốc. |
| 4.34 | Ghép vật liệu thay thế da điều trị vết thương, vết bỏng | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING`[-] | Regex rule có "ghép vật liệu thay thế da"; chưa đối chiếu văn bản gốc. |
| 4.35 | Rạch hoại tử bỏng giải thoát chèn ép | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING`[-] | Regex rule có "rạch hoại tử bỏng"; chưa đối chiếu văn bản gốc. |
| 4.36 | Làm lại thành âm đạo, tầng sinh môn | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR`[-] | Chưa đối chiếu văn bản gốc. |
| 4.37 | Phẫu thuật cắt lọc, xử lý vết thương tầng sinh môn phức tạp | MISSING_DATA |  | Chỉ định lâm sàng (mức độ dập nát tầng sinh môn) không có trong dữ liệu. |
| 4.38 | Phẫu thuật xử lý vết thương da đầu phức tạp | MISSING_DATA |  | Chỉ định lâm sàng (mức độ tổn thương da đầu) không có trong dữ liệu. |
| 4.39 | Không thực hiện vẽ lược đồ phẫu thuật theo Điều 2 Thông tư 50/2017/TT-BYT ngày 29/12/2017 | OUT_OF_SCOPE |  | Lược đồ phẫu thuật là nội dung hồ sơ bệnh án, không có trong XML/Excel đề nghị thanh toán. |

### PL5 Chẩn đoán hình ảnh (39 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 5.1 | Siêu âm ổ bụng | IMPLEMENTED_UNVERIFIED | `CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D`[-] | Định mức 3 tháng; chưa đối chiếu văn bản gốc. |
| 5.2 | Siêu âm tử cung phần phụ, ổ bụng sau ngày đẻ - Siêu âm tử cung phần phụ: 18.0018.0001 - Siêu âm ổ bụng (gan mậ | IMPLEMENTED_UNVERIFIED | `CDHA_US_AFTER_DELIVERY`[-] | Chưa đối chiếu văn bản gốc (CD.KH.0001 cùng chuyên đề). |
| 5.3 | Đo chức năng hô hấp làm đồng thời với Test giãn phế quản Đo chức năng hô hấp: 02.0024.1791 Test giãn phế quản: | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST`[-] | Chưa đối chiếu văn bản gốc. |
| 5.4 | Điện tim | IMPLEMENTED_UNVERIFIED | `CDHA_INTERVAL_ECG_90D_CHRONIC`[-] | Chỉ ĐTĐ/THA; chưa đối chiếu văn bản gốc. |
| 5.5 | Ghi điện não đồ | IMPLEMENTED_UNVERIFIED | `LAB_NEED_EEG_NO_NEURO_DX`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 5.6 | Đo mật độ xương bằng kỹ thuật DEXA | IMPLEMENTED_UNVERIFIED | `CDHA_INTERVAL_DEXA_2Y`[-] | Chỉ phủ khoảng cách 2 năm, chưa phủ chỉ định theo QĐ 361/2014. |
| 5.7 | Chụp XQ ngực 2 tư thế thống kê thanh toán sai quy định | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_XRAY_CHEST_TWO_VIEWS`[-] | Chưa đối chiếu văn bản gốc. |
| 5.8 | Chụp XQ khớp gối 2 tư thế thống kê thanh toán sai quy định | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_XRAY_KNEE_TWO_VIEWS`[-] | Chưa đối chiếu văn bản gốc. |
| 5.9 | Chụp XQ khớp vai 2 tư thế thống kê thanh toán sai quy định | IMPLEMENTED_UNVERIFIED | `DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS`[-] | Chưa đối chiếu văn bản gốc. |
| 5.10 | Chụp Xquang số hóa 2 phim nhưng thanh toán 2 lần giá chụp Xquang số hóa 1 phim | NO_LEGAL_BASIS |  | Nguồn không ghi căn cứ; chưa có rule chụp XQ số hóa 2 phim. |
| 5.11 | Chụp MRI hoặc dưới hướng dẫn của MRI đối với các trường hợp chống chỉ định | MISSING_DATA |  | Chống chỉ định MRI (cấy ghép kim loại, ...) không có trong ICD/dữ liệu. |
| 5.12 | Chụp cộng hưởng từ động mạch vành | MISSING_DATA |  | Chỉ định lâm sàng (phình mạch vành...) không có trong dữ liệu. |
| 5.13 | Chụp cộng hưởng từ bệnh lý cơ tim có tiêm thuốc tương phản | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.14 | Chụp cộng hưởng từ gan với chất tương phản đặc hiệu mô | MISSING_DATA |  | Điều kiện CHT gan lần trước không có trong dữ liệu. |
| 5.15 | Chụp cộng hưởng từ tim đánh giá khuếch tán sức căng | MISSING_DATA |  | Cần EF<50% (kết quả lâm sàng) không có trong dữ liệu. |
| 5.16 | Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.17 | Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh có tiêm thuốc tương phản | MISSING_DATA |  | Chỉ định lâm sàng (≥2 thương tổn) không có trong dữ liệu. |
| 5.18 | Chụp cộng hưởng từ khác. | OUT_OF_SCOPE |  | Do Giám đốc cơ sở quy định danh mục (cấu hình cơ sở), không phải quy tắc chung. |
| 5.19 | PET/CT | PARTIAL | `CDHA_INTERVAL_PET_CT_1Y`[-] | Chỉ phủ khoảng cách 1 năm; chỉ định PET/CT theo TT chưa mã hóa. |
| 5.20 | Chụp cắt lớp vi tính từ 1-32 dãy | OUT_OF_SCOPE |  | Do Giám đốc cơ sở quy định danh mục (cấu hình cơ sở). |
| 5.21 | Chụp cắt lớp vi tính 64 dãy đến 128 dãy | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.22 | Chụp CT 64-128 dãy | MISSING_DATA |  | Chỉ định lâm sàng (chụp hệ động mạch...) không có trong dữ liệu. |
| 5.23 | Chụp cắt lớp vi tính 64 dãy đến 128 dãy | MISSING_DATA |  | Chỉ định lâm sàng (giai đoạn u) không có trong dữ liệu. |
| 5.24 | Chụp cắt lớp vi tính từ 256 dãy trở lên | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.25 | Chụp cắt lớp vi tính từ 256 dãy trở lên | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.26 | Chụp cắt lớp vi tính động mạch vành | MISSING_DATA |  | Chỉ định lâm sàng (nghi bệnh mạch vành khi có kết quả...) không có trong dữ liệu. |
| 5.27 | Chụp cắt lớp vi tính động mạch vành | DUPLICATE | → 5.26 (MISSING_DATA) | Cùng CT mạch vành với 5.26. |
| 5.28 | Chụp động mạch vành từ 256 dãy sai chỉ định | MISSING_DATA |  | Nhịp tim >70 chu kỳ là dữ kiện lâm sàng, không có trong dữ liệu. |
| 5.29 | Chụp động mạch vành | MISSING_DATA |  | Chỉ định lâm sàng (nhồi máu cơ tim...) cần dữ kiện lâm sàng, ICD không đủ. |
| 5.30 | CT scanner ổ bụng rộng rãi | MISSING_RULE |  | CT ổ bụng chỉ định theo ICD (viêm...): thực hiện được bằng ICD allow; chưa có rule; nguồn không ghi số văn bản. |
| 5.31 | Chụp CT 64-128 dãy nhiều lần trong ngày y lệnh | IMPLEMENTED_UNVERIFIED | `CDHA_CT64_MULTI_PER_DAY`[-] | Chưa đối chiếu văn bản gốc. |
| 5.32 | Chụp CT có thuốc cản quang thống kê thanh toán sai quy định | IMPLEMENTED_UNVERIFIED | `CDHA_CT_CONTRAST_WITHOUT_DRUG`[-] | Rule chỉ chạy khi file có ít nhất một dòng thuốc cản quang; TT 15/2018 chưa đọc gốc (tinh78 KT183). |
| 5.33 | Chụp cắt lớp vi tính sọ não không tiêm thuốc cản quang | MISSING_RULE |  | Chỉ định CT sọ não không cản quang theo ICD chấn thương/đột quỵ: thực hiện được; chưa có rule. |
| 5.34 | Chụp và nút mạch điều trị chảy máu mũi số hóa xóa nền | MISSING_DATA |  | Chỉ định lâm sàng (dị dạng mạch...) không có trong dữ liệu. |
| 5.35 | Chụp và nút mạch tiền phẫu các khối u số hóa xóa nền | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.36 | Chụp và sinh thiết gan qua tĩnh mạch trên gan số hóa xóa nền | MISSING_DATA |  | Chỉ định lâm sàng (rối loạn đông máu PT...) không có trong dữ liệu. |
| 5.37 | Điều trị tiêm trực tiếp qua da số hóa xóa nền | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.38 | Điều trị bơm tắc mạch trực tiếp qua da số hóa xóa nền | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 5.29b | Chụp động mạch vành | DUPLICATE | → 5.29 (MISSING_DATA) | Dòng lặp trong bản trích. |

### PL6 Xét nghiệm (96 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 6.1 | Bộ mỡ máu sai khoảng cách | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_LIPID_PANEL_60D`[-] | Khớp tên bằng regex, khoảng 60 ngày giữa các ca cùng mã người bệnh; QĐ 3879 chưa đọc gốc. |
| 6.2 | Bộ mỡ máu sai chỉ định | IMPLEMENTED_UNVERIFIED | `LAB_NEED_LIPID_PANEL_NO_DISORDER`[-] | ICD nhóm rối loạn lipid + thuốc hạ mỡ; ngoại lệ (vàng da tắc mật...) chưa đối chiếu. |
| 6.3 | Tổng phân tích tế bào máu | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_CBC_180D_CHRONIC`[-] | Chỉ ĐTĐ/THA; chuyên đề nói định mức chung 6 tháng; chưa đối chiếu văn bản gốc. |
| 6.4 | Tổng phân tích tế bào máu ngoại vi bằng hệ thống tự động hoàn toàn (có nhuộm tiêu bản tự động) | MISSING_DATA |  | Điều kiện nghi ngờ bệnh lý tế bào máu có bất thường (kết quả) không có trong dữ liệu. |
| 6.5 | Thanh toán DVKT TPTTBM máu đồng thời ngày y lệnh với XN Huyết đồ | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_CBC_WITH_HEMATOGRAM`[-] | Chưa đối chiếu văn bản gốc. |
| 6.6 | Thanh toán Xn Số lượng và độ tập trung tiểu cầu (bằng phương pháp thủ công) đồng thời với TPTTBM | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_CBC_WITH_MANUAL_PLATELET`[-] | Chưa đối chiếu văn bản gốc. |
| 6.7 | Kết quả xét nghiệm Tổng phân tích tế bào máu, thời gian máu đông, thời gian máu chảy phương pháp duke có sau k | MISSING_DATA |  | Văn bản chuyên đề bị cắt cụt nên không xác định được điều kiện (kết quả có sau ...); cần đọc lại nguồn. |
| 6.8 | Thống kê thanh toán XN Hồng cầu lưới cùng ngày y lệnh với Huyết đồ, Tủy đồ | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_RETICULOCYTE_WITH_HEMATOGRAM_MARROW`[-] | Chưa đối chiếu văn bản gốc. |
| 6.9 | Xét nghiệm Tổng phân tích nước tiểu không hợp lý | MISSING_DATA |  | Điều kiện lâm sàng dựa trên giá trị kết quả (tỷ trọng, ...) không có đầy đủ trong dữ liệu. |
| 6.10 | Định lượng Creatinin | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY`[-] | Chưa đối chiếu văn bản gốc. |
| 6.11 | Xét nghiệm HBV đo tải lượng tần suất cao | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_HBV_VIRAL_LOAD_90D`[-] | Chưa đối chiếu văn bản gốc. |
| 6.12 | HBV đo tải lượng Real-time PCR; HBV đo tải lượng hệ thống tự động | MISSING_DATA |  | Chỉ định điều trị viêm gan B (lâm sàng) không có trong dữ liệu. |
| 6.13 | HBV kháng thuốc giải trình tự gene | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.14 | Xét nghiệm HCV đo tải lượng tần suất cao | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_HCV_VIRAL_LOAD_140D`[-] | Chưa đối chiếu văn bản gốc. |
| 6.15 | HCV đo tải lượng Real-time PCR; HCV đo tải lượng hệ thống tự động | MISSING_DATA |  | Chỉ định điều trị viêm gan C (lâm sàng) không có trong dữ liệu. |
| 6.16 | HCV genotype giải trình tự gene | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.17 | HIV kháng thuốc giải trình tự gene | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.18 | HbsAg test nhanh sai chỉ định | IMPLEMENTED_UNVERIFIED | `LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE`[-] | Rule gộp HBsAg và HCV Ab; triệu chứng lâm sàng không có trong dữ liệu, chỉ dùng ICD. |
| 6.19 | HCV Ab test nhanh sai chỉ định | IMPLEMENTED_UNVERIFIED | `LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE`[-] | Như 6.18. |
| 6.20 | Xét nghiệm ở BN Thận nhân tạo chu kỳ, các xét nghiệm khoảng cách 3tháng/lần | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_DIALYSIS_3M`[-] | Rule chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.21 | Xét nghiệm ở BN Thận nhân tạo chu kỳ, các xét nghiệm khoảng cách 6tháng/lần | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_DIALYSIS_6M`[-] | Rule chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.22 | Xét nghiệm Tổng phân tích máu ở BN Thận nhân tạo chu kỳ | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_DIALYSIS_CBC_30D`[-] | Chưa đối chiếu văn bản gốc. |
| 6.23 | Xét nghiệm Ure máu ở BN Thận nhân tạo chu kỳ | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_DIALYSIS_CBC_30D`[-] | Rule gộp tổng phân tích máu và ure; chưa đối chiếu văn bản gốc. |
| 6.24 | Nuôi cấy vi khuẩn không nhằm mục đích điều trị | IMPLEMENTED_UNVERIFIED | `LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC`[-] | Chưa đối chiếu văn bản gốc. |
| 6.25 | Nuôi cấy vi nấm không nhằm mục đích điều trị | IMPLEMENTED_UNVERIFIED | `LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL`[-] | Chưa đối chiếu văn bản gốc. |
| 6.26 | Vi khuẩn nuôi cấy làm đồng thời với vi khuẩn nhuộm soi | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN`[-] | Chưa đối chiếu văn bản gốc (tinh78 KT01_4). |
| 6.27 | Đông máu cơ bản (Thời gian Prothrombin, Thời gian Thromboplastin, Thời gian Thrombin, Fibrinogen) | IMPLEMENTED_UNVERIFIED | `LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION`[-] | Chỉ xét phẫu thuật/truyền máu; chỉ định rộng hơn (sàng lọc đông cầm máu) chưa xử lý ngoại lệ. |
| 6.28 | Định nhóm máu ABO, Rh sai chỉ định | IMPLEMENTED_UNVERIFIED | `LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION`[-] | Chỉ xét phẫu thuật/truyền máu; ngoại lệ (thai sản...) chưa kiểm. |
| 6.29 | Định lượng Pro- GRP | IMPLEMENTED_UNVERIFIED | `LAB_NEED_PRO_GRP_NO_SCLC`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.30 | Xét nghiệm Troponin không phù hợp | IMPLEMENTED_UNVERIFIED | `LAB_NEED_TROPONIN_NO_CARDIAC`[-] | Chưa đối chiếu văn bản gốc. |
| 6.31 | Đo hoạt độ CK | MISSING_RULE |  | Chỉ định đo hoạt độ CK theo ICD: thực hiện được bằng ICD allow; chưa có rule (chỉ có CK-MB). |
| 6.32 | Đo hoạt độ CK-MB (Isozym MB of Creatine kinase) \[Máu\] | IMPLEMENTED_UNVERIFIED | `LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.33 | Định lượng BNP | IMPLEMENTED_UNVERIFIED | `LAB_NEED_BNP_NO_HEART_FAILURE_RENAL`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.34 | Xét nghiệm Pro-BNP | IMPLEMENTED_UNVERIFIED | `LAB_NEED_PRO_BNP_NO_HEART_FAILURE`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc (tinh78 KT243). |
| 6.35 | Định lượng Acid Uric \[Máu\] | PARTIAL | `LAB_INTERVAL_URIC_ACID_90D`[-] | Chỉ phủ khoảng cách 90 ngày; chỉ định theo ICD (đau quặn thận, ...) và QĐ 320/2014 chưa mã hóa. |
| 6.36 | Xét nghiệm Bilirubin không phù hợp | MISSING_RULE |  | Chỉ định bilirubin theo ICD (tắc mật, ...): thực hiện được; chưa có rule (LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT là cặp khác). |
| 6.37 | Đo hoạt độ AST (GOT), ALT (GPT), GGT | PARTIAL | `LAB_INTERVAL_LIVER_ENZYME_90D_CHRONIC`[-] | Chỉ khoảng cách 90 ngày cho ĐTĐ/THA; chỉ định ICD cho AST/ALT/GGT chưa có. |
| 6.38 | XN Khí máu làm đồng thời với Điện giải đồ, định lượng Lactat, Calci ion hóa | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE`[-] | Chưa đối chiếu văn bản gốc. |
| 6.39 | Calci ion hóa | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM`[-] | Chưa đối chiếu văn bản gốc. |
| 6.40 | Xét nghiệm LDL nội suy | IMPLEMENTED_UNVERIFIED | `LAB_LDL_WITH_LIPID_PANEL`[-] | Chưa đối chiếu văn bản gốc. |
| 6.41 | Xét nghiệm Định lượng Globulin máu | IMPLEMENTED_UNVERIFIED | `LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN`[-] | Chưa đối chiếu văn bản gốc. |
| 6.42 | Thừa xét nghiệm ở BN ngoại trú | MISSING_RULE |  | Engine LIMIT_EXCEEDED/DUPLICATE_ITEM có sẵn nhưng chưa có định mức xét nghiệm ngoại trú theo mã; thực hiện được; nguồn không ghi số văn bản. |
| 6.43 | Xét nghiệm Giải phẫu bệnh thống kê thừa | MISSING_RULE |  | Số lượng giải phẫu bệnh theo mẫu/cơ quan: thực hiện được (quantity); chưa có rule; nguồn không ghi số văn bản. |
| 6.44 | Xét nghiệm Định nhóm máu ABO cho người bệnh tại khoa XN | MISSING_DATA |  | Nội dung nguồn không đủ xác định điều kiện (dịch vụ định nhóm máu ABO trong truyền máu); cần đọc lại nguồn. |
| 6.45 | Xét nghiệm Phản ứng hòa hợp ở 22 độ trong môi trường nước muối | PARTIAL | `LAB_CROSSMATCH_OVER_UNITS`[-] | Rule so số phản ứng hòa hợp với số túi máu; điều kiện khoản 5 (phương pháp 22°C nước muối) chưa xác nhận. |
| 6.46 | Xét nghiệm AFB thanh toán nhiều hơn 2 lần/ngày | IMPLEMENTED_UNVERIFIED | `LAB_AFB_OVER_2_PER_DAY`[-] | Chưa đối chiếu văn bản gốc. |
| 6.47 | Xét nghiệm sinh thiết tức thì bằng cắt lạnh | IMPLEMENTED_UNVERIFIED | `LAB_NEED_FROZEN_SECTION_NO_SURGERY`[-] | QĐ 3338/2013 chưa đọc gốc. |
| 6.48 | Xét nghiệm Kháng thể kháng dsDNA và Kháng thể kháng nhân thống kê thanh toán sai | MISSING_RULE |  | Kháng thể kháng dsDNA và kháng nhân: cặp tính trùng, thực hiện được theo tên; chưa có rule; nguồn không ghi số văn bản. |
| 6.49 | Xét nghiệm Dengue virus NS1Ag test nhanh và IgM/IgG thực hiện đồng thời | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG`[-], `DENGUE_NS1_AND_ANTIBODY`[-] | Hai rule trùng nội dung; chưa đối chiếu văn bản gốc. |
| 6.50 | Định lượng HbA1C Xét nghiệm không đúng điều kiện TT 35/2016/TT-BYT | PARTIAL | `LAB_INTERVAL_HBA1C_90D`[-] | Chỉ khoảng cách 90 ngày; điều kiện TT 35/2016 (phác đồ/đánh giá điều trị) chưa mã hóa (tinh78 KT02_P2). |
| 6.51 | Định lượng HbA1C sai chỉ định | PARTIAL | `LAB_INTERVAL_HBA1C_90D`[-] | Rule không kiểm chỉ định theo ICD ĐTĐ (tinh78 KT02_P1). |
| 6.52 | Định lượng HbA1c \[Máu\] để xác định phác đồ điều trị hoặc để đánh giá kết quả điều trị bệnh đái tháo đường | DUPLICATE | → 6.50 (PARTIAL) | Cùng nội dung HbA1c (TT 35/2016) với 6.50. |
| 6.53 | Định lượng Pro-calcitonin | MISSING_DATA |  | Chỉ định lâm sàng (nhiễm trùng...) không có trong dữ liệu. |
| 6.54 | Xét nghiệm “Định lượng Pro-calcitonin \[Máu\]” chỉ định không đúng khoảng cách hoặc xét nghiệm “Định lượng CRP | PARTIAL | `LAB_PROCALCITONIN_OVER_ONCE_PER_DAY`[-], `LAB_CRP_WITH_PROCALCITONIN`[-] | Chỉ phủ trùng ngày/CRP cùng PCT; khoảng cách giữa các lần chưa có. |
| 6.55 | Định lượng CRP/CRP hs \[Máu\] | IMPLEMENTED_UNVERIFIED | `LAB_CRP_WITH_PROCALCITONIN`[-] | TT 39/2024 chưa đọc gốc. |
| 6.56 | Xét nghiệm đột biến gen Her | NO_LEGAL_BASIS |  | Nguồn không ghi nội dung/căn cứ (dòng không đầy đủ). |
| 6.2b | Giảm trừ các trường hợp sai điều kiện thanh toán | OUT_OF_SCOPE |  | Dòng "Giảm trừ các trường hợp sai điều kiện thanh toán" là ghi chú chung, không phải chuyên đề. |
| 6.57 | Xét nghiệm đột biến gen BRAF | MISSING_RULE |  | Chỉ định gen BRAF theo ICD ung thư: thực hiện được; chưa có rule; nguồn không ghi số văn bản. |
| 6.58 | Xét nghiệm đột biến gen EGFR | MISSING_RULE |  | Chỉ định gen EGFR theo ICD ung thư phổi: thực hiện được; chưa có rule. |
| 6.59 | Xét nghiệm đột biến gen KRAS | MISSING_RULE |  | Chỉ định gen KRAS theo ICD ung thư đại trực tràng: thực hiện được; chưa có rule. |
| 6.60 | Định lượng SCC (Squamous cell carcinoma antigen)\[Máu\] | IMPLEMENTED_UNVERIFIED | `LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.61 | Các xét nghiệm giải phẫu bệnh | DUPLICATE | → 6.43 (MISSING_RULE) | Cùng nội dung 6.43. |
| 6.62 | Định lượng PIVKA (Proteins Induced by Vitamin K Antagonism or Absence) sai quy định TT35/2016/TT-BYT | IMPLEMENTED_UNVERIFIED | `LAB_NEED_PIVKA_NO_LIVER_TUMOR`[-] | TT 35/2016 chưa đọc gốc. |
| 6.63 | Các xét nghiệm chỉ điểm khối u bằng kỹ thuật miễn dịch phóng xạ hoặc hóa sinh. | MISSING_DATA |  | Chỉ định lâm sàng (ung thư di căn chưa rõ nguyên phát...) không có trong dữ liệu. |
| 6.64 | Xét nghiệm tế bào học bằng phương pháp Liqui Prep | MISSING_DATA |  | Chỉ định lâm sàng (sau khoét chóp...) không có trong dữ liệu. |
| 6.65 | Xét nghiệm và chẩn đoán hóa mô miễn dịch tủy xương cho một dấu ấn (Marker) trên máy nhuộm tự động | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.66 | Nhuộm PAS Periodic Acid Schiff | MISSING_DATA |  | Điều kiện loại bệnh phẩm nạo hút không có trong dữ liệu. |
| 6.67 | Xét nghiệm Định lượng AFP tần suất cao | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_AFP_90D_NO_LIVER_CA`[-] | QĐ 2065/QĐ-BYT chưa đọc gốc. |
| 6.68 | Thanh toán chí phí Cartrige trong cơ cấu giá Xét nghiệm Mycobacterium tuberculosis định danh và kháng RMP Xper | MISSING_RULE |  | Cartridge nằm trong giá xét nghiệm MTB: cặp VTYT + dịch vụ, thực hiện được theo tên; chưa có rule; nguồn không ghi số văn bản. |
| 6.69 | Nhuộm Giemsa trên mảnh cắt mô phát hiện HP | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY`[-] | Chưa đối chiếu văn bản gốc. |
| 6.70 | Helicobacter pylori Ag test nhanh không thực hiện trên bệnh phẩm phân | MISSING_DATA |  | Điều kiện loại bệnh phẩm (không phải phân) không có trong dữ liệu. |
| 6.71 | Helicobacter pylori Ag test nhanh | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY`[-] | Chưa đối chiếu văn bản gốc. |
| 6.72 | Helicobacter pylori nuôi cấy, định danh và kháng thuốc | MISSING_DATA |  | Cần lịch sử dùng kháng sinh >15 ngày; chưa mã hóa. |
| 6.73 | Nghiệm pháp Coombs trực tiếp | IMPLEMENTED_UNVERIFIED | `LAB_NEED_COOMBS_NO_HEMOLYSIS`[-] | Chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 6.74 | Xét nghiệm Covid sai quy định | PARTIAL | `ADMIN_SARS_COV2_UNNAMED`[-] | Chỉ bắt mã dịch vụ "Virus" chung; điều kiện đối tượng thanh toán BHXH chưa mã hóa. |
| 6.75 | Chỉ định xét nghiệm Định lượng Acid Uric \[Máu\] không hợp lý theo quy trình 320/QĐ- BYT ngày 31/01/2014 về hư | DUPLICATE | → 6.35 (PARTIAL) | Cùng nội dung 6.35 (acid uric theo QĐ 320). |
| 6.76 | XN Helicobacter pylori ab test (máu) không thanh toán do chưa thống nhất phiên tương đương | MISSING_RULE |  | H. pylori Ab (máu) không thanh toán: thực hiện được theo tên dịch vụ; chưa có rule; nguồn không ghi số văn bản. |
| 6.77 | Xét nghiệm Chlamydia test nhanh đồng thời với nhuộm soi viêm âm đạo. | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR`[-] | Nguồn không ghi căn cứ. |
| 6.78 | Điện di miễn dịch huyết thanh | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.79 | Định lượng CD25 (IL-2R) hòa tan trong huyết thanh bằng kỹ thuật ELISA | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.80 | Định danh kháng thể bất thường | MISSING_DATA |  | Kết quả kháng thể bất thường dương tính không có trong dữ liệu. |
| 6.81 | Định lượng gen bệnh máu ác tính bằng kỹ thuật Real - Time PCR | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.82 | Định lượng yếu tố XIII (Tên khác: Định lượng yếu tố ổn định sợi huyết) | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.83 | Định type HLA cho 1 locus (Locus A, hoặc Locus B, hoặc Locus C, hoặc Locus DR, hoặc Locus DQ) bằng kỹ thuật PC | MISSING_DATA |  | Chỉ định lâm sàng (ghép) không có trong dữ liệu. |
| 6.84 | Định type HLA độ phân giải cao cho 1 locus (Locus A, hoặc Locus B, hoặc Locus C, hoặc Locus DR, hoặc Locus DQ, | MISSING_DATA |  | Chỉ định lâm sàng (ghép) không có trong dữ liệu. |
| 6.85 | Định lượng PIVKA | DUPLICATE | → 6.62 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung PIVKA với 6.62. |
| 6.86 | Xét nghiệm giải trình tự gen | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.87 | Nuôi cấy cụm tế bào gốc (colony forming culture) | MISSING_DATA |  | Chỉ định lâm sàng (ghép tế bào gốc) không có trong dữ liệu. |
| 6.88 | Phát hiện gen bệnh Thalassemia bằng kỹ thuật PCR-RFLP | MISSING_DATA |  | Chỉ định chẩn đoán thalassemia (ICD D56) cần xác nhận lâm sàng; chưa có rule. |
| 6.89 | Xét nghiệm phát hiện đột biến gen thalassemia bằng kỹ thuật PCR | MISSING_DATA |  | Như 6.88. |
| 6.90 | Phát hiện kháng thể kháng tiểu cầu bằng kỹ thuật Flow-cytometry | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.91 | Xét nghiệm xác định kháng thể kháng tiểu cầu trực tiếp | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.92 | Thu thập và chiết tách tế bào gốc, máu và các chế phẩm máu để lưu trữ | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.93 | Clostridium nuôi cấy, định danh/Clostridium difficile miễn dịch tự động | MISSING_DATA |  | Chỉ định lâm sàng (tiêu chảy nghi C. difficile) không có trong dữ liệu. |
| 6.94 | CMV Real-time PCR | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |
| 6.95 | Vi nấm giải trình tự gene | MISSING_DATA |  | Chỉ định lâm sàng không có trong dữ liệu. |

### PL7 Thuốc (76 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 7.1 | Thuốc Amoxicilin + sulbactam dạng tiêm | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ`[-] | Rule chưa có căn cứ trong bhyt-rule-legal.ts. |
| 7.2 | Thuốc Goldcefo sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION`[-] | HDSD chưa đối chiếu. |
| 7.3 | Thuốc Glutathion sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE`[P] | Căn cứ PARTIAL (TT 20/2022 bản OCR); tỷ lệ 50% chưa mô hình. |
| 7.4 | Thuốc Coryol | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_CORYOL_CONTRAINDICATED`[-] | HDSD chưa đối chiếu. |
| 7.5 | Thuốc Vitamin 3B | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY`[-] | HDSD chưa đối chiếu (tinh78 TH81 gồm Neutrivit, Savi 3b). |
| 7.6 | Thuốc Alpha chymotripsin sai chỉ định | IMPLEMENTED_UNVERIFIED | `LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE`[-] | Chưa đối chiếu TT 20/2022 PL I. |
| 7.7 | Thuốc Palonosetron | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_PALONOSETRON_7D`[-] | Chưa đối chiếu HDSD. |
| 7.8 | Thuốc Đạm thận dạng uống | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL`[-] | Chưa đối chiếu văn bản gốc. |
| 7.9 | Thuốc Ampicilin+Sulbactam sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION`[-] | HDSD chưa đối chiếu. |
| 7.10 | Thuốc Citicholin tiêm, Cerebrolysin concentrate (nhóm hoạt chất Peptid) tiêm, Choline alfroscerat tiêm , Panax | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE`[-] | CV 18583/QLD-ĐK chưa đọc gốc. |
| 7.11 | Thuốc Ginkgo biloba | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE`[-] | Chưa đối chiếu văn bản gốc. |
| 7.12 | Thuốc L-Ornithin - L-Aspartat | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY`[-] | Chưa đối chiếu văn bản gốc. |
| 7.13 | Thuốc Diacerein | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE`[-], `DRUG_AGE_MAX_DIACEREIN`[-] | CV 5543/QLD-ĐK chưa đọc gốc. |
| 7.14 | Thuốc Oxytocin trong cơ cấu đẻ | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_OXYTOCIN_IN_DELIVERY`[-] | TT 30/2018 khoản 4 Điều 3 chưa đọc gốc. |
| 7.15 | Thuốc Glucosamin | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA`[-] | Chưa đối chiếu văn bản gốc. |
| 7.16 | Thuốc kháng sinh ngoại trú cấp nhiều đợt | IMPLEMENTED_UNVERIFIED | `DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE`[-] | Rule là cảnh báo chuyên môn; nguồn không ghi căn cứ. |
| 7.17 | Thuốc Nimodipin dạng tiêm, uống | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_NIMODIPINE_NOT_SAH`[-] | Chưa đối chiếu văn bản gốc. |
| 7.18 | Thuốc Piracetam dạng tiêm | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS`[-] | Chưa đối chiếu văn bản gốc. |
| 7.19 | Thuốc Galantamin dạng tiêm sai chỉ định (tên thương mại: Nivalin,…) | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE`[-] | Chưa đối chiếu văn bản gốc. |
| 7.20 | Thuốc Galantamin dạng uống sai chỉ định (tên thương mại: Nivalin,…) | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER`[-] | Chưa đối chiếu văn bản gốc. |
| 7.21 | Thuốc Vinpocetin | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA`[-] | Chưa đối chiếu văn bản gốc. |
| 7.22 | Thuốc Albumin | IMPLEMENTED_UNVERIFIED | `REF_LAB_ALBUMIN_ABOVE_THRESHOLD`[-] | Cần kết quả albumin máu trong file; chưa đối chiếu văn bản gốc. |
| 7.23 | Thuốc Meglumin natri succinat (tên thương mại: Reamberin) | IMPLEMENTED_UNVERIFIED | `DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS`[-] | HDSD chưa đối chiếu. |
| 7.24 | Thuốc Pantoprazol tiêm sai chỉ định | PARTIAL | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-] | Rule dùng một danh sách ICD ALLOW chung cho nhóm ức chế acid; chỉ định riêng pantoprazol tiêm (TT 20) chưa tách. |
| 7.25 | Thuốc Pantoprazol uống sai chỉ định | PARTIAL | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-] | Như 7.24 (pantoprazol uống). |
| 7.26 | Thuốc Rabeprazol | PARTIAL | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-] | Như 7.24 (rabeprazol). |
| 7.27 | Thuốc Esomeprazol sai chỉ định (tên thương mại: Nexium,…) | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION`[-], `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-] | Điều kiện hồi sức/loét-trào ngược/trẻ ≤12 tuổi; rule chưa có dòng kiểm toán; chưa đối chiếu văn bản gốc. |
| 7.28 | Thuốc Lansoprazol | PARTIAL | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-] | Như 7.24 (lansoprazol). |
| 7.29 | Thuốc Omeprazol | PARTIAL | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-] | Như 7.24 (omeprazol); tinh78 TH72 gộp cả nhóm PPI. |
| 7.30 | Thuốc Famotidin uống | MISSING_DATA |  | Điều kiện theo HDSD (chống chỉ định/liều) chưa mã hóa; không có rule famotidin. |
| 7.31 | Thuốc Famotidin tiêm | MISSING_DATA |  | Như 7.30 (famotidin tiêm). |
| 7.32 | Thuốc Acid Thioctic (Meglumin thioctat) | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY`[-] | Chưa đối chiếu văn bản gốc. |
| 7.33 | Thuốc Đạm 3 ngăn | MISSING_DATA |  | Điều kiện lâm sàng (suy dinh dưỡng, ...) không có trong dữ liệu; không có rule cho đạm 3 ngăn (tinh78 KT63). |
| 7.34 | Thuốc sai tỷ lệ thanh toán | MISSING_DATA |  | Cần danh mục tỷ lệ thanh toán theo thuốc (TT 20/2022); chưa nạp. |
| 7.35 | Thuốc Alfuzosin sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_ALFUZOSIN_NOT_BPH`[-] | HDSD chưa đối chiếu (tinh78 TH04 Xatral). |
| 7.36 | Thuốc Immune Globulin | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE`[P] | Căn cứ PARTIAL (TT 20/2022); tỷ lệ 30% chưa mô hình. |
| 7.37 | Moxifloxacin | MISSING_DATA |  | Điều kiện theo HDSD chưa mã hóa; không có rule moxifloxacin. |
| 7.38 | Oxy thanh toán đồng thời với Thở máy | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_OXYGEN_WITH_VENTILATOR`[-] | QĐ 1904/2014 chưa đọc gốc. |
| 7.39 | Thuốc sử dụng sai hạng bệnh viện | PARTIAL | `REF_DRUG_WRONG_GRADE`[-] | Cần danh mục thuốc theo hạng (TT 20/2022 PL I) chưa nạp: rule trả thiếu tham chiếu. |
| 7.40 | Thuốc Tacrolimus sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE`[P] | Căn cứ PARTIAL (TT 20/2022); QĐ 3312 chưa đọc. |
| 7.41 | Thuốc tê, mê trong cơ cấu phẫu thuật, thủ thuật | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE`[-] | TT 30/2018 khoản 4 Điều 3 chưa đọc gốc. |
| 7.42 | Thuốc chống đông trong quy trình kỹ thuật Thận nhân tạo | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS`[-] | TT 30/2018 khoản 4 Điều 3 chưa đọc gốc (tinh78 KT102). |
| 7.43 | Thuốc Levofloxacin | PARTIAL | `DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED`[-] | Chỉ phủ chống chỉ định động kinh; chống chỉ định khác theo HDSD chưa có. |
| 7.44 | Thuốc Ursodeoxycholic acid | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED`[-] | Chưa đối chiếu văn bản gốc. |
| 7.45 | Thuốc Metformin | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED`[-], `REF_LAB_METFORMIN_LOW_EGFR`[-] | Chưa đối chiếu HDSD. |
| 7.46 | Thuốc Cao toàn phần không xà phòng hóa quả bơ, dầu đậu nành | MISSING_DATA |  | Điều kiện thanh toán theo TT 05/2015 chưa đọc gốc; chưa có rule (tinh78 TH51). |
| 7.47 | Thuốc Ngưu nhĩ phong, La liễu | MISSING_DATA |  | Như 7.46. |
| 7.48 | Thuốc Aminoleban sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY`[-] | HDSD chưa đối chiếu. |
| 7.49 | Thuốc Magnesi hydroxyd+ nhôm hydroxyd+ simethicon uống | MISSING_DATA |  | Điều kiện theo HDSD chưa mã hóa; chưa có rule (tinh78 TH60). |
| 7.50 | Thuốc Silymarin sai chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_SILYMARIN_NOT_LIVER`[-] | HDSD chưa đối chiếu. |
| 7.51 | Thuốc Tadimax | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH`[-] | HDSD chưa đối chiếu. |
| 7.52 | Thuốc Gelactive Fort sử dụng ở BN có chống chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED`[-] | HDSD chưa đối chiếu. |
| 7.53 | Thuốc Lysin+ Vitamin+ Khoáng chất | MISSING_DATA |  | Điều kiện TT 20/2022 về lysin+vitamin+khoáng chất chưa mã hóa; chưa có rule (tinh78 TH84). |
| 7.54 | Thuốc Ivabradin | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_IVABRADINE_CONTRAINDICATED`[-] | HDSD chưa đối chiếu. |
| 7.55 | Thuốc Gliclazid+ Metformin | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED`[-] | HDSD chưa đối chiếu. |
| 7.56 | Thuốc Phalintop | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED`[-] | HDSD chưa đối chiếu. |
| 7.57 | Thuốc Meclofenoxat | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE`[-] | HDSD chưa đối chiếu. |
| 7.58 | Thuốc Colistin thanh toán trong trường hợp chống chỉ định | PARTIAL | `DRUG_AGE_COLISTIN_UNDER_2_MONTHS`[-] | Chỉ phủ trẻ dưới 02 tháng; chống chỉ định khác theo HDSD chưa mã hóa. |
| 7.59 | Thuốc Tioga (VD-29-197-18) | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_TIOGA_CONTRAINDICATED`[-] | HDSD chưa đối chiếu (tinh78 TH90). |
| 7.60 | Thuốc Diclophenac | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED`[-] | CV 5749/QLD-ĐK chưa đọc gốc. |
| 7.61 | Thuốc do y sĩ kê đơn tại cơ sở KCB tuyến 1, 2, 3 | MISSING_DATA |  | Cần chức danh người kê đơn (y sĩ) trong danh mục nhân viên; chưa có trường chức danh. |
| 7.62 | Thuốc Lucentis sử dụng tần suất cao | IMPLEMENTED_UNVERIFIED | `LAB_INTERVAL_RANIBIZUMAB_28D`[-] | HDSD chưa đối chiếu. |
| 7.63 | Thuốc Zoledronic sử dụng tần suất cao | MISSING_DATA |  | Tần suất theo HDSD từng chế phẩm zoledronic chưa mã hóa; rule zoledronic hiện có chỉ kiểm chỉ định/hạng. |
| 7.64 | Thuốc Mycophenolate | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_MYCOPHENOLATE_NOT_TRANSPLANT`[P] | Căn cứ PARTIAL (TT 20/2022). |
| 7.65 | Thuốc Ebitac không đúng HDSD | MISSING_DATA |  | Điều kiện theo HDSD chưa mã hóa; chưa có rule Ebitac. |
| 7.66 | Thuốc Calci+ Vitamin D3 sử dụng trong các trường hợp chống chỉ định | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED`[-] | HDSD chưa đối chiếu (tinh78 TH98). |
| 7.67 | Thuốc cản quang trong cơ cấu giá Chụp MRI có thuốc | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_MRI_CONTRAST_IN_PRICE`[-] | TT 20/2022 khoản 3 Điều 3 chưa đọc gốc. |
| 7.68 | Thuốc Rituximab thanh toán sai quy định TT20 | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_RITUXIMAB_NOT_NHL`[P] | Căn cứ PARTIAL (TT 20/2022); điều kiện CD20 chưa có. |
| 7.69 | Thuốc ngoài Danh mục BHYT | PARTIAL | `REF_DRUG_NOT_IN_CATALOG`[-] | Rule so với danh mục thuốc CỦA CƠ SỞ, không phải danh mục BHYT quốc gia TT 20/2022 (chưa nạp). |
| 7.70 | Thanh toán thuốc cản quang ở BN không thực hiện DVKT được thanh toán thuốc cản quang ngoài giá DVKT | MISSING_RULE |  | Thuốc cản quang thanh toán riêng chỉ khi DVKT cho phép (TT 22/2023): thực hiện được theo tên/mã; chưa có rule (CDHA_CT_CONTRAST_WITHOUT_DRUG là chiều ngược lại). |
| 7.71 | Thuốc Trimetazidin | MISSING_DATA |  | Điều kiện thanh toán (TT 20/2022) chưa đọc/mã hóa; chưa có rule trimetazidin. |
| 7.72 | Thuốc có hoạt chất Tenofovir alafenamide, không thuộc danh mục thanh toán BHYT tại Thông tư số 20/2022/TT-BYT | MISSING_RULE |  | Tenofovir alafenamide ngoài danh mục thanh toán TT 20/2022: thực hiện được theo tên thuốc; chưa có rule (tinh78 TH107). |
| 7.73 | Thuốc Zoledronic thanh toán sai đk TT 20/2022/TT-BYT | IMPLEMENTED_UNVERIFIED | `DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE`[P], `REF_GRADE_ZOLEDRONIC`[-] | Căn cứ PARTIAL (TT 20/2022 bản OCR); hạng cần cấu hình. |
| 7.74 | Thuốc Covid thanh toán sai quy định | MISSING_DATA |  | Chưa có rule thuốc Covid; ADMIN_SARS_COV2_UNNAMED chỉ về xét nghiệm. |
| 7.75 | Thuốc có hoạt chất Tenofovir alafenamide, không thuộc danh mục thanh toán BHYT tại Thông tư số 20/2022/TT-BYT | DUPLICATE | → 7.72 (MISSING_RULE) | Dòng lặp 7.72. |
| 7.76 | Thuốc Vitamin K1 trong đẻ thường, mổ lấy thai. | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_VITAMIN_K1_IN_DELIVERY`[-] | Nguồn không ghi căn cứ. |

### PL8 Vật tư y tế (8 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 8.1 | Vật tư y tế của bệnh nhân nội trú không sử dụng thuốc tiêm | MISSING_RULE |  | VTYT tiêm truyền nội trú khi không có thuốc tiêm (TT 39/2018, TT 22/2023): thực hiện được theo tên; chưa có rule (rule hiện có là cặp VTYT + dịch vụ tiêm, 8.2). |
| 8.2 | Vật tư y tế tiêm truyền thanh toán cùng ngày y lệnh với DV Tiêm, truyền của BN nội trú | IMPLEMENTED_UNVERIFIED | `LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE`[-] | TT 39/2018 chưa đọc gốc. |
| 8.3 | Kim luồn | IMPLEMENTED_UNVERIFIED | `VTYT_IV_CATHETER_OVER_DAYS`[-] | Rule chưa có dòng kiểm toán; nguồn không ghi căn cứ. |
| 8.4 | Bộ VTYT thanh toán vượt định mức | PARTIAL | `REF_VTYT_OVER_LIMIT`[-] | Cần thuộc tính max_per_case từ danh mục VTYT cơ sở; chưa có định mức bộ VTYT theo TT 04/2017. |
| 8.5 | Vật tư y tế của BN ngoại trú | MISSING_DATA |  | Nội dung nguồn không đủ xác định điều kiện; cần đọc lại nguồn. |
| 8.6 | Thủy tinh thể nhân tạo thanh toán vượt định mức | IMPLEMENTED_UNVERIFIED | `VTYT_IOL_OVER_EYES`[-], `VTYT_IOL_OVER_PRICE_CAP`[P] | Căn cứ PARTIAL (TT 24/2025). |
| 8.7 | Thanh toán VTYT ngoài cơ cấu giá PTTT khi không thực hiện PTTT có ghi chú "Chưa bao gồm...'') | IMPLEMENTED_UNVERIFIED | `REF_VTYT_NO_PROCEDURE`[-] | Cần thuộc tính requires_procedure của danh mục VTYT; chưa đối chiếu văn bản gốc. |
| 8.8 | Thanh toán VTYT có ghi chú "Không thanh toán riêng" trong TT04 | IMPLEMENTED_UNVERIFIED | `REF_VTYT_PAY_SEPARATELY`[P] | Căn cứ PARTIAL (TT 24/2025 bãi bỏ ghi chú "Không thanh toán riêng" từ 01/9/2025). |

### PL9 Dữ liệu/thủ tục (48 chuyên đề, pl9-matrix) (49 dòng)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| 9.1 | Chi phí phát sinh của các dịch vụ khám, chữa bệnh bảo hiểm y tế tại các cơ sở KCB công lập chưa có giá theo qu | MISSING_DATA |  | Cần danh mục giá DV công lập đã được duyệt của cơ sở (REF); pl9-matrix: NOT_DONE. |
| 9.2 | Thời gian trả kết quả có trước y lệnh chưa đúng quy định tại Tiết 2.6, Khoản 2, Điều 21 Quyết định số 3618/QĐ- | IMPLEMENTED_UNVERIFIED | `DQ_RESULT_BEFORE_ORDER`[-] | So NGAY_KQ với NGAY_YL (phút nếu có giờ); QĐ 3618 Điều 21 k2 tiết 2.6 chưa đọc gốc, ngoại lệ chưa kiểm. |
| 9.3 | Thời gian trả kết quả KCB có sau thời gian Bệnh nhân ra viện chưa đúng quy định tại Tiết 2.6, Khoản 2, Điều 21 | IMPLEMENTED_UNVERIFIED | `DQ_RESULT_AFTER_DISCHARGE`[-] | Chưa đọc gốc QĐ 3618; ngoại lệ chưa kiểm. |
| 9.4 | Cận lâm sàng không có ngày kết quả | IMPLEMENTED_UNVERIFIED | `DQ_CLS_NO_RESULT_DATE`[-] | Chỉ chạy khi file có ít nhất 1 NGAY_KQ; chưa đọc gốc QĐ 3618. |
| 9.5 | Thời gian chỉ định, thời gian sử dụng thuốc, vật tư y tế và các chi phí khác trước thời gian khám bệnh | PARTIAL | `DQ_ORDER_OUTSIDE_STAY`[-] | Chỉ so ngày y lệnh với khoảng vào-ra; chuyên đề còn gồm thời gian sử dụng thuốc/VTYT/chi phí khác trước thời gian khám (NGAY_TH_YL/exec_at chưa dùng). |
| 9.6 | Trùng dữ liệu XML | PARTIAL | `DUPLICATE_ITEM`[-] | Chỉ bắt trùng trong cùng file/MA_LK; trùng giữa các lần gửi cần dữ liệu BHXH. |
| 9.7 | Đề nghị Chi phí thanh toán 2 lần của 1 đợt điều trị ( trùng) | PARTIAL | `DUPLICATE_ITEM`[-], `NOT_CONCURRENT`[-] | Không có logic "thanh toán 2 lần của một đợt điều trị" ở mức hồ sơ/đợt; chỉ bắt dòng trùng. |
| 9.8 | Giải quyết cấp cứu ở bệnh nhân trái tuyến | PARTIAL | `XML_DOITUONG_KCB_REDUCED_BENEFIT`[-] | Cần xác nhận cấp cứu (chưa có dữ liệu xác định cấp cứu trái tuyến). |
| 9.9 | Mã bác sĩ không có trong Danh mục nhân viên y tế gửi trên hệ thống Giám định BHYT | IMPLEMENTED_UNVERIFIED | `REF_STAFF_UNKNOWN`[-] | Cần danh mục nhân viên y tế của cơ sở; căn cứ chưa đọc gốc. |
| 9.10 | Dịch vụ kỹ thuật sai mã nhóm | MISSING_DATA |  | PL3 QĐ 5937 chưa đọc được; MA_NHOM chưa xác minh (verified:false). |
| 9.11 | Chi phí BN COVID-19 thanh toán sai quy định | PARTIAL | `ADMIN_SARS_COV2_UNNAMED`[-] | Chỉ bắt mã xét nghiệm "Virus" chung; phần chi phí do ngân sách nhà nước chưa có. |
| 9.12 | Thẻ mã hóa sai giới tính | COVERED | `DQ_INVALID_GENDER`[V] | QĐ 3556 Bảng 1 GIOI_TINH 1/2/3 đã đọc gốc (ORIGINAL_READ); điều kiện khớp. |
| 9.13 | Thanh toán sai mức hưởng đối với trường hợp KCB BHYT tại PKĐK và TYT | MISSING_DATA |  | Cần MA_DKBD + tuyến đơn vị (chưa đọc MA_DKBD); MA_LIDO_VVIEN là tên cũ. |
| 9.14 | Thanh toán sai quy định đối với BN trái tuyến, thông tuyến tuyến tỉnh, trung ương | IMPLEMENTED_UNVERIFIED | `XML_DOITUONG_KCB_REDUCED_BENEFIT`[-] | Chỉ kiểm mã 1.13/1.14/1.18; điều kiện từng đối tượng chưa đối chiếu gốc. |
| 9.15 | Thanh toán sai quy định đối với các trường hợp người đến khám sức khỏe tại cơ sở KCB | IMPLEMENTED_UNVERIFIED | `ICD_Z_PAID_BY_BHYT`[-] | Chưa đối chiếu văn bản gốc; ngoại lệ khám cho đối tượng có thanh toán chưa kiểm. |
| 9.16 | Điều trị ngoại trú chỉ phát sinh tiền khám bệnh | IMPLEMENTED_UNVERIFIED | `ADMIN_OUTPATIENT_EXAM_ONLY`[-] | Chưa đối chiếu văn bản gốc. |
| 9.17 | Điều trị ngoại trú có số ngày điều trị bằng | PARTIAL | `DQ_ZERO_TREAT_DAYS`[V], `DQ_TREAT_DAYS_MISMATCH`[V] | Căn cứ QĐ 3556/QĐ 1804 đã đọc gốc nhưng DQ_ZERO_TREAT_DAYS chỉ báo khi thời gian vào-ra ≥240 phút hoặc khác ngày; ca ngoại trú ngắn có SO_NGAY_DTRI=0 không bị bắt. Dòng 9.0 trong bản trích là phần tiếp của chuyên đề này. |
| 9.0 | Điều trị ngoại trú, SO\_NGAY\_DTRI = số ngày thực tế điều trị ngoại trú. Ghi ngày kết thúc đợt điều trị ngoại | DUPLICATE | → 9.17 (PARTIAL) | Dòng tiếp theo của 9.17 trong bản trích (diễn giải SO_NGAY_DTRI). |
| 9.18 | Điều trị nội trú có thời gian nằm viện \>=4h nhưng thống kê số ngày điều trị =0 | COVERED | `DQ_ZERO_TREAT_DAYS`[V] | Căn cứ QĐ 3556 Bảng 1, QĐ 1804 PL 01 đã đọc gốc; điều kiện nội trú ≥4h khớp (rule thêm điều kiện khác ngày). |
| 9.19 | Nhân viên y tế thực hiện KCB sai phạm vi hành nghề | IMPLEMENTED_UNVERIFIED | `REF_STAFF_OUT_OF_SCOPE`[-] | Cần danh mục phạm vi hành nghề (RPC); chưa đọc gốc TT 32/2023. |
| 9.20 | Nhân viên y tế KCB nhiều nơi trong cùng thời điểm | IMPLEMENTED_UNVERIFIED | `REF_STAFF_OTHER_SITE`[-] | Cần dữ liệu đăng ký làm việc nơi khác; NĐ 109/2016 chưa đọc gốc. |
| 9.21 | Nhân viên y tế khám bệnh, kê đơn trong thời gian phát sinh đợt KCB | PARTIAL | `REF_STAFF_REG_TIME_OUTSIDE`[-] | Không có dữ liệu nghỉ BHXH/nghỉ phép/nằm viện của nhân viên. |
| 9.22 | Nhân viên y tế KCB lao sai quy định | MISSING_DATA |  | Cần phạm vi hành nghề lao/phổi và dữ liệu tập huấn; chưa có rule. |
| 9.23 | Người hành nghề thực hiện dịch vụ kỹ thuật không đúng phạm vi hành nghề quy định tại Điều 11 tại Thông tư 32/2 | DUPLICATE | → 9.19 (IMPLEMENTED_UNVERIFIED) | Cùng nội dung 9.19 (TT 32/2023 Điều 11). |
| 9.24 | Thời gian tại dữ liệu XML (dữ liệu đề nghị thanh toán) Ngày ra \_Ngày vào; Ngày ra \_ Ngày kết quả; Ngày ra\_ | PARTIAL | `DQ_ADMIT_AFTER_DISCHARGE`[-], `DQ_RESULT_BEFORE_ORDER`[-], `DQ_RESULT_AFTER_DISCHARGE`[-] | Chênh lệch ngày vào/ra/kết quả đã có ba rule; phần mốc thời gian trùng hoặc cách nhau 1-5 phút giữa các y lệnh/kết quả chưa có (thực hiện được: order_at/result_at/exec_at); căn cứ QĐ 3618 chưa đọc gốc. |
| 9.25 | Chỉ định thuốc trước khi có kết quả cận lâm sàng | MISSING_RULE |  | Chỉ định thuốc trước kết quả CLS: thực hiện được (order_at thuốc so result_at CLS); chưa có rule; nguồn không ghi số văn bản. |
| 9.26 | Một nhân viên y tế thực hiện đồng thời nhiều DVKT cùng một thời điểm cho từ hai bệnh nhân trờ lên | IMPLEMENTED_UNVERIFIED | `ADMIN_STAFF_SAME_TIME_MULTI_PATIENT`[-] | Đã sửa sang exec_at (NGAY_TH_YL); căn cứ chưa đọc gốc (tinh78 trùng chuyên đề này). |
| 9.27 | Một người bệnh được thực hiện đồng thời nhiều DVKT khác nhau bởi nhiều nhân viên y tế khác nhau | MISSING_RULE |  | 1 bệnh nhân nhiều DVKT cùng lúc bởi nhiều NVYT: thực hiện được (performing_staff/exec_at theo ca); chưa có rule; nguồn không ghi số văn bản. |
| 9.28 | 1 bác sỹ trong khoảng thời gian thực hiện DVKT xoa bóp bấm huyệt trên 1 bệnh nhân chưa đủ thời gian thực hiện | MISSING_DATA |  | Cần định mức thời gian từng DVKT xoa bóp bấm huyệt (QĐ 3959); chưa nạp (tinh78 "YHCT_PHCN không đủ thời gian" trùng chuyên đề này). |
| 9.29 | Tỷ lệ gia tăng chi phí thời gian thẩm định so với cùng kỳ năm trước | OUT_OF_SCOPE |  | Cần dữ liệu kỳ trước (ngoài file đang rà); không phải chuyên đề kiểm tra từng dòng. |
| 9.30 | Biểu mẫu 19, 20, 21 | IMPLEMENTED_UNVERIFIED | `REF_DRUG_NOT_IN_CATALOG`[-], `REF_VTYT_NOT_IN_CATALOG`[-], `VTYT_TENDER_EXPIRED_AT_ORDER`[-], `VTYT_OVER_DON_GIA_BH`[-], `VTYT_OVERLAP_TENDER_MULTI_PRICE`[-] | Biểu mẫu 19/20/21: danh mục thầu của cơ sở; căn cứ chưa đọc gốc. |
| 9.31 | Bệnh nhân KCB ngoại trú nhiều nơi trong cùng ngày | OUT_OF_SCOPE |  | Cần dữ liệu liên cơ sở của BHXH. |
| 9.32 | Bệnh nhân KCB đúng tuyến khác nơi đăng ký ban đầu nhưng không có thông tin nơi chuyển | PARTIAL | `XML_TRANSFER_IN_INCOMPLETE`[-], `XML_TRANSFER_OUT_MISMATCH`[-] | MA_NOI_CHUYEN/MA_LYDO_VVIEN là tên cũ (QĐ 4210); ánh xạ sang chuẩn mới (GIAY_CHUYEN_TUYEN/MA_NOI_DI) chỉ phủ một phần. |
| 9.33 | Bệnh nhân 1 tên 2 thẻ | IMPLEMENTED_UNVERIFIED | `REF_CARD_MULTI_PER_PATIENT`[-] | Chưa đối chiếu văn bản gốc. |
| 9.34 | Bệnh nhân KCB sau ngày tử vong | IMPLEMENTED_UNVERIFIED | `DQ_EXAM_AFTER_DEATH`[-] | Cần patient_code; căn cứ QĐ 130 chỉ tiêu 40 chưa đọc gốc. |
| 9.35 | NVYT thực hiện DVKT Đông y, PHCN vượt định mức thời gian | MISSING_DATA |  | Cần định mức thời gian DVKT Đông y/PHCN (QĐ 3959 PL 7); chưa nạp. |
| 9.36 | Tách lượt khám hôm trước hôm sau (Bệnh nhân không phải tình trạng cấp cứu, hoặc có diễn biến bất thường…) | PARTIAL | `EXAM_AFTER_INPATIENT`[-], `EXAM_CHRONIC_UNDER_3W`[-] | Chưa phân biệt cấp cứu/diễn biến bất thường (ngoại lệ chính). |
| 9.37 | Thanh toán công khám thứ 66 trở lên của một bàn khám bệnh trong một ngày chưa đúng quy định tại thông tư 39/TT | IMPLEMENTED_UNVERIFIED | `ADMIN_EXAM_OVER_65_PER_DESK`[-], `EXAM_OVER_CAPACITY`[-] | Hai rule trùng nội dung (EXAM_OVER_CAPACITY bị loại nếu trùng); căn cứ thông tư chưa đọc gốc. |
| 9.38 | Nhân viên y tế có số ngày công vượt số giờ làm thêm trong năm theo quy định tại Bộ Luật số: 45/2019/QH14 được | OUT_OF_SCOPE |  | Cần dữ liệu chấm công/hợp đồng nhân viên. |
| 9.39 | Nhân viên y tế phù hợp với với chuyên khoa, bàn khám ( tiền khám không đúng PVCM) | PARTIAL | `REF_STAFF_REG_DEPT_MISMATCH`[-] | Chỉ so khoa đăng ký với khoa dòng chi phí; "phù hợp chuyên khoa/bàn khám" chưa đầy đủ; rule chưa có dòng kiểm toán. |
| 9.40 | Kiểm tra kiểm định các máy thực hiện các DVKT ( Kiểm tra Kiểm định máy, bức xạ máy, điều kiện thực hiện bức xạ | IMPLEMENTED_UNVERIFIED | `REF_EQUIP_INSPECTION_EXPIRED`[-], `EQUIP_INSPECTION_DEADLINE_2026`[-] | Cần danh mục thiết bị; TT 59/2025 chưa đọc gốc. |
| 9.41 | Kiểm tra công suất máy (XQ, Siêu âm) theo TT39 định mức sử dụng. | IMPLEMENTED_UNVERIFIED | `REF_EQUIP_OVER_CAPACITY`[-] | Cần công suất máy cấu hình; TT 39 chưa đọc gốc. |
| 9.42 | Thực hiện DVKT (xét nghiệm, chẩn đoán hình ảnh…) bằng mã máy không có trong danh mục thiết bị y tế của đơn vị | IMPLEMENTED_UNVERIFIED | `REF_EQUIP_UNKNOWN_DEVICE`[-] | Cần danh mục thiết bị. |
| 9.43 | DVKT không có mã máy thực hiện ( dữ liệu XML) theo Quyết định 3176/BYT | IMPLEMENTED_UNVERIFIED | `REF_EQUIP_NO_DEVICE`[-] | Cần MA_MAY trong dữ liệu; QĐ 3176 chưa đọc gốc điều khoản. |
| 9.44 | DVKT Nắn, bó bột.. không đúng phạm vi chuyên môn theo TT 32 | PARTIAL | `REF_STAFF_OUT_OF_SCOPE`[-] | Phụ thuộc bảng phạm vi hành nghề (nắn, bó bột theo TT 32). |
| 9.45 | Chỉ định DVKT siêu âm, Xquang lặp lại nhiều lần không phù hơp tình trạng bệnh | PARTIAL | `DUPLICATE_ITEM`[-], `LIMIT_EXCEEDED`[-] | Chưa theo tình trạng bệnh; cần cấu hình giới hạn. |
| 9.46 | Đề nghị thanh toán số lượng không phù hợp (Bệnh án YHCT ngày vào, ngày ra không phù hợp số lượng thanh toán) | MISSING_RULE |  | YHCT số lượng không phù hợp ngày vào-ra: thực hiện được (quantity, treat_days/admit-discharge); chưa có rule; nguồn không ghi số văn bản. |
| 9.47 | Không đúng chữ ký bệnh nhân trên bảng kê thanh toán | OUT_OF_SCOPE |  | Chữ ký người bệnh trên bảng kê không có trong XML/Excel. |
| 9.48 | Chênh lệch số phim đề nghị thanh toán so với báo cáo XNT | IMPLEMENTED_UNVERIFIED | `REF_FILM_OVER_STOCK`[-] | Cần báo cáo xuất nhập tồn phim; căn cứ chưa đọc gốc. |

## Chi tiết B. Nguồn TTH (278 mã chuyên đề, topic-reconciliation mục 1)

| Mã TTH | Chuyên đề | Lớp | Quy tắc / trỏ về | Ghi chú |
|---|---|---|---|---|
| CD.SC.0004 | Chụp MRI hoặc dưới hướng dẫn của MRI đối với các trường hợp chống chỉ định | DUPLICATE | → 5.11 (MISSING_DATA) | Trùng tên với 5.11 ở nguồn 1. |
| TH.SC.0008 | Thuốc Amoxicilin + sulbactam dạng tiêm | DUPLICATE | → 7.1 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.1 ở nguồn 1. |
| TTH:TH.SH.0001 | Thuốc Chế phẩm YHCT sai hạng | PARTIAL | `REF_DRUG_WRONG_GRADE`[-] | Cần danh mục chế phẩm YHCT theo hạng bệnh viện (chưa nạp); rule trả thiếu tham chiếu. |
| DV.CC.0002 | Dịch vụ kỹ thuật Tiêm hậu nhãn cầu, tiêm cạnh nhãn cầu trong cơ cấu phẫu thuật mắt | DUPLICATE | → 3.1 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.1 ở nguồn 1. |
| VT.SQ.0003 | Vật tư y tế của bệnh nhân nội trú không sử dụng thuốc tiêm | DUPLICATE | → 8.1 (MISSING_RULE) | Trùng tên với 8.1 ở nguồn 1. |
| VT.SQ.0004 | Vật tư y tế tiêm truyền thanh toán cùng ngày y lệnh với DV Tiêm, truyền của BN nội trú | DUPLICATE | → 8.2 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 8.2 ở nguồn 1. |
| PT.KH.0001 | Điều trị tủy răng không chụp phim cận chóp | DUPLICATE | → 4.1 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.1 ở nguồn 1. |
| XN.KC.0006 | Xét nghiệm ở BN Thận nhân tạo chu kỳ, các xét nghiệm khoảng cách 3tháng/lần | DUPLICATE | → 6.20 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.20 ở nguồn 1. |
| XN.KC.0007 | Xét nghiệm ở BN Thận nhân tạo chu kỳ, các xét nghiệm khoảng cách 6tháng/lần | DUPLICATE | → 6.21 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.21 ở nguồn 1. |
| XN.KC.0008 | Xét nghiệm Tổng phân tích máu ở BN Thận nhân tạo chu kỳ | DUPLICATE | → 6.22 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.22 ở nguồn 1. |
| XN.KC.0009 | Xét nghiệm Ure máu ở BN Thận nhân tạo chu kỳ | DUPLICATE | → 6.23 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.23 ở nguồn 1. |
| XN.KH.0006 | Nhuộm Giemsa trên mảnh cắt mô phát hiện HP | DUPLICATE | → 6.69 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.69 ở nguồn 1. |
| XN.KH.0005 | Helicobacter pylori Ag test nhanh không thực hiện trên bệnh phẩm phân | DUPLICATE | → 6.70 (MISSING_DATA) | Trùng tên với 6.70 ở nguồn 1. |
| XN.CN.0003 | Helicobacter pylori Ag test nhanh | DUPLICATE | → 6.71 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.71 ở nguồn 1. |
| XN.SC.0014 | Xét nghiệm sinh thiết tức thì bằng cắt lạnh | DUPLICATE | → 6.47 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.47 ở nguồn 1. |
| XN.SC.0012 | Nghiệm pháp Coombs trực tiếp | DUPLICATE | → 6.73 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.73 ở nguồn 1. |
| XN.TK.0006 | Xét nghiệm AFB thanh toán nhiều hơn 2 lần/ngày | DUPLICATE | → 6.46 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.46 ở nguồn 1. |
| XN.TK.0004 | Xét nghiệm Định lượng Globulin máu | DUPLICATE | → 6.41 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.41 ở nguồn 1. |
| TTH:CD.KH.0001 | Siêu âm tử cung phần phụ, ổ bụng sau ngày đẻ | DUPLICATE | → 5.2 (IMPLEMENTED_UNVERIFIED) | Tên khác của 5.2. |
| TTH:CD.CN.0001 | Đo chức năng hô hấp làm đồng thời với Test giãn phế quản | DUPLICATE | → 5.3 (IMPLEMENTED_UNVERIFIED) | Tên khác của 5.3. |
| TH.SC.0028 | Thuốc Goldcefo sai chỉ định | DUPLICATE | → 7.2 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.2 ở nguồn 1. |
| TH.SC.0029 | Thuốc Glutathion sai chỉ định | DUPLICATE | → 7.3 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.3 ở nguồn 1. |
| TH.SC.0031 | Thuốc Lansoprazol | DUPLICATE | → 7.28 (PARTIAL) | Trùng tên với 7.28 ở nguồn 1. |
| TH.SC.0044 | Thuốc Coryol | DUPLICATE | → 7.4 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.4 ở nguồn 1. |
| TH.SC.0045 | Thuốc Vitamin 3B | DUPLICATE | → 7.5 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.5 ở nguồn 1. |
| TH.SC.0004 | Thuốc Alpha chymotripsin sai chỉ định | DUPLICATE | → 7.6 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.6 ở nguồn 1. |
| TH.SC.0024 | Thuốc Famotidin uống | DUPLICATE | → 7.30 (MISSING_DATA) | Trùng tên với 7.30 ở nguồn 1. |
| TH.KC.0001 | Thuốc Palonosetron | DUPLICATE | → 7.7 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.7 ở nguồn 1. |
| TH.SC.0007 | Thuốc Đạm thận dạng uống | DUPLICATE | → 7.8 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.8 ở nguồn 1. |
| TH.SC.0027 | Thuốc Ampicilin+Sulbactam sai chỉ định | DUPLICATE | → 7.9 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.9 ở nguồn 1. |
| TTH:DV.TK.0006 | Phẫu thuật Cắt mống mắt chu biên làm đồng thời với Cắt bè củng giác mạc hoặc PT lấy thủy t | DUPLICATE | → 3.4 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.4. |
| VT.KH.0001 | Kim luồn | DUPLICATE | → 8.3 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 8.3 ở nguồn 1. |
| DV.CN.0002 | Chọc hút kim nhỏ làm đồng thời với Nhuộm May | DUPLICATE | → 3.53 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.53 ở nguồn 1. |
| TK.SQ.0003 | Thanh toán chi phí khám bệnh sau đợt điều trị nội trú | DUPLICATE | → 1.1 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 1.1 ở nguồn 1. |
| DV.SC.0003 | Nội soi thực quản, dạ dày, tá tràng sai chỉ định | DUPLICATE | → 3.48 (MISSING_RULE) | Trùng tên với 3.48 ở nguồn 1. |
| DV.KH.0002 | DVKT Điều trị đích trong ung thư | DUPLICATE | → 3.52 (MISSING_DATA) | Trùng tên với 3.52 ở nguồn 1. |
| DV.SC.0001 | DVKT tiền phẫu thuật Phaco | DUPLICATE | → 3.3 (MISSING_DATA) | Trùng tên với 3.3 ở nguồn 1. |
| XN.SC.0001 | Đo hoạt độ CK | DUPLICATE | → 6.31 (MISSING_RULE) | Trùng tên với 6.31 ở nguồn 1. |
| XN.SC.0002 | Đo hoạt độ CK-MB (Isozym MB of Creatine kinase) [Máu] | DUPLICATE | → 6.32 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.32 ở nguồn 1. |
| XN.SC.0003 | Định lượng Acid Uric [Máu] | DUPLICATE | → 6.35 (PARTIAL) | Trùng tên với 6.35 ở nguồn 1. |
| TTH:TH.SC.0001 | Thuốc Citicholin tiêm, Cerebrolysin concentrate (nhóm hoạt chất Peptid) tiêm, Choline alfr | DUPLICATE | → 7.10 (IMPLEMENTED_UNVERIFIED) | Tên khác của 7.10. |
| TTH:XN.SC.0004 | Đông máu cơ bản (Thời gian Prothrombin, Thời gian Thromboplastin, Thời gian Thrombin, Fibr | DUPLICATE | → 6.27 (IMPLEMENTED_UNVERIFIED) | Tên khác của 6.27. |
| TG.KH.0001 | Giường Hồi sức tích cực | DUPLICATE | → 2.1 (MISSING_DATA) | Trùng tên với 2.1 ở nguồn 1. |
| TG.KH.0002 | Giường Hồi sức cấp cứu | DUPLICATE | → 2.2 (MISSING_DATA) | Trùng tên với 2.2 ở nguồn 1. |
| PT.SC.0001 | Bơm thông lệ đạo | DUPLICATE | → 4.2 (MISSING_RULE) | Trùng tên với 4.2 ở nguồn 1. |
| TG.AG.0001 | Giường điều trị Ngoại khoa áp sai giá theo phân loại PTTT | DUPLICATE | → 2.3 (MISSING_DATA) | Trùng tên với 2.3 ở nguồn 1. |
| TG.AG.0002 | Giường điều trị Ngoại khoa áp sai giá so với thời gian PT | DUPLICATE | → 2.4 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.4 ở nguồn 1. |
| TG.AG.0003 | Giường điều trị Ngoại khoa ở BN không phẫu thuật | DUPLICATE | → 2.5 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.5 ở nguồn 1. |
| PT.ST.0001 | Phẫu thuật,thủ thuật lần 2 trở đi trong cùng ca thực hiện | DUPLICATE | → 4.3 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.3 ở nguồn 1. |
| CD.SC.0001 | Ghi điện não đồ | DUPLICATE | → 5.5 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.5 ở nguồn 1. |
| XN.KC.0001 | Định lượng HbA1C Xét nghiệm không đúng điều kiện TT 35/2016/TT-BYT | DUPLICATE | → 6.50 (PARTIAL) | Trùng tên với 6.50 ở nguồn 1. |
| XN.SC.0005 | Định lượng HbA1C sai chỉ định | DUPLICATE | → 6.51 (PARTIAL) | Trùng tên với 6.51 ở nguồn 1. |
| XN.SC.0006 | Bộ mỡ máu sai chỉ định | DUPLICATE | → 6.2 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.2 ở nguồn 1. |
| XN.KC.0002 | Bộ mỡ máu sai khoảng cách | DUPLICATE | → 6.1 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.1 ở nguồn 1. |
| TG.KH.0003 | Giường điều trị BN mổ Phaco 01 mắt | DUPLICATE | → 2.8 (MISSING_DATA) | Trùng tên với 2.8 ở nguồn 1. |
| TG.KH.0004 | Giường điều trị BN mổ Phaco 02 mắt | DUPLICATE | → 2.9 (MISSING_DATA) | Trùng tên với 2.9 ở nguồn 1. |
| CD.SC.0002 | Chụp CT 64-128 dãy | DUPLICATE | → 5.22 (MISSING_DATA) | Trùng tên với 5.22 ở nguồn 1. |
| CD.KC.0001 | Siêu âm ổ bụng | DUPLICATE | → 5.1 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.1 ở nguồn 1. |
| CD.KC.0002 | Điện tim | DUPLICATE | → 5.4 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.4 ở nguồn 1. |
| XN.KC.0003 | Tổng phân tích tế bào máu | DUPLICATE | → 6.3 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.3 ở nguồn 1. |
| XN.KC.0004 | Định lượng Creatinin | DUPLICATE | → 6.10 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.10 ở nguồn 1. |
| XN.SC.0007 | Định lượng BNP | DUPLICATE | → 6.33 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.33 ở nguồn 1. |
| TTH:DV.CN.0001 | Vi khuẩn nuôi cấy,  định danh và kháng thuốc hệ thống tự động làm đồng thời với Vi khuẩn k | DUPLICATE | → 3.54 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.54. |
| TH.SC.0002 | Thuốc Ginkgo biloba | DUPLICATE | → 7.11 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.11 ở nguồn 1. |
| XN.SC.0008 | Định lượng Pro- GRP | DUPLICATE | → 6.29 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.29 ở nguồn 1. |
| XN.CN.0001 | XN Khí máu làm đồng thời với Điện giải đồ, định lượng Lactat, Calci ion hóa | DUPLICATE | → 6.38 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.38 ở nguồn 1. |
| XN.KH.0001 | Vi khuẩn nuôi cấy làm đồng thời với vi khuẩn nhuộm soi | DUPLICATE | → 6.26 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.26 ở nguồn 1. |
| TH.SC.0003 | Thuốc L-Ornithin - L-Aspartat | DUPLICATE | → 7.12 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.12 ở nguồn 1. |
| PT.SC.0002 | Nội soi Tai mũi họng sai chỉ định | DUPLICATE | → 4.4 (DUPLICATE→3.58) | Trùng tên với 4.4 ở nguồn 1. |
| XN.TK.0001 | Thừa xét nghiệm ở BN ngoại trú | DUPLICATE | → 6.42 (MISSING_RULE) | Trùng tên với 6.42 ở nguồn 1. |
| PT.SC.0003 | Phẫu thuật Viêm phúc mạc ruột thừa | DUPLICATE | → 4.5 (MISSING_RULE) | Trùng tên với 4.5 ở nguồn 1. |
| PT.AG.0001 | Tạo thông Động tĩnh mạch | DUPLICATE | → 4.6 (MISSING_RULE) | Trùng tên với 4.6 ở nguồn 1. |
| PT.AG.0002 | Đặt catheter | DUPLICATE | → 4.7 (PARTIAL) | Trùng tên với 4.7 ở nguồn 1. |
| XN.KH.0002 | Định nhóm máu ABO, Rh sai chỉ định | DUPLICATE | → 6.28 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.28 ở nguồn 1. |
| CD.KC.0003 | PET/CT | DUPLICATE | → 5.19 (PARTIAL) | Trùng tên với 5.19 ở nguồn 1. |
| TH.SC.0005 | Thuốc Diacerein | DUPLICATE | → 7.13 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.13 ở nguồn 1. |
| CD.SC.0003 | Chụp động mạch vành từ 256 dãy sai chỉ định | DUPLICATE | → 5.28 (MISSING_DATA) | Trùng tên với 5.28 ở nguồn 1. |
| PT.SC.0004 | Điều trị bằng máy kéo giãn cột sống | DUPLICATE | → 4.8 (MISSING_RULE) | Trùng tên với 4.8 ở nguồn 1. |
| CD.KC.0004 | Đo mật độ xương bằng kỹ thuật DEXA | DUPLICATE | → 5.6 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.6 ở nguồn 1. |
| TG.KH.0005 | Giường đẻ thường | DUPLICATE | → 2.10 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.10 ở nguồn 1. |
| TG.KH.0006 | Giường đẻ mổ | DUPLICATE | → 2.11 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.11 ở nguồn 1. |
| XN.SC.0009 | HbsAg test nhanh sai chỉ định | DUPLICATE | → 6.18 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.18 ở nguồn 1. |
| XN.SC.0010 | HCV Ab test nhanh sai chỉ định | DUPLICATE | → 6.19 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.19 ở nguồn 1. |
| TTH:XN.AG.0001 | Pro-calcitonin | DUPLICATE | → 6.53 (MISSING_DATA) | Tên khác của 6.53. |
| DV.CN.0003 | Làm thuốc tai làm đồng thời với Lấy nút biểu bì ống tai | DUPLICATE | → 3.56 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.56 ở nguồn 1. |
| TTH:DV.CN.0004 | Siêu âm tuyến giáp làm đồng thời với Siêu âm hạch cổ, tuyến nước bọt, cơ phần mềm vùng cổ | DUPLICATE | → 3.20 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.20. |
| TTH:DV.CN.0005 | Nội soi thực quản dạ dày tá tràng có sinh thiết làm đồng thời với Nội soi thực quản dạ dày | DUPLICATE | → 3.46 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.46. |
| TH.CC.0001 | Thuốc Oxytocin trong cơ cấu đẻ | DUPLICATE | → 7.14 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.14 ở nguồn 1. |
| TK.KH.0001 | Khám răng hàm mặt nhiều lần | DUPLICATE | → 1.2 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 1.2 ở nguồn 1. |
| TK.TK.0001 | Khám YHCT, PHCN nhiều lần | DUPLICATE | → 1.3 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 1.3 ở nguồn 1. |
| TG.KH.0007 | Giường điều trị bất hợp lý ( các bệnh không cần thiết điều trị nội trú) | DUPLICATE | → 2.12 (NO_LEGAL_BASIS) | Trùng tên với 2.12 ở nguồn 1. |
| TG.SC.0001 | Giường Nội khoa loại 1 sai Thông tư 37, 15,39 | DUPLICATE | → 2.13 (MISSING_DATA) | Trùng tên với 2.13 ở nguồn 1. |
| TG.SC.0002 | Giường Nội khoa loại 2 sai Thông tư37, 15,39 | DUPLICATE | → 2.14 (MISSING_DATA) | Trùng tên với 2.14 ở nguồn 1. |
| XN.CN.0002 | Calci ion hóa | DUPLICATE | → 6.39 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.39 ở nguồn 1. |
| PT.CN.0001 | PT Cắt bỏ dây chằng vàng làm đồng thời  với PT Cố định cột sống | DUPLICATE | → 4.9 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.9 ở nguồn 1. |
| PT.CN.0002 | Nội soi đặt sonde JJ làm đồng thời với Nội soi tán sỏi niệu quản | DUPLICATE | → 4.10 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.10 ở nguồn 1. |
| PT.CN.0003 | PT Nạo vét hạch làm đồng thời với các PT khác | DUPLICATE | → 4.11 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.11 ở nguồn 1. |
| TH.SC.0006 | Thuốc Glucosamin | DUPLICATE | → 7.15 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.15 ở nguồn 1. |
| CD.KH.0002 | CT scanner ổ bụng rộng rãi | DUPLICATE | → 5.30 (MISSING_RULE) | Trùng tên với 5.30 ở nguồn 1. |
| XN.KH.0003 | Nuôi cấy vi khuẩn không nhằm mục đích điều trị | DUPLICATE | → 6.24 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.24 ở nguồn 1. |
| XN.KH.0004 | Nuôi cấy vi nấm không nhằm mục đích điều trị | DUPLICATE | → 6.25 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.25 ở nguồn 1. |
| TTH:DV.CN.0006 | Siêu âm ổ bụng làm đồng thời với siêu âm hệ tiết niệu, siêu âm tử cung phần phụ qua đường | DUPLICATE | → 3.21 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.21. |
| TH.KH.0001 | Thuốc kháng sinh ngoại trú cấp nhiều đợt | DUPLICATE | → 7.16 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.16 ở nguồn 1. |
| TG.AG.0004 | Giường không chăm sóc y tế | DUPLICATE | → 2.15 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.15 ở nguồn 1. |
| DL.KC.0001 | Trùng dữ liệu XML | DUPLICATE | → 9.6 (PARTIAL) | Trùng tên với 9.6 ở nguồn 1. |
| TH.SC.0009 | Thuốc Nimodipin dạng tiêm, uống | DUPLICATE | → 7.17 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.17 ở nguồn 1. |
| TH.SC.0010 | Thuốc Piracetam dạng tiêm | DUPLICATE | → 7.18 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.18 ở nguồn 1. |
| PT.CN.0004 | PT Vá màng cứng/ Tạo hình màng cứng làm đồng thời với PT Sọ não | DUPLICATE | → 4.12 (DUPLICATE→3.70) | Trùng tên với 4.12 ở nguồn 1. |
| PT.CN.0005 | PT Cắt túi mật làm đồng thời với PT Cắt gan/ Cắt khối tá tụy | DUPLICATE | → 4.13 (DUPLICATE→3.65) | Trùng tên với 4.13 ở nguồn 1. |
| PT.CN.0006 | PT Ghép xương làm đồng thời với PT Kết hợp xương | DUPLICATE | → 4.14 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.14 ở nguồn 1. |
| TTH:PT.TK.0001 | Nội soi thực quản- dạ dày- tá tràng làm đồng thời với Nội soi can thiệp thực quản- dạ dày- | DUPLICATE | → 3.49 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.49. |
| TTH:PT.CN.0007 | Phẫu thuật Thay/Tạo hình van 2 lá làm đồng thời với phẫu thuật Thay/Tạo hình van động mạch | DUPLICATE | → 4.15 (IMPLEMENTED_UNVERIFIED) | Tên khác của 4.15. |
| TTH:PT.CN.0008 | Phẫu thuật Thay/Tạo hình van 3 lá làm đồng thời với can thiệp khác trên tim (thay, tạo hìn | DUPLICATE | → 4.16 (IMPLEMENTED_UNVERIFIED) | Tên khác của 4.16. |
| TTH:PT.CN.0009 | Phẫu thuật Bắc cầu động mạch chủ- động mạch vành làm đồng thời với can thiệp khác trên tim | DUPLICATE | → 4.17 (IMPLEMENTED_UNVERIFIED) | Tên khác của 4.17. |
| DV.AG.0001 | Thanh toán DVKT chuyên khoa Nhi đối với BN >16t | DUPLICATE | → 3.55 (MISSING_DATA) | Trùng tên với 3.55 ở nguồn 1. |
| TH.SC.0011 | Thuốc Esomeprazol sai chỉ định (tên thương mại: Nexium,…) | DUPLICATE | → 7.27 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.27 ở nguồn 1. |
| TH.SC.0012 | Thuốc Galantamin dạng tiêm sai chỉ định (tên thương mại: Nivalin,…) | DUPLICATE | → 7.19 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.19 ở nguồn 1. |
| TH.SC.0013 | Thuốc Galantamin dạng uống sai chỉ định (tên thương mại: Nivalin,…) | DUPLICATE | → 7.20 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.20 ở nguồn 1. |
| TG.KH.0008 | Giường BN sử dụng thuốc đơn giản | DUPLICATE | → 2.16 (NO_LEGAL_BASIS) | Trùng tên với 2.16 ở nguồn 1. |
| DV.CN.0007 | PHCN: Bó Parafin, Hồng ngoại, Chườm nóng, từ trường nhiệt, bùn khoáng | DUPLICATE | → 3.10 (MISSING_RULE) | Trùng tên với 3.10 ở nguồn 1. |
| PT.SC.0005 | DVKT PHCN không có tác dụng với bệnh Thoái hóa cột sống cổ/ cột sống thắt lưng- cùng | DUPLICATE | → 3.8 (MISSING_RULE) | Trùng tên với 3.8 ở nguồn 1. |
| PT.SC.0006 | Vận động trị liệu hô hấp | DUPLICATE | → 3.9 (MISSING_RULE) | Trùng tên với 3.9 ở nguồn 1. |
| TTH:TG.AG.0005 | Giường tại khoa Liên chuyên khoa | MISSING_DATA |  | Cần cấu hình khoa Liên chuyên khoa và mức giá giường tương ứng; chưa có rule, chưa có dòng tương ứng ở nguồn 1. |
| TH.SC.0014 | Thuốc Vinpocetin | DUPLICATE | → 7.21 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.21 ở nguồn 1. |
| TG.KH.0009 | Giường Ngoại khoa BN PT Phaco sai phân loại | DUPLICATE | → 2.6 (MISSING_DATA) | Trùng tên với 2.6 ở nguồn 1. |
| TH.SC.0015 | Thuốc Rabeprazol | DUPLICATE | → 7.26 (PARTIAL) | Trùng tên với 7.26 ở nguồn 1. |
| DV.KC.0001 | Lượt khám ngoại trú BN ĐTĐ, THA dưới 3 tuần | DUPLICATE | → 1.4 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 1.4 ở nguồn 1. |
| TH.SC.0016 | Thuốc Albumin | DUPLICATE | → 7.22 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.22 ở nguồn 1. |
| DV.KH.0001 | Nội soi tiêu hóa có sinh thiết không thực hiện giải phẫu bệnh | DUPLICATE | → 3.50 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.50 ở nguồn 1. |
| TH.KH.0002 | Thuốc Meglumin natri succinat (tên thương mại: Reamberin) | DUPLICATE | → 7.23 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.23 ở nguồn 1. |
| XN.KC.0005 | Xét nghiệm HBV đo tải lượng tần suất cao | DUPLICATE | → 6.11 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.11 ở nguồn 1. |
| TH.SC.0017 | Thuốc Pantoprazol tiêm sai chỉ định | DUPLICATE | → 7.24 (PARTIAL) | Trùng tên với 7.24 ở nguồn 1. |
| TH.SC.0018 | Thuốc Pantoprazol uống sai chỉ định | DUPLICATE | → 7.25 (PARTIAL) | Trùng tên với 7.25 ở nguồn 1. |
| TH.SC.0019 | Thuốc Acid Thioctic (Meglumin thioctat) | DUPLICATE | → 7.32 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.32 ở nguồn 1. |
| TH.SC.0020 | Thuốc Đạm 3 ngăn | DUPLICATE | → 7.33 (MISSING_DATA) | Trùng tên với 7.33 ở nguồn 1. |
| DL.KH.0001 | Giải quyết cấp cứu ở bệnh nhân trái tuyến | DUPLICATE | → 9.8 (PARTIAL) | Trùng tên với 9.8 ở nguồn 1. |
| CD.TK.0001 | Chụp CT 64-128 dãy nhiều lần trong ngày y lệnh | DUPLICATE | → 5.31 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.31 ở nguồn 1. |
| DV.TK.0001 | Bệnh nhân thừa dịch vụ kỹ thuật ngoại trú | DUPLICATE | → 3.31 (MISSING_RULE) | Trùng tên với 3.31 ở nguồn 1. |
| TTH:XN.SC.0011 | Marker ung thư sai chỉ định | DUPLICATE | → 6.63 (MISSING_DATA) | Tên khác của 6.63. |
| DV.DM.0001 | Dịch vụ kỹ thuật ngoài danh mục tương đương | DUPLICATE | → 3.34 (PARTIAL) | Trùng tên với 3.34 ở nguồn 1. |
| TH.ST.0001 | Thuốc sai tỷ lệ thanh toán | DUPLICATE | → 7.34 (MISSING_DATA) | Trùng tên với 7.34 ở nguồn 1. |
| TTH:XN.SC.0013 | Xét nghiệm SCC sai chỉnh định | DUPLICATE | → 6.60 (IMPLEMENTED_UNVERIFIED) | Tên khác của 6.60. |
| TH.SC.0021 | Thuốc Alfuzosin sai chỉ định | DUPLICATE | → 7.35 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.35 ở nguồn 1. |
| DV.SC.0002 | DVKT Đông y, PHCN sai chỉ định | DUPLICATE | → 3.11 (MISSING_RULE) | Trùng tên với 3.11 ở nguồn 1. |
| PT.TK.0002 | Phẫu thuật gây tê thanh toán giá gây mê | DUPLICATE | → 4.18 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.18 ở nguồn 1. |
| TH.SC.0022 | Thuốc Immune Globulin | DUPLICATE | → 7.36 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.36 ở nguồn 1. |
| DV.SQ.0001 | Thay băng sai quy định | DUPLICATE | → 3.12 (MISSING_DATA) | Trùng tên với 3.12 ở nguồn 1. |
| XN.AG.0002 | Xét nghiệm Kháng thể kháng dsDNA và Kháng thể kháng nhân thống kê thanh toán sai | DUPLICATE | → 6.48 (MISSING_RULE) | Trùng tên với 6.48 ở nguồn 1. |
| TH.SC.0023 | Thuốc Famotidin tiêm | DUPLICATE | → 7.31 (MISSING_DATA) | Trùng tên với 7.31 ở nguồn 1. |
| TH.SC.0025 | Moxifloxacin | DUPLICATE | → 7.37 (MISSING_DATA) | Trùng tên với 7.37 ở nguồn 1. |
| TH.SQ.0001 | Oxy thanh toán đồng thời với Thở máy | DUPLICATE | → 7.38 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.38 ở nguồn 1. |
| CD.SQ.0001 | Chụp CT có thuốc cản quang thống kê thanh toán sai quy định | DUPLICATE | → 5.32 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.32 ở nguồn 1. |
| TH.SQ.0002 | Thuốc sử dụng sai hạng bệnh viện | DUPLICATE | → 7.39 (PARTIAL) | Trùng tên với 7.39 ở nguồn 1. |
| TH.SC.0026 | Thuốc Tacrolimus sai chỉ định | DUPLICATE | → 7.40 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.40 ở nguồn 1. |
| TH.CC.0002 | Thuốc tê, mê trong cơ cấu phẫu thuật, thủ thuật | DUPLICATE | → 7.41 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.41 ở nguồn 1. |
| XN.TK.0002 | Xét nghiệm Giải phẫu bệnh thống kê thừa | DUPLICATE | → 6.43 (MISSING_RULE) | Trùng tên với 6.43 ở nguồn 1. |
| TK.CN.0001 | Khám Tai mũi họng đồng thời với Nội soi Tai mũi họng | DUPLICATE | → 1.5 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 1.5 ở nguồn 1. |
| DV.SQ.0002 | Dịch vụ kỹ thuật không được thực hiện cho bệnh nhân điều trị nội trú | DUPLICATE | → 3.13 (MISSING_RULE) | Trùng tên với 3.13 ở nguồn 1. |
| TH.CC.0003 | Thuốc chống đông trong quy trình kỹ thuật Thận nhân tạo | DUPLICATE | → 7.42 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.42 ở nguồn 1. |
| TH.SC.0030 | Thuốc Omeprazol | DUPLICATE | → 7.29 (PARTIAL) | Trùng tên với 7.29 ở nguồn 1. |
| TH.SC.0032 | Thuốc Levofloxacin | DUPLICATE | → 7.43 (PARTIAL) | Trùng tên với 7.43 ở nguồn 1. |
| TH.SC.0033 | Thuốc Ursodeoxycholic acid | DUPLICATE | → 7.44 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.44 ở nguồn 1. |
| TH.SC.0034 | Thuốc Metformin | DUPLICATE | → 7.45 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.45 ở nguồn 1. |
| DV.SQ.0003 | Hút đờm trong quy trình DVKT khác | DUPLICATE | → 3.14 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.14 ở nguồn 1. |
| TG.TK.0001 | Giường thống kê thừa | DUPLICATE | → 2.17 (COVERED) | Trùng tên với 2.17 ở nguồn 1. |
| DV.CC.0001 | Chụp động mạch dưới DSA đồng thời với can thiệp tim mạch | DUPLICATE | → 3.15 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.15 ở nguồn 1. |
| DV.SQ.0004 | Gây mê khác trong Nội soi đại tràng | DUPLICATE | → 3.16 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.16 ở nguồn 1. |
| VT.SQ.0001 | Bộ VTYT thanh toán vượt định mức | DUPLICATE | → 8.4 (PARTIAL) | Trùng tên với 8.4 ở nguồn 1. |
| DL.SQ.0001 | Mã bác sĩ không có trong Danh mục nhân viên y tế gửi trên hệ thống Giám định BHYT | DUPLICATE | → 9.9 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.9 ở nguồn 1. |
| DV.TK.0002 | Hút dẫn lưu khoang màng phổi bằng máy hút áp lực âm liên tục | DUPLICATE | → 3.17 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.17 ở nguồn 1. |
| DV.TK.0003 | Thở máy, Oxy vượt quá số ngày điều trị | DUPLICATE | → 3.18 (MISSING_RULE) | Trùng tên với 3.18 ở nguồn 1. |
| DV.TK.0004 | Dịch vụ kỹ thuật sai mã nhóm | DUPLICATE | → 9.10 (MISSING_DATA) | Trùng tên với 9.10 ở nguồn 1. |
| DV.TK.0005 | Hút huyết khối ĐMV đồng thời với Chụp, nong và đặt Stent ĐMV | DUPLICATE | → 3.19 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.19 ở nguồn 1. |
| DV.TK.0007 | Siêu âm thực hiện đồng thời với DVKT điện quang can thiệp | DUPLICATE | → 3.22 (MISSING_RULE) | Trùng tên với 3.22 ở nguồn 1. |
| TH.SC.0035 | Thuốc Cao toàn phần không xà phòng hóa quả bơ, dầu đậu nành | DUPLICATE | → 7.46 (MISSING_DATA) | Trùng tên với 7.46 ở nguồn 1. |
| TH.SC.0036 | Thuốc Ngưu nhĩ phong, La liễu | DUPLICATE | → 7.47 (MISSING_DATA) | Trùng tên với 7.47 ở nguồn 1. |
| CD.SC.0005 | Chụp cắt lớp vi tính động mạch vành | DUPLICATE | → 5.26 (MISSING_DATA) | Trùng tên với 5.26 ở nguồn 1. |
| DV.KC.0002 | HDF-online thống kê thừa | DUPLICATE | → 3.29 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.29 ở nguồn 1. |
| CD.SC.0006 | Chụp cắt lớp vi tính sọ não không tiêm thuốc cản quang | DUPLICATE | → 5.33 (MISSING_RULE) | Trùng tên với 5.33 ở nguồn 1. |
| TH.SC.0037 | Thuốc Aminoleban sai chỉ định | DUPLICATE | → 7.48 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.48 ở nguồn 1. |
| TH.SC.0038 | Thuốc Magnesi hydroxyd+ nhôm hydroxyd+ simethicon uống | DUPLICATE | → 7.49 (MISSING_DATA) | Trùng tên với 7.49 ở nguồn 1. |
| TK.SQ.0001 | Tiền công khám của BN cấp cứu | DUPLICATE | → 1.6 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 1.6 ở nguồn 1. |
| DV.TK.0008 | DVKT làm nhiều lần trong cùng ngày YL | DUPLICATE | → 3.30 (PARTIAL) | Trùng tên với 3.30 ở nguồn 1. |
| XN.SQ.0001 | Xét nghiệm Covid sai quy định | DUPLICATE | → 6.74 (PARTIAL) | Trùng tên với 6.74 ở nguồn 1. |
| CD.TK.0002 | Chụp XQ ngực 2 tư thế thống kê thanh toán sai quy định | DUPLICATE | → 5.7 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.7 ở nguồn 1. |
| XN.TK.0003 | Xét nghiệm Dengue virus NS1Ag test nhanh và IgM/IgG thực hiện đồng thời | DUPLICATE | → 6.49 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.49 ở nguồn 1. |
| DL.SQ.0002 | Chi phí BN COVID-19 thanh toán sai quy định | DUPLICATE | → 9.11 (PARTIAL) | Trùng tên với 9.11 ở nguồn 1. |
| TTH:DV.SQ.0005 | Dịch vụ kỹ thuật Hút đờm qua ống NKQ/canuyn mở khí quản bằng ống thông kín ở BN không đặt | DUPLICATE | → 3.35 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.35. |
| TTH:DV.SQ.0006 | Tách lượt KCB ngtru ở BN thực hiện DVKT cùng nhóm (Thay băng, cắt chỉ; YHCT, PHCN, Khí dun | DUPLICATE | → 1.7 (MISSING_DATA) | Tên khác của 1.7. |
| DV.SQ.0007 | Tách lượt KCB ngtru ở BN chạy Thận nhân tạo chu kỳ | DUPLICATE | → 1.8 (MISSING_DATA) | Trùng tên với 1.8 ở nguồn 1. |
| TH.SC.0039 | Thuốc Silymarin sai chỉ định | DUPLICATE | → 7.50 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.50 ở nguồn 1. |
| DV.TK.0009 | Dịch vụ kỹ thuật Hút đờm qua ống NKQ/canuyn mở khí quản bằng ống thông kín thống kê thừa | DUPLICATE | → 3.36 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.36 ở nguồn 1. |
| XN.SC.0015 | Đo hoạt độ AST (GOT), ALT (GPT), GGT | DUPLICATE | → 6.37 (PARTIAL) | Trùng tên với 6.37 ở nguồn 1. |
| DV.TK.0010 | Truyền hóa chất tĩnh mạch thống kê thanh toán nhiều hơn ngày sử dụng hóa chất | DUPLICATE | → 3.37 (MISSING_RULE) | Trùng tên với 3.37 ở nguồn 1. |
| VT.SQ.0002 | Vật tư y tế của BN ngoại trú | DUPLICATE | → 8.5 (MISSING_DATA) | Trùng tên với 8.5 ở nguồn 1. |
| TK.SQ.0002 | Tiền công khám của BN giường ban ngày | DUPLICATE | → 1.9 (PARTIAL) | Trùng tên với 1.9 ở nguồn 1. |
| TG.KH.0010 | Tiền giường sơ sinh thanh toán bất hợp lý | DUPLICATE | → 2.18 (MISSING_DATA) | Trùng tên với 2.18 ở nguồn 1. |
| DL.TK.0001 | Thẻ mã hóa sai giới tính | DUPLICATE | → 9.12 (COVERED) | Trùng tên với 9.12 ở nguồn 1. |
| DV.TK.0011 | DVKT không phù hợp giới tính | DUPLICATE | → 3.32 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.32 ở nguồn 1. |
| DL.TK.0002 | Thanh toán sai mức hưởng đối với trường hợp KCB BHYT tại PKĐK và TYT | DUPLICATE | → 9.13 (MISSING_DATA) | Trùng tên với 9.13 ở nguồn 1. |
| DL.SQ.0003 | Thanh toán sai quy định đối với BN trái tuyến, thông tuyến tuyến tỉnh, trung ương | DUPLICATE | → 9.14 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.14 ở nguồn 1. |
| DL.SQ.0004 | Thanh toán sai quy định đối với các trường hợp người đến khám sức khỏe tại cơ sở KCB | DUPLICATE | → 9.15 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.15 ở nguồn 1. |
| DV.TK.0012 | Dịch vụ kỹ thuật PHCN đề nghị thanh toán BHYT vượt định mức | DUPLICATE | → 3.6 (MISSING_RULE) | Trùng tên với 3.6 ở nguồn 1. |
| DL.SQ.0005 | Điều trị ngoại trú chỉ phát sinh tiền khám bệnh | DUPLICATE | → 9.16 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.16 ở nguồn 1. |
| TTH:DL.SQ.0006 | Điều trị ngoại trú có số ngày điều trị bằng 0 | DUPLICATE | → 9.17 (PARTIAL) | Tên khác của 9.17. |
| DL.SQ.0007 | Điều trị nội trú có thời gian nằm viện >=4h nhưng thống kê số ngày điều trị =0 | DUPLICATE | → 9.18 (COVERED) | Trùng tên với 9.18 ở nguồn 1. |
| XN.TK.0005 | Thống kê thanh toán XN Hồng cầu lưới cùng ngày y lệnh với Huyết đồ, Tủy đồ | DUPLICATE | → 6.8 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.8 ở nguồn 1. |
| TH.SC.0040 | Thuốc Tadimax | DUPLICATE | → 7.51 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.51 ở nguồn 1. |
| DV.TK.0013 | DVKT trong quy trình của DVKT khác | DUPLICATE | → 3.33 (PARTIAL) | Trùng tên với 3.33 ở nguồn 1. |
| CD.TK.0003 | Chụp XQ khớp gối 2 tư thế thống kê thanh toán sai quy định | DUPLICATE | → 5.8 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.8 ở nguồn 1. |
| CD.TK.0004 | Chụp XQ khớp vai 2 tư thế thống kê thanh toán sai quy định | DUPLICATE | → 5.9 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 5.9 ở nguồn 1. |
| TTH:PT.CN.0010 | Phẫu thuật Mở bụng thăm dò, lau rửa ổ bụng, đặt dẫn lưu đồng thời với PT Khâu lỗ thủng dạ | DUPLICATE | → 3.72 (IMPLEMENTED_UNVERIFIED) | Tên khác của 3.72. |
| DL.SQ.0008 | Nhân viên y tế thực hiện KCB sai phạm vi hành nghề | DUPLICATE | → 9.19 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.19 ở nguồn 1. |
| DV.TK.0014 | Dịch vụ Monitoring sản khoa thanh toán nhiều hơn 01 lần/ngày | DUPLICATE | → 3.38 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.38 ở nguồn 1. |
| TH.SC.0041 | Thuốc Gelactive Fort sử dụng ở BN có chống chỉ định | DUPLICATE | → 7.52 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.52 ở nguồn 1. |
| TH.SQ.0003 | Thuốc Lysin+ Vitamin+ Khoáng chất | DUPLICATE | → 7.53 (MISSING_DATA) | Trùng tên với 7.53 ở nguồn 1. |
| TH.SC.0042 | Thuốc Ivabradin | DUPLICATE | → 7.54 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.54 ở nguồn 1. |
| TH.SC.0043 | Thuốc Gliclazid+ Metformin | DUPLICATE | → 7.55 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.55 ở nguồn 1. |
| TH.SC.0046 | Thuốc Phalintop | DUPLICATE | → 7.56 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.56 ở nguồn 1. |
| PT.CN.0011 | Phẫu thuật mở sào bào thực hiện đồng thời với Phẫu thuật tạo hình tai giữa | DUPLICATE | → 4.20 (DUPLICATE→3.64) | Trùng tên với 4.20 ở nguồn 1. |
| PT.CN.0012 | Phẫu thuật Mở khí quản thực hiện đồng thời với PT Mở sụn giáp dây thanh | DUPLICATE | → 4.21 (DUPLICATE→3.67) | Trùng tên với 4.21 ở nguồn 1. |
| PT.CN.0013 | Phẫu thuật Thoát vị bẹn làm đồng thời với Cắt nang thừng tinh | DUPLICATE | → 4.22 (DUPLICATE→3.69) | Trùng tên với 4.22 ở nguồn 1. |
| PT.CN.0014 | Dẫn lưu cùng đồ Douglas đồng thời với PT ổ bụng | DUPLICATE | → 4.23 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 4.23 ở nguồn 1. |
| DV.CN.0008 | Nội soi đại trực tràng làm đồng thời với can thiệp ống tiêu hóa | DUPLICATE | → 3.47 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.47 ở nguồn 1. |
| DL.TK.0003 | Nhân viên y tế KCB nhiều nơi trong cùng thời điểm | DUPLICATE | → 9.20 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.20 ở nguồn 1. |
| DL.TK.0004 | Biểu mẫu 19, 20, 21 | DUPLICATE | → 9.30 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.30 ở nguồn 1. |
| TH.SC.0047 | Thuốc Meclofenoxat | DUPLICATE | → 7.57 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.57 ở nguồn 1. |
| DV.CN.0009 | Đặt sonde bàng quang trong phẫu thuật | DUPLICATE | → 3.39 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 3.39 ở nguồn 1. |
| VT.AG.0001 | Thủy tinh thể nhân tạo thanh toán vượt định mức | DUPLICATE | → 8.6 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 8.6 ở nguồn 1. |
| DL.KH.0002 | Bệnh nhân KCB ngoại trú nhiều nơi trong cùng ngày | DUPLICATE | → 9.31 (OUT_OF_SCOPE) | Trùng tên với 9.31 ở nguồn 1. |
| DL.SQ.0009 | Bệnh nhân KCB đúng tuyến khác nơi đăng ký ban đầu nhưng không có thông tin nơi chuyển | DUPLICATE | → 9.32 (PARTIAL) | Trùng tên với 9.32 ở nguồn 1. |
| TG.TK.0002 | Giường <=4h, <24h thanh toán sai quy định | DUPLICATE | → 2.19 (COVERED) | Trùng tên với 2.19 ở nguồn 1. |
| TH.SC.0048 | Thuốc Colistin thanh toán trong trường hợp chống chỉ định | DUPLICATE | → 7.58 (PARTIAL) | Trùng tên với 7.58 ở nguồn 1. |
| TG.KH.0011 | Giường của bệnh nhân ra viện trước 09h sáng | DUPLICATE | → 2.20 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.20 ở nguồn 1. |
| XN.SC.0016 | Xét nghiệm Bilirubin không phù hợp | DUPLICATE | → 6.36 (MISSING_RULE) | Trùng tên với 6.36 ở nguồn 1. |
| DL.TK.0005 | Bệnh nhân 1 tên 2 thẻ | DUPLICATE | → 9.33 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.33 ở nguồn 1. |
| DL.SQ.0010 | Nhân viên y tế KCB vượt công suất | DUPLICATE | → 1.11 (PARTIAL) | Trùng tên với 1.11 ở nguồn 1. |
| XN.TK.0007 | Xét nghiệm Định nhóm máu ABO cho người bệnh tại khoa XN | DUPLICATE | → 6.44 (MISSING_DATA) | Trùng tên với 6.44 ở nguồn 1. |
| TTH:TG.AG.0006 | Tiền Giường bệnh nhân YHCT | DUPLICATE | → 2.21 (MISSING_DATA) | Tên khác của 2.21. |
| XN.TK.0008 | Xét nghiệm Phản ứng hòa hợp ở 22 độ trong môi trường nước muối | DUPLICATE | → 6.45 (PARTIAL) | Trùng tên với 6.45 ở nguồn 1. |
| TH.KC.0002 | Thuốc Lucentis sử dụng tần suất cao | DUPLICATE | → 7.62 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.62 ở nguồn 1. |
| TH.KC.0003 | Thuốc Zoledronic sử dụng tần suất cao | DUPLICATE | → 7.63 (MISSING_DATA) | Trùng tên với 7.63 ở nguồn 1. |
| TH.SC.0049 | Thuốc Mycophenolate | DUPLICATE | → 7.64 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.64 ở nguồn 1. |
| VT.SQ.0005 | Thanh toán VTYT ngoài cơ cấu giá PTTT khi không thực hiện PTTT có ghi chú "Chưa bao gồm... | DUPLICATE | → 8.7 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 8.7 ở nguồn 1. |
| VT.SQ.0006 | Thanh toán VTYT có ghi chú "Không thanh toán riêng" trong TT04 | DUPLICATE | → 8.8 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 8.8 ở nguồn 1. |
| DL.TK.0006 | Nhân viên y tế khám bệnh, kê đơn trong thời gian phát sinh đợt KCB | DUPLICATE | → 9.21 (PARTIAL) | Trùng tên với 9.21 ở nguồn 1. |
| DL.KH.0003 | Bệnh nhân KCB sau ngày tử vong | DUPLICATE | → 9.34 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 9.34 ở nguồn 1. |
| DV.AG.0002 | Lọc máu cấp cứu ở người bệnh đã có cầu tay | DUPLICATE | → 3.41 (PARTIAL) | Trùng tên với 3.41 ở nguồn 1. |
| TTH:XN.SC.0017 | Định lượng PIVKA (Proteins Induced by Vitamin K Antagonism or Absence) sai quy định TT35/2 | DUPLICATE | → 6.62 (IMPLEMENTED_UNVERIFIED) | Tên khác của 6.62. |
| XN.KC.0010 | Xét nghiệm Định lượng AFP tần suất cao | DUPLICATE | → 6.67 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.67 ở nguồn 1. |
| XN.KC.0011 | Xét nghiệm HCV đo tải lượng tần suất cao | DUPLICATE | → 6.14 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.14 ở nguồn 1. |
| TTH:XN.CC.0001 | Thanh toán chí phí Cartrige trong cơ cấu giá Xét nghiệm Mycobacterium tuberculosis định da | DUPLICATE | → 6.68 (MISSING_RULE) | Tên khác của 6.68. |
| TK.SQ.0004 | Tiền khám lao ở bệnh nhân tuyến dưới, lĩnh thuốc theo đơn của đơn vị tuyến trên. | DUPLICATE | → 1.12 (MISSING_DATA) | Trùng tên với 1.12 ở nguồn 1. |
| TH.SC.0050 | Thuốc Calci+ Vitamin D3 sử dụng trong các trường hợp chống chỉ định | DUPLICATE | → 7.66 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.66 ở nguồn 1. |
| TH.CC.0004 | Thuốc cản quang trong cơ cấu giá Chụp MRI có thuốc | DUPLICATE | → 7.67 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.67 ở nguồn 1. |
| DV.KH.0003 | Lấy nút biểu bì ống tai ngoài | DUPLICATE | → 3.57 (MISSING_RULE) | Trùng tên với 3.57 ở nguồn 1. |
| TG.TK.0003 | Giường BN không nằm ghép | DUPLICATE | → 2.22 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 2.22 ở nguồn 1. |
| XN.KH.0007 | Xét nghiệm Tổng phân tích nước tiểu không hợp lý | DUPLICATE | → 6.9 (MISSING_DATA) | Trùng tên với 6.9 ở nguồn 1. |
| TH.SC.0051 | Thuốc Rituximab thanh toán sai quy định TT20 | DUPLICATE | → 7.68 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 7.68 ở nguồn 1. |
| XN.TK.0009 | Xét nghiệm LDL nội suy | DUPLICATE | → 6.40 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.40 ở nguồn 1. |
| TH.SQ.0004 | Thuốc ngoài Danh mục BHYT | DUPLICATE | → 7.69 (PARTIAL) | Trùng tên với 7.69 ở nguồn 1. |
| TTH:TH.CC.0005 | Thanh toán thuốc cản quang ở BN không thực hiện DVKT được thanh toán thuốc cản quang ngoài | DUPLICATE | → 7.70 (MISSING_RULE) | Tên khác của 7.70. |
| DV.SQ.0008 | Thanh toán DVKT cận lâm sàng sai quy định về ký hợp đồng chuyền DVKT CLS | DUPLICATE | → 3.42 (MISSING_DATA) | Trùng tên với 3.42 ở nguồn 1. |
| TG.TK.0004 | Thanh toán tiền giường ở CS KCB có số giường thực kê cao hơn phê duyệt sai quy định | DUPLICATE | → 2.24 (PARTIAL) | Trùng tên với 2.24 ở nguồn 1. |
| DV.TK.0015 | Thở máy thống kê thừa so với thời gian ra, vào viện | DUPLICATE | → 3.43 (MISSING_RULE) | Trùng tên với 3.43 ở nguồn 1. |
| DV.AG.0003 | Truyền hóa chất tĩnh mạch ở bệnh nhân nội trú áp sai giá ngoại trú | DUPLICATE | → 3.44 (MISSING_RULE) | Trùng tên với 3.44 ở nguồn 1. |
| XN.SC.0018 | Xét nghiệm Pro-BNP | DUPLICATE | → 6.34 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.34 ở nguồn 1. |
| TH.SQ.0005 | Thuốc Trimetazidin | DUPLICATE | → 7.71 (MISSING_DATA) | Trùng tên với 7.71 ở nguồn 1. |
| DL.SQ.0011 | Nhân viên y tế KCB lao sai quy định | DUPLICATE | → 9.22 (MISSING_DATA) | Trùng tên với 9.22 ở nguồn 1. |
| TK.SQ.0005 | Tiền công khám áp sai giá | DUPLICATE | → 1.13 (PARTIAL) | Trùng tên với 1.13 ở nguồn 1. |
| DL.TK.0007 | NVYT thực hiện DVKT Đông y, PHCN vượt định mức thời gian | DUPLICATE | → 9.35 (MISSING_DATA) | Trùng tên với 9.35 ở nguồn 1. |
| DV.AG.0004 | DVKT sử dụng giá cũ cao hơn giá mới | DUPLICATE | → 3.45 (PARTIAL) | Trùng tên với 3.45 ở nguồn 1. |
| TK.KH.0002 | Thống kê thanh toán tiền khám ở BN không thực hiện khám bệnh | DUPLICATE | → 1.14 (PARTIAL) | Trùng tên với 1.14 ở nguồn 1. |
| TG.AG.0007 | Thanh toán ngày giường băng ca, giường gấp nguyên giá | DUPLICATE | → 2.25 (PARTIAL) | Trùng tên với 2.25 ở nguồn 1. |
| TH.SQ.0006 | Thuốc Covid thanh toán sai quy định | DUPLICATE | → 7.74 (MISSING_DATA) | Trùng tên với 7.74 ở nguồn 1. |
| TK.SQ.0006 | Tiền khám ở BN lĩnh thuốc theo hẹn (không khám bệnh) | DUPLICATE | → 1.15 (COVERED) | Trùng tên với 1.15 ở nguồn 1. |
| XN.SC.0019 | Xét nghiệm Troponin không phù hợp | DUPLICATE | → 6.30 (IMPLEMENTED_UNVERIFIED) | Trùng tên với 6.30 ở nguồn 1. |
| TG.KH.0012 | Giường YHCT ban ngày có thời gian thực hiện thủ thuật <04h | DUPLICATE | → 2.27 (PARTIAL) | Trùng tên với 2.27 ở nguồn 1. |

## Chi tiết C. Nguồn tinh78 (58 chuyên đề, xếp theo số tiền từ chối quý 3/2026)

| ID | Chuyên đề (mã TTĐT) | Tiền từ chối (đ) | Lớp | Quy tắc / trỏ về | Ghi chú |
|---|---|---:|---|---|---|
| T78:1 | Thực hiện thủ thuật YHCT_PHCN, DVKT không đủ thời gian theo quy định | 3,125,082,551 | DUPLICATE | → 9.28 (MISSING_DATA) | Thủ thuật YHCT/PHCN không đủ thời gian; cùng 9.28 (và 9.35). EXAM_REPEATED_SPECIALTY ở bản keyword là khớp sai. |
| T78:2 | Thanh toán  vượt giường phê duyệt trong giấy phép hoạt động | 1,976,303,973 | DUPLICATE | → 2.24 (PARTIAL) | Vượt giường phê duyệt trong giấy phép hoạt động. |
| T78:3 | Thời gian bắt đầu thực hiện DVKT Kết quả có trước Thời gian bắt đầu thực hiện DVKT | 551,604,632 | PARTIAL | `DQ_RESULT_BEFORE_ORDER`[-] | Chuyên đề so kết quả với thời gian BẮT ĐẦU THỰC HIỆN (exec_at/NGAY_TH_YL); rule so với NGAY_YL. |
| T78:4 | Thời gian của chi phí KCB không hợp lý Thời gian bắt đầu thực hiện DVKT sau Ngày ra viện | 438,931,780 | PARTIAL | `DQ_RESULT_AFTER_DISCHARGE`[-], `DQ_ORDER_OUTSIDE_STAY`[-] | Chuyên đề kiểm thời gian bắt đầu thực hiện sau ngày ra viện; hai rule kiểm NGAY_KQ và NGAY_YL, chưa kiểm exec_at. ADMIN_STAFF_SAME_TIME_MULTI_PATIENT (keyword) không phải rule này. |
| T78:5 | Thanh toán các thuốc chứa hoạt chất Omeprazol; Esomeprazol; Pantoprazol; Rabeprazol không đúng các t (TH72) | 271,811,172 | PARTIAL | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX`[-], `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION`[-] | TH72 gộp omeprazol/esomeprazol/pantoprazol/rabeprazol; chỉ định theo từng hoạt chất/đường dùng chưa tách (xem 7.24-7.29). |
| T78:6 | Chỉ định điều trị nội trú đối với bệnh nhẹ không hợp lý như Rối loạn chức năng tiền đình; Viêm họng | 191,183,870 | DUPLICATE | → 2.12 (NO_LEGAL_BASIS) | Chỉ định nội trú bệnh nhẹ. |
| T78:7 | Thanh toán thực hiện định lượng Pro-BNP trên bệnh nhân  không có các trường hợp chẩn đoán, theo dõi (KT243) | 175,592,215 | DUPLICATE | → 6.34 (IMPLEMENTED_UNVERIFIED) | KT243 Pro-BNP. |
| T78:8 | Người hành nghề KCB trong thời gian nằm điều trị nội trú, nghỉ ốm,nghỉ phép,nghỉ hưởng BHXH vẫn khám (AL001) | 94,443,302 | DUPLICATE | → 9.21 (PARTIAL) | AL001: người hành nghề nghỉ/nằm viện vẫn khám. |
| T78:9 | Thanh toán tiền khám bệnh đối với người bệnh ⏎ khám bệnh và vào điều trị nội trú tại khoa cấp cứu kh (KT223) | 88,509,314 | DUPLICATE | → 1.16 (IMPLEMENTED_UNVERIFIED) | KT223. |
| T78:10 | Bệnh nhân thực hiện nhiều DVKT cùng 1 thời điểm | 66,615,104 | DUPLICATE | → 9.27 (MISSING_RULE) | Bệnh nhân thực hiện nhiều DVKT cùng thời điểm. |
| T78:11 | Thanh toán DV Nội soi có sinh thiết (Nội soi thực quản dạ dày tá tràng, nội soi ổ bụng,...) nhưng kh (KT64) | 58,030,725 | DUPLICATE | → 3.50 (IMPLEMENTED_UNVERIFIED) | KT64. |
| T78:12 | Xét nghiệm HbA1C chỉ định không đúng quy định của Bộ Y tế (KT02_P1) | 56,120,925 | DUPLICATE | → 6.51 (PARTIAL) | KT02_P1. |
| T78:13 | Xét nghiệm HbA1C chỉ định không đúng khoảng cách quy định của Bộ Y tế (KT02_P2) | 46,764,300 | DUPLICATE | → 6.50 (PARTIAL) | KT02_P2. |
| T78:14 | Thanh toán thuốc hoạt chất Glucosamin không đúng các trường hợp quy định Phụ lục ⏎ I Thông tư số 20/ (TH20) | 45,260,302 | DUPLICATE | → 7.15 (IMPLEMENTED_UNVERIFIED) | TH20 Glucosamin. |
| T78:15 | Nhân viên y tế thực hiện nhiều DVKT cho nhiều bệnh nhân cùng 1 thời điểm | 35,134,078 | DUPLICATE | → 9.26 (IMPLEMENTED_UNVERIFIED) | NVYT nhiều DVKT cho nhiều bệnh nhân cùng thời điểm. |
| T78:16 | Thanh toán thuốc có chứa hoạt chất Acid amin + glucose + lipid, Acid amin + glucose ⏎ + lipid + điện (KT63) | 33,180,500 | DUPLICATE | → 7.33 (MISSING_DATA) | KT63 đạm 3 ngăn. |
| T78:17 | Thanh toán thuốc có hoạt chất Magnesi hydroxyd + nhôm hydroxyd + simethicon không đúng với tờ hướng (TH60) | 32,398,023 | DUPLICATE | → 7.49 (MISSING_DATA) | TH60 Mg-Al-simethicon. |
| T78:18 | Không thanh toán dịch vụ Điều trị tủy răng khi không chụp Xquang xác định hệ thống ống tủy (KT04) | 23,664,750 | DUPLICATE | → 4.1 (IMPLEMENTED_UNVERIFIED) | KT04. |
| T78:19 | Thuốc có hoạt chất Tenofovir alafenamide, không thuộc danh mục thanh toán BHYT tại ⏎ Thông tư số 20/ (TH107) | 22,413,504 | DUPLICATE | → 7.72 (MISSING_RULE) | TH107. |
| T78:20 | Thanh toán đối với các trường hợp người đến khám sức khỏe tại cơ sở khám chữa bệnh (KT240) | 21,068,108 | DUPLICATE | → 9.15 (IMPLEMENTED_UNVERIFIED) | KT240. |
| T78:21 | Thanh toán thuốc hoạt chất Galantamin (uống) không đúng các trường hợp quy định Phụ lục I Thông tư s (TH08) | 19,383,700 | DUPLICATE | → 7.20 (IMPLEMENTED_UNVERIFIED) | TH08. |
| T78:22 | Thanh toán thuốc hoạt chất Metformin không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đ (TH45) | 19,044,943 | DUPLICATE | → 7.45 (IMPLEMENTED_UNVERIFIED) | TH45. |
| T78:23 | Dịch vụ kỹ thuật vật lý trị liệu vượt quá số lượng quy định trong ngày điều trị (KT147) | 17,141,580 | DUPLICATE | → 3.101 (MISSING_RULE) | KT147. |
| T78:24 | Thanh toán thuốc Xatral (số đăng ký VN-14355-11, VN-5617-10) không đúng với tờ hướng dẫn sử dụng tro (TH04) | 16,092,290 | DUPLICATE | → 7.35 (IMPLEMENTED_UNVERIFIED) | TH04 Xatral. |
| T78:25 | Không thanh toán thêm dịch vụ Siêu âm khi đã thanh toán dịch vụ Chọc sinh thiết u, hạch dưới hướng d (KT95) | 14,832,246 | MISSING_RULE |  | Siêu âm không thanh toán thêm khi đã chọc sinh thiết u/hạch dưới hướng dẫn siêu âm (KT95): cặp dịch vụ, thực hiện được theo tên; chưa có rule; nguồn không ghi số văn bản. |
| T78:26 | Không thanh toán siêu âm ổ bụng khi đã thanh toán siêu âm hệ tiết niệu hoặc siêu âm tử cung phần phụ (KT217) | 14,529,870 | DUPLICATE | → 3.21 (IMPLEMENTED_UNVERIFIED) | KT217. |
| T78:27 | Thanh toán sai quy định các cặp thuốc có tương tác chống chỉ định | 12,907,254 | IMPLEMENTED_UNVERIFIED | `DRUG_SAFETY_PAIR`[-] | Dữ liệu cặp tương tác QĐ 5948 (bảng TTT_tuyệt_đối/TTT_tương_đối) cần đối chiếu từng cặp; căn cứ chưa đọc gốc. |
| T78:28 | Thanh toán thuốc Melanov-M, số đăng ký VN-20575-17 không đúng với tờ hướng dẫn sử dụng trong hồ sơ đ (TH77) | 7,604,560 | IMPLEMENTED_UNVERIFIED | `DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED`[-] | TH77 Melanov-M; HDSD chưa đối chiếu. |
| T78:29 | Thanh toán sai tỷ lệ đối với phẫu thuật thứ 2 trở đi trong cùng một lần phẫu thuật (KT08) | 6,341,650 | DUPLICATE | → 4.3 (IMPLEMENTED_UNVERIFIED) | KT08. |
| T78:30 | Thanh toán thuốc ginkgo biloba chỉ định không đúng các trường hợp quy định Phụ lục I Thông tư số 20/ (TH19) | 6,253,728 | DUPLICATE | → 7.11 (IMPLEMENTED_UNVERIFIED) | TH19. |
| T78:31 | Không thanh toán thêm dịch vụ "Chụp Động mạch vành" khi đã thanh toán dịch vụ "Nong và đặt stent độn (KT121) | 6,218,100 | PARTIAL | `DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION`[-], `DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING`[-] | KT121: chụp ĐMV khi đã nong/đặt stent; hai rule gần nhất ghép DSA hoặc hút huyết khối, chưa xác nhận cặp chụp ĐMV + nong/stent. |
| T78:32 | Thanh toán chi phí thuốc Tioga (VD-29197-18) không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký (TH90) | 5,871,604 | DUPLICATE | → 7.59 (IMPLEMENTED_UNVERIFIED) | TH90. |
| T78:33 | Thanh toán thuốc Diacerein cho bệnh nhân từ 65 tuổi trở lên hoặc không có thoái hóa khớp gối/khớp hô (TH21) | 4,627,323 | DUPLICATE | → 7.13 (IMPLEMENTED_UNVERIFIED) | TH21. |
| T78:34 | Thanh dịch vụ chạy thận nhân tạo, không thanh toán thêm thuốc chống đông hoạt chất ⏎ Enoxaparin (nat (KT102) | 4,162,467 | DUPLICATE | → 7.42 (IMPLEMENTED_UNVERIFIED) | KT102. |
| T78:35 | Thanh toán thuốc Caldihasan, Calcidvn, Abricotis… (mã chi phí 40.1033) không đúng với tờ hướng dẫn s (TH98) | 4,156,431 | DUPLICATE | → 7.66 (IMPLEMENTED_UNVERIFIED) | TH98. |
| T78:36 | Thanh toán thuốc Alphachymotrypsin chỉ định sử dụng không đúng các trường hợp quy định Phụ lục I Thô (TH32) | 4,143,766 | DUPLICATE | → 7.6 (IMPLEMENTED_UNVERIFIED) | TH32. |
| T78:37 | Thanh toán thuốc có hoạt chất Sylimarin (mã thuốc 40.751): thuốc Silygamma, Carsil 90mg, Fynkhepar k (TH65) | 4,016,765 | DUPLICATE | → 7.50 (IMPLEMENTED_UNVERIFIED) | TH65. |
| T78:38 | Thanh toán thuốc Neutrivit (VD-20671-14) và thuốc Savi 3b (VD-30494-18)  không đúng với tờ hướng dẫn (TH81) | 3,355,973 | DUPLICATE | → 7.5 (IMPLEMENTED_UNVERIFIED) | TH81. |
| T78:39 | Không thanh toán thêm xét nghiệm Vi khuẩn nhuộm soi khi đã thanh toán xét nghiệm Vi khuẩn nuôi cấy đ (KT01_4) | 3,079,300 | DUPLICATE | → 6.26 (IMPLEMENTED_UNVERIFIED) | KT01_4. |
| T78:40 | Thanh toán dịch vụ “Định lượng BNP” đối với bệnh nhân chẩn đoán, theo dõi suy tim trên người bệnh su (KT37) | 2,724,080 | DUPLICATE | → 6.33 (IMPLEMENTED_UNVERIFIED) | KT37. |
| T78:41 | Thanh toán hoạt chất Moxifloxacin không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đã đ (TH28) | 2,283,987 | DUPLICATE | → 7.37 (MISSING_DATA) | TH28. |
| T78:42 | Thanh toán thuốc Bidilucil không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc ⏎ đã được B (TH73) | 2,160,000 | MISSING_DATA |  | TH73 Bidilucil: HDSD chưa mã hóa, chưa có rule, không có dòng tương ứng ở nguồn 1. |
| T78:43 | Không thanh toán DVKT tiêm bắp, tiêm tĩnh mạch, truyền tĩnh mạch, tháo bột, cắt chỉ, thay băng trong (KT144) | 1,595,680 | MISSING_RULE |  | KT144: không thanh toán DVKT tiêm/truyền/tháo bột/cắt chỉ/thay băng khi nằm trong cơ cấu thủ thuật/phẫu thuật: cặp dịch vụ, thực hiện được theo tên; chưa có rule; nguồn không ghi số văn bản. |
| T78:44 | Thanh toán hoạt chất Famotidine không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đã đượ (TH34) | 1,183,357 | DUPLICATE | → 7.30 (MISSING_DATA) | TH34. |
| T78:45 | Thanh toán Cao toàn phần không xà phòng hóa quả bơ, Cao toàn phần không xà phòng hóa dầu đậu nành ch (TH51) | 964,800 | DUPLICATE | → 7.46 (MISSING_DATA) | TH51. |
| T78:46 | Chỉ định dịch vụ Nội soi thực quản, dạ dày, tá tràng đối với bệnh nhân chẩn đoán suy tim (KT84) | 915,140 | DUPLICATE | → 3.48 (MISSING_RULE) | KT84. |
| T78:47 | Thanh toán thuốc chứa hoạt chất Peptid không đúng các trường hợp quy định Phụ lục I Thông tư số 20/2 (TH01) | 693,000 | DUPLICATE | → 7.10 (IMPLEMENTED_UNVERIFIED) | TH01. |
| T78:48 | Thanh toán thuốc Aminoleban không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ⏎ ký thuốc đã được (TH62) | 644,800 | DUPLICATE | → 7.48 (IMPLEMENTED_UNVERIFIED) | TH62. |
| T78:49 | Thanh toán theo mức giá “Chụp cắt lớp vi tính có thuốc cản quang” khi không sử dụng thuốc cản quang (KT183) | 566,500 | DUPLICATE | → 5.32 (IMPLEMENTED_UNVERIFIED) | KT183. |
| T78:50 | Không thanh toán thêm nội soi thực quản - dạ dày - tá tràng khi đã thanh toán dịch vụ nội soi can th (KT01_18) | 442,400 | DUPLICATE | → 3.49 (IMPLEMENTED_UNVERIFIED) | KT01_18. |
| T78:51 | Thanh toán dịch vụ “Hút đờm qua ống nội khí quản/canuyn mở khí quản bằng ống thông kín (có thở máy)” (KT166) | 431,045 | DUPLICATE | → 3.35 (IMPLEMENTED_UNVERIFIED) | KT166. |
| T78:52 | Thanh toán Oxy khi thanh toán đồng thời với ⏎ kỹ thuật thở máy (KT219) | 374,248 | DUPLICATE | → 7.38 (IMPLEMENTED_UNVERIFIED) | KT219. |
| T78:53 | Thanh toán thuốc chứa hoạt chất Lysin+Vitamin+ Khoáng chất không đúng các trường hợp quy định Phụ lụ (TH84) | 315,000 | DUPLICATE | → 7.53 (MISSING_DATA) | TH84. |
| T78:54 | Thanh toán dịch vụ “Bơm thông lệ đạo” đối với người bệnh không có bệnh chít hẹp điểm lệ, tắc lệ quản (KT25) | 276,700 | DUPLICATE | → 4.2 (MISSING_RULE) | KT25. |
| T78:55 | Thanh toán thuốc hoạt chất Levofloxacin không đúng tờ hướng dẫn sử dụng về chống chỉ định trong hồ s (TH42) | 261,781 | DUPLICATE | → 7.43 (PARTIAL) | TH42. |
| T78:56 | Thanh toán các DVKT phục hồi chức năng đối với các trường hợp chống chỉ định cho người bệnh có khối (KT79) | 251,440 | DUPLICATE | → 3.97 (MISSING_RULE) | KT79. |
| T78:57 | Thanh toán thuốc chứa hoạt chất Vinpocetin (đường uống, tiêm) không đúng các trường hợp quy định Phụ (TH14) | 210,000 | DUPLICATE | → 7.21 (IMPLEMENTED_UNVERIFIED) | TH14. |
| T78:58 | Thanh toán thuốc chứa hoạt chất Piracetam không đúng các trường hợp quy định Phụ lục ⏎ I Thông tư số (TH48) | 159,000 | DUPLICATE | → 7.18 (IMPLEMENTED_UNVERIFIED) | TH48. |

## Chi tiết D. Nguồn thuoc2024 (7 sheet)

| ID | Chuyên đề | Lớp | Quy tắc đã đọc và khớp | Ghi chú khoảng trống |
|---|---|---|---|---|
| TH24:TÂN_DƯỢC | Sheet TÂN_DƯỢC | OUT_OF_SCOPE |  | Danh mục thuốc/giá thầu của một bệnh viện: dữ liệu cấu hình theo tổ chức, không phải chuyên đề. |
| TH24:Sheet2 | Sheet Sheet2 | MISSING_DATA |  | Phụ lục 01 TT 20/2022 (thuốc, đường dùng, hạng) chưa nạp thành danh mục tham chiếu; REF_DRUG_WRONG_GRADE/REF_DRUG_GRADE_CONDITION trả thiếu tham chiếu. |
| TH24:TTT_tuyệt_đối | Sheet TTT_tuyệt_đối | IMPLEMENTED_UNVERIFIED | `DRUG_SAFETY_PAIR`[-] | 54 cặp QĐ 5948: cần đối chiếu từng cặp với dữ liệu bhyt-drug-interaction-data; chưa đối chiếu. |
| TH24:TTT_tương_đối | Sheet TTT_tương_đối | IMPLEMENTED_UNVERIFIED | `DRUG_SAFETY_PAIR`[-] | 12 cặp tương đối (mức MEDIUM); cần đối chiếu từng cặp. |
| TH24:TPĐD | Sheet TPĐD | OUT_OF_SCOPE |  | Phụ lục phân bổ gói thầu của một Sở Y tế: dữ liệu thầu, không phải quy tắc. |
| TH24:CĐ_Thuốc | Sheet CĐ_Thuốc | PARTIAL | `DRUG_DOSE_OVER_LABEL_MAX`[-] | Rule chỉ phủ 4 hoạt chất (Amlodipin, Meloxicam, Saxagliptin theo ngày; Azithromycin theo đợt); các mã TH_TP* còn lại cần cột liều/hàm lượng chưa parse. |
| TH24:Kangatang | Sheet Kangatang | OUT_OF_SCOPE |  | Sheet rỗng. |

## Ghi chú về nguồn dữ liệu và việc làm tiếp

- Phần lớn chuyên đề lâm sàng (chỉ định MRI/CT/xét nghiệm đặc biệt) xếp MISSING_DATA vì điều kiện cần kết quả/triệu chứng lâm sàng không có trong XML1-XML4; chỉ ICD không đủ để quyết định.
- Các chuyên đề cặp DVKT (`DVKT_PAIR_*`) và xét nghiệm cặp (`LAB_PAIR_*`) đã có quy tắc nhưng chưa có căn cứ trong `bhyt-rule-legal.ts`: tất cả ở IMPLEMENTED_UNVERIFIED. Đọc gốc các quyết định quy trình kỹ thuật (QĐ 25/2014, 196/2014, 200/2014, 4491/2016, 3983/2014...) là việc cần làm để nâng lên COVERED.
- Chuyên đề theo HDSD thuốc: không có văn bản HDSD trong repo; các quy tắc `DRUG_INDIC_*`/`DRUG_CONTRA_*` chỉ có thể đạt IMPLEMENTED_UNVERIFIED cho đến khi nạp HDSD/TT 20/2022 PL I bản đầy đủ.
- Các dòng nguồn bị cắt cụt/lệch (3.28, 6.7, 6.44, 6.56, 8.5, 9.24, 2.28, 3.66, 3.68, 3.95) cần đọc lại nguồn Drive trước khi kết luận.
