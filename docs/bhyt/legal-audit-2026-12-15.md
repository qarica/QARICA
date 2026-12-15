# Kiểm toán pháp lý BHYT — 15/12/2026

Phạm vi: 321 mã dự kiến sau hiệu chỉnh kiểm kê tĩnh; phải xác nhận bằng test danh mục runtime. Không đánh dấu VERIFIED toàn diện chỉ vì tìm thấy văn bản. Không thay đổi logic hoặc quyền lợi từ báo cáo này.

| Mã / nhóm | Nguồn đã đối chiếu | Kết luận | Trạng thái |
|---|---|---|---|
| DRUG_SAFETY_PAIR | QĐ 5948/QĐ-BYT 30/12/2021, phần 3.1–3.2, Bảng 3.1 và 3.2 | Căn cứ cảnh báo chuyên môn, không tự động xuất toán; hoạt chất phối hợp, đường toàn thân, đường dùng đặc thù và ngoại lệ lâm sàng cần được đối chiếu. | PARTIAL: xác minh mục đích và cấu trúc, chưa đối chiếu từng STT, đường dùng và toàn bộ hiệu lực hiện hành |
| PRICE_ABOVE_NQ | NĐ 188/2025/NĐ-CP, Điều 39 dẫn chiếu Điều 47 khoản 2 | Giá áp dụng cho tư nhân cần đối chiếu danh mục, cơ sở so sánh và kỳ hiệu lực. Không đồng nhất giá viện với giá BHYT. | PARTIAL: đã xác định căn cứ chung, chưa kiểm chứng bản ký và từng mã giá địa phương |
| DRUG_INDIC_*, DRUG_CONTRA_*, REF_DRUG_GRADE_CONDITION và các quy tắc thanh toán thuốc liên quan | TT 37/2024/TT-BYT Điều 20; TT 20/2022/TT-BYT | Điều 3–6 TT20 hết hiệu lực từ 01/01/2025; Điều 7 TT37 có điều kiện chuyển tiếp gắn với danh mục mới. Phải kiểm tra văn bản thay thế theo ngày phát sinh trước khi dùng điều kiện thanh toán. | PARTIAL ở cấp nhóm nguồn; chưa xác minh từng hoạt chất, từng quy tắc hay tình trạng thay thế đến ngày 15/12/2026 |
| Các quy tắc khác | Chưa kiểm tra văn bản gốc trong lượt này | Không nâng trạng thái nghiệm thu | PENDING |

## Nguồn kiểm tra
- QĐ 5948, bản PDF đăng trên cổng thông tin y tế: https://storage-vnportal.vnpt.vn/bte-khdn/4336/vanban/quyet-dinh-5948-qd-byt.pdf ; mục 3.1–3.2. Đã truy xuất văn bản, screenshot PDF lỗi truy cập.
- NĐ 188: https://vanban.chinhphu.vn/default.aspx?classid=1&docid=214515&pageid=27160&typegroupid=4 ; trang chỉ mục tìm được nhưng mở trực tiếp lỗi. Đối chiếu Điều 39 qua https://vanban.org/van-ban/nghi-dinh-188-2025-nd-cp-luat-bao-hiem-y-te/dieu-39 (nguồn thứ cấp).
- TT37: https://vbpl.moj.gov.vn/boyte/Pages/vbpq-thuoctinh.aspx?ItemID=171713&Keyword= ; ngày hiệu lực 01/01/2025. Bản PDF chính phủ https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/37-byt.pdf ; Điều 20, trang 16, kết quả trích xuất tìm kiếm.
- Báo cáo tổng kết TT20/TT37 ngày 06/01/2026: https://adminmoh.moh.gov.vn/documents/20182/212437/2348.%20Bao%20cao%20tong%20ket%20thi%20hanh%20TT20%2C%20TT%2037_06.01.2026.signed.pdf/8140625b-f964-4c97-9d5d-d23762543ae0 ; báo cáo và dự thảo không phải quy định thay thế đã ban hành.

## Cổng nghiệm thu từng mã
Văn bản gốc; điều khoản/trang/STT; hiệu lực tại ngày dịch vụ; điều kiện và ngoại lệ; dữ liệu cần có; kiểm thử dương/âm/thiếu dữ liệu; căn cứ tính tiền riêng. Nếu thiếu một điều kiện, giữ trạng thái chưa nghiệm thu toàn diện. Không kết luận đã xác minh 321/321.

## Đợt 2 — Tiền giường và công khám
Nguồn: TT39/2024/TT-BYT, Điều 1 khoản 4 bổ sung Điều 4a–4d TT35/2016, hiệu lực 01/01/2025; xem PDF trên cổng Chính phủ https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt.pdf, đã đọc ảnh trang 4–5. Trang toàn văn VBPL không mở được trực tiếp. Chưa xác minh đầy đủ lịch sử sửa đổi đến 15/12/2026 hoặc bản ký; Điều 3 có chuyển tiếp theo ngày vào viện. Trạng thái dưới đây là kiểm toán nội dung từng mã, không phải nghiệm thu toàn diện.

| Mã | Căn cứ | Kết quả / việc cần làm |
|---|---|---|
| BED_SHORT_STAY | 4c.1c,d | PARTIAL: ngưỡng 4 giờ và 24 giờ đúng hướng; kiểm tra loại giường, thời điểm vào ra thực tế, hiệu lực, dữ liệu đầy đủ và tiền theo dòng. |
| BED_STATISTICAL_EXCESS | 4c.1a,b,c,d | PARTIAL: công thức đúng hướng; mã KET_QUA_DTRI/MA_LOAI_RV không tự chứng minh đủ ngoại lệ cộng một ngày; kiểm thử chuyển viện sau cấp cứu, dữ liệu thiếu và trước hiệu lực. |
| BED_EARLY_DISCHARGE | Chưa có căn cứ trực tiếp cho mốc 09:00 | PENDING: giữ cảnh báo đối chiếu không tiền, không coi mốc giờ là vi phạm độc lập. |
| BED_MULTI_DEPT_DAY_OVER | 4c.2 | PARTIAL: 2 khoa mỗi khoa nửa ngày; từ 3 khoa lấy trung bình hai mức cao/thấp trong các khoa có thời gian điều trị trên 4 giờ. Kiểm tra đủ thời điểm chuyển khoa. |
| BED_SURGICAL_PRICE_OVER_10_DAYS | 4c.3 | PARTIAL: từ ngày 11 áp giá nội khoa tương ứng; phải tính cả thời gian tại cơ sở chuyển đi và xác nhận ngày phẫu thuật. |
| BED_SHARED_UNDERPAID_RATIO | 4c.4b | PARTIAL: tỷ lệ 1/2 và 1/3; quy định nói cùng thời điểm, phải đối chiếu thêm hướng dẫn BHXH về khoảng trùng <=4 giờ, không tự coi hướng dẫn địa phương là quy định toàn quốc. |
| EXAM_IN_INPATIENT_WARD | 4b.1–2 | PARTIAL: phân biệt có đăng ký khám tại khoa khám bệnh; không suy diễn từ tên khoa lâm sàng. |
| EXAM_EMERGENCY_ADMIT | 4c.1c,d | PARTIAL: cấp cứu <=4 giờ có thể thanh toán tiền khám; không tự giảm trừ vì có giường cấp cứu. |
| EXAM_SECOND_SPECIALTY_FULL_PRICE | 4b.3–4 | PARTIAL: áp cùng lần đến khám, ngoại lệ cấp cứu là lượt mới. |
| EXAM_VISIT_RATIO_SCALE | 4b.3–4 | PARTIAL: cần đối chiếu chuẩn TYLE_TT_DV, không mặc định mọi dòng trong một MA_LK là cùng lần đến khám. |
| EXAM_OVER_CAPACITY | 4b.5 | PARTIAL: nhóm theo bác sĩ chỉ là chỉ báo; giữ không tiền nếu thiếu bàn khám/thời gian làm việc. |
| ADMIN_EXAM_OVER_65_PER_DESK | 4b.5 | GAP P0: đang lấy 65 cố định theo mã nhân sự và tính nửa tiền dòng; thiếu định danh bàn, giờ hoạt động (10 giờ ví dụ 81 lượt), lịch sử vượt 3 tháng liên tiếp và tỷ lệ đã thanh toán. Yêu cầu chuyển thành cảnh báo không tiền đến khi đủ dữ liệu. |

Không đổi logic trong đợt tài liệu này; cần PR sửa và kiểm thử riêng trước nghiệm thu. Không suy rộng kết quả 12 mã sang toàn bộ 321 mã.

## Đợt 3 — PTTT và CĐHA
Nguồn: TT39/2024/TT-BYT (https://vanban.chinhphu.vn/?classid=0&docid=211771&pageid=27160); trang chính phủ lỗi khi mở, đối chiếu toàn văn VBHN 17/VBHN-BYT 2024 tại https://thuvienphapluat.vn/van-ban/Bao-hiem/Van-ban-hop-nhat-17-VBHN-BYT-2024-Thong-tu-dieu-kien-thanh-toan-dich-vu-ky-thuat-y-te-bao-hiem-638186.aspx, Điều 4d và danh mục điều kiện thanh toán. Chưa xác nhận toàn bộ văn bản sửa đổi tới 15/12/2026.

| Mã | Điều khoản | Phát hiện và trạng thái |
|---|---|---|
| PTTT_MULTI_PROCEDURE_RATIO | Điều 4d khoản 2 | PARTIAL: chỉ áp dụng cùng một lần phẫu thuật; kỹ thuật ngoài quy trình cùng kíp 50%, thay kíp hoặc thủ thuật phát sinh 80%. Ngày y lệnh không chứng minh cùng lần mổ. |
| DVKT_PAIR_ENTROPION_WITH_ANESTHESIA | Điều 4d khoản 11 | GAP P0: chuyên khoa Mắt được thanh toán gây mê riêng theo giá được duyệt nếu có thực hiện; không được tự động loại toàn bộ gây mê khi có phẫu thuật quặm. |
| DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER | Danh mục điều kiện, mục 1 lọc máu cấp cứu | PARTIAL: có đặt catheter thanh toán giá thận nhân tạo cấp cứu; không đặt do có AVF trừ 130.000 đồng theo bản đối chiếu; cần xác minh cùng lần, hiệu lực mức giá và hồ sơ thực tế. |
| DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | Danh mục điều kiện mục 109 | PARTIAL: quy định cùng thời điểm chỉ định, không đồng nhất cùng ngày. |
| DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR | Danh mục điều kiện mục 108 | PARTIAL: khâu thành âm đạo/tầng sinh môn trong cuộc đẻ không tính riêng; phẫu thuật độc lập sau đẻ cần xác minh. |
| CDHA_CT64_MULTI_PER_DAY | Danh mục điều kiện mục 4 (CT 64–128 dãy) | PARTIAL: giới hạn theo giá CT toàn thân khi chụp từ hai vị trí thuộc nhóm chỉ định tương ứng; không tự đồng nhất mọi lần chụp cùng ngày, cần mã giá và vị trí. |
| DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS | Điều 4d khoản 1–2 | PARTIAL: phân biệt công đoạn đã tính giá và kỹ thuật phát sinh ngoài quy trình. Chưa đối chiếu quy trình cụ thể. |
| DVKT_PAIR_NERVE_HARVEST_WITH_NERVE_GRAFT | Điều 4d khoản 1–2 | PARTIAL: tương tự lấy mạch; cần tường trình và quy trình gốc. |

Các cặp còn lại gắn nhãn chuyên đề chung, các khoảng 90 ngày siêu âm/điện tim, 730 ngày DEXA, 365 ngày PET/CT, ba cặp X-quang hai tư thế: chưa có căn cứ trực tiếp được xác minh trong lượt này. Không nâng VERIFIED. Ưu tiên sửa quy tắc quặm/gây mê và rà mọi cặp đang tính tiền từ tên dịch vụ cùng ngày. Không thay đổi dữ liệu Production.

## Đợt 4 — VTYT, giới hạn 45 tháng và giá thầu
Nguồn chính thức: TT24/2025/TT-BYT https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/24-byt.pdf (đã đọc ảnh trang 2 và 5, trích xuất Điều 2–3 và Phụ lục); NĐ161/2026/NĐ-CP https://vanban.chinhphu.vn/?docid=218107&pageid=27160&typegroupid=4 và https://baochinhphu.vn/chinh-thuc-tang-luong-co-so-len-2530000-dong-thang-tu-01-7-2026-102260516214238878.htm; NĐ188 Điều 49 và CV6872/BYT-BH 07/10/2025, đối chiếu nội dung qua https://thuvienphapluat.vn/cong-van/Bao-hiem/Cong-van-6872-BYT-BH-2025-huong-dan-to-chuc-thuc-hien-Nghi-dinh-188-2025-ND-CP-675763.aspx. Chưa xác minh toàn bộ văn bản sửa đổi đến 15/12/2026, hồ sơ mua sắm thực tế HĐIII và bản ký NĐ188.

| Mã | Căn cứ / kết quả |
|---|---|
| VTYT_TOTAL_OVER_45_SALARY | PARTIAL: TT24 Điều 1 khoản 3a; trần mỗi lần DVKT, không theo ngày/ca. Chỉ ngoại lệ thiết bị có TỶ LỆ thanh toán tại cột 5, không đồng nhất với mức tiền tối đa riêng. Giá trị thông thường 105,3 triệu trước 01/07/2026, 113,85 triệu từ 01/07/2026; xét mức hưởng và 5 năm liên tục, mức cùng chi trả. Logic hiện tại cảnh báo không tiền; cần sửa diễn giải, kiểm tra bảng lương theo ngày, liên kết lần DVKT. |
| VTYT_STENT_MULTI_PAYMENT | GAP P0: TT24 Điều 1 khoản 3b; stent 1 + thiết bị khác áp trần; stent 2–4 có phần bổ sung riêng (1/2 tối đa 18 triệu; 1/3 tối đa 12 triệu mỗi stent 3–4); stent 5 trở đi không thanh toán trong cùng lần. Code đang gom theo ca, dùng giá dòng và tính tiền; chưa chứng minh cùng lần, thứ tự, giá mua hoặc tiền quỹ đã đề nghị. Chuyển cảnh báo không tiền nếu thiếu. |
| VTYT_IOL_OVER_PRICE_CAP | PARTIAL: TT24 Điều 1 khoản 6a, PL01 STT153 N06.03.010: 3 triệu/cái. Phân biệt giá BV với giá đề nghị quỹ. Điều 3 chuyển tiếp nội trú/ban ngày ra viện từ 01/09/2025. |
| VTYT_TENDER_EXPIRED_AT_ORDER | PARTIAL: NĐ188 Điều 49, CV6872; kiểm tra cơ chế mua sắm, thời điểm thanh toán theo hướng dẫn, hợp đồng, gia hạn và nguồn giá; ngày y lệnh ngoài một dòng thầu chỉ là cảnh báo. |
| VTYT_OVER_DON_GIA_BH | PARTIAL: đối chiếu cùng hàng, hãng, xuất xứ, tiêu chí kỹ thuật và hiệu lực, không đồng nhất đơn giá BV với BH. |
| VTYT_OVERLAP_TENDER_MULTI_PRICE | PARTIAL: cần xác định đúng lô/gói/mã hiệu, không chọn giá thấp nhất của danh mục nội bộ tùy tiện. |
| VTYT_DVKT_LINK_MISMATCH | PARTIAL: danh mục liên kết nội bộ là nguồn đối chiếu, không tự chứng minh vi phạm pháp luật. |
| REF_VTYT_NOT_IN_CATALOG | PARTIAL: TT24 Điều 1 khoản 2 sửa Điều 2 khoản 3 TT04, danh mục gửi BHXH theo PL03 nếu tư nhân không chọn Luật Đấu thầu; thiếu dữ liệu nạp không đồng nghĩa không có trong danh mục chính thức. |
| REF_VTYT_PAY_SEPARATELY | PARTIAL: TT24 Điều 2 khoản 2 bãi bỏ cụm Không thanh toán riêng ở cột Ghi chú PL01 từ 01/09/2025; vẫn phải xét cơ cấu giá dịch vụ thực tế. |
| REF_VTYT_NO_PROCEDURE | PENDING: chưa có căn cứ trực tiếp cho mọi VTYT, không mặc nhiên đòi PTTT cho mọi vật tư. |
| REF_VTYT_OVER_LIMIT | PENDING: định mức nội bộ không tự động là điều kiện BHYT; cần từng mã và nguồn. |

Không sửa logic ở đợt tài liệu này; không đánh dấu VERIFIED toàn diện. Cần xác nhận phương thức mua sắm HĐIII, danh mục đã gửi BHXH, giá mua/giá BH và bằng chứng từng lần DVKT trước nghiệm thu.


## Đợt 5 — Giới hạn kê đơn ngoại trú

Nguồn chính thức đã mở ngày 15/12/2026: TT26/2025/TT-BYT https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/26-byt.pdf (trang 4–6, ảnh trang 4 và 6 đọc được, ảnh trang 5 lỗi nhưng trích xuất nội dung đọc được); hiệu lực 01/07/2025 theo https://vanban.chinhphu.vn/?classid=1&docid=214386&pageid=27160&typegroupid=6. TT55/2025/TT-BYT https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/55-byt.pdf (ảnh trang 6–7 đã đối chiếu); hiệu lực 01/03/2026 theo https://vanban.chinhphu.vn/?classid=0&docid=216450&pageid=27160.

| Mã / trường hợp | Căn cứ | Kết quả |
|---|---|---|
| ADMIN_DRUG_DAYS_OVER_LIMIT | TT26 Điều 6 khoản 8 | PARTIAL: ngưỡng 30/90 ngày, phụ thuộc Phụ lục VII và lâm sàng; chưa kiểm kê toàn bộ ICD. |
| Thuốc gây nghiện | TT26 Điều 7.2, Điều 8.1 | GAP: cấp tính 7 ngày; giảm đau ung thư 30 ngày chia 3 đợt tối đa 10 ngày/đợt. Cần nhóm thuốc và hồ sơ chỉ định. |
| Hướng thần, tiền chất | TT26 Điều 9.2–3 | GAP: cấp tính 10 ngày, điều trị dài ngày 30 ngày; không dùng ICD mạn tính để tự cho phép 90 ngày. |
| Thuốc thang | TT55 Điều 8.7a | PARTIAL: 30 ngày hoặc theo hướng dẫn có thẩm quyền; cấp tính hoặc chứa vị thuốc từ dược liệu độc 5 ngày. |
| Thuốc cổ truyền dạng bào chế, thuốc dược liệu | TT55 Điều 8.7a | PARTIAL: tối đa 90 ngày theo lâm sàng. |

Commit 401d36d92b471efa6c132fcd15ebdce3b71f640e đã chuyển cảnh báo ADMIN_DRUG_DAYS_OVER_LIMIT sang không tiền và mức LOW; chưa xác minh CI/manifest. Không đồng nhất giới hạn chuyên môn với căn cứ giảm trừ BHYT. Cần phân loại thuốc theo danh mục chính thức, ngày kê đơn và quy định từng thời kỳ (TT44/2018 trước TT55), kiểm kê toàn bộ Phụ lục VII, kiểm tra ngoại lệ và test biên. Chưa kiểm chứng bản CV9229/BYT-BH trong lượt này, chưa xác nhận đầy đủ sửa đổi đến 15/12/2026. Không nâng VERIFIED, không thay đổi Production.

### Đối chiếu bổ sung Phụ lục VII — STT 169–252
Ảnh trang 24–26 PDF TT26 trên Cổng Chính phủ (https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/26-byt.pdf) đã đối chiếu với LONG_RX_ICD_PREFIXES trong src/lib/bhyt-admin-rules.ts: 84 mục cuối có mã tương ứng hoặc mã nhóm bao hàm trong danh sách tĩnh. M35.0 và M75.0 có thêm mục nhóm M35 và M75 tại STT 220 và 229; L41.0/.1/.3/.4/.5/.8 nằm trong L41 tại STT 174. Không thay đổi danh sách ở đoạn này. STT 250–251 giữ nguyên Z69.64/Z69.65 theo ảnh văn bản, không tự sửa theo suy đoán ICD. Chưa xác nhận hàm icdMatches ở runtime, điều kiện lâm sàng, các mục 1–168 đầy đủ hoặc lịch sử sửa đổi. Trạng thái PARTIAL.

### Đối chiếu bổ sung Phụ lục VII — STT 1–168
Nguồn: ảnh PDF TT26 tại https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/26-byt.pdf, trang 18–23 (STT 1–168) và trang 26 (STT 252). Đối chiếu tĩnh với LONG_RX_ICD_PREFIXES và LONG_RX_EXCLUDE: 166 mục có mã in trong bảng đều có mã tương ứng hoặc mã nhóm bao hàm; STT 97 (Neuroblastomas) và 138 (nôn chu kỳ) để trống cột ICD, không tự gán mã. Kết hợp lượt trước: 252 mục đã đọc đối chiếu tĩnh, 250 mục có mã tương ứng, 2 mục không có mã in. Chưa phải xác minh đầy đủ điều kiện lâm sàng hoặc độ chính xác runtime.

- STT 39 ghi G70 nên giữ G70 dù STT 80 ghi G70.0; STT 252 ghi Z94 nên giữ Z94 dù STT 118 ghi Z94.7. E26.8 và E27.1 cũng được nhóm E26/E27 bao hàm. Không thu hẹp các nhóm trái với văn bản.
- STT 30: 10 ngoại lệ E10.0/E10.1 đến E14.0/E14.1 có trong LONG_RX_EXCLUDE.
- STT 67–68: F70–F79, F80–F89 được biểu diễn bằng F7/F8. icdMatches trong bhyt-review-engine.ts dùng startsWith cho pattern thường, chuẩn hóa mã không dấu chấm nhưng không kiểm tra định dạng; isLongRxIcd có thể nhận chuỗi sai định dạng như F7 hoặc F70XYZ. Cần test và kiểm tra định dạng cục bộ trước khi thay đổi; không sửa hàm dùng chung tùy tiện.
- STT 4 và các mục có tên bệnh cụ thể: mã ICD chỉ là chỉ báo; không chứng minh phân nhóm lâm sàng, chỉ định thuốc hoặc mức ổn định. Hai mục không mã cần dữ liệu chẩn đoán để rà soát thủ công.
- Không thay đổi danh mục hay logic trong commit tài liệu này; chưa chạy test/CI, chưa xác nhận bản ký và lịch sử sửa đổi. Giữ PARTIAL, không kết luận xuất toán.


## Đợt 6 — Điều kiện thanh toán từng hoạt chất
Nguồn: chỉ mục chính thức 15/VBHN-BYT https://vanban.chinhphu.vn/?classid=2629&docid=212091&pageid=27160 và TT37 https://vanban.chinhphu.vn/?docid=211770&pageid=27160; đối chiếu trích đoạn danh mục tại https://thuvienphapluat.vn/van-ban/The-thao-Y-te/Thong-tu-20-2022-TT-BYT-danh-muc-thanh-toan-thuoc-hoa-duoc-duoc-huong-bao-hiem-y-te-548898.aspx và https://thuvienphapluat.vn/van-ban/Bao-hiem/Van-ban-hop-nhat-15-VBHN-BYT-2024-Thong-tu-dieu-kien-thanh-toan-sinh-pham-huong-bao-hiem-y-te-636108.aspx. Mở toàn văn nguồn thứ cấp lỗi; chỉ xác nhận trích đoạn, chưa đọc ảnh bản ký. Dự thảo danh mục 2026 không phải căn cứ có hiệu lực; chưa tìm thấy văn bản thay thế chính thức trong lượt tìm kiếm, không kết luận chắc chắn chưa ban hành.

| ID điều kiện trong bhyt-lab-drug-rules.ts | STT PL I | Kết quả |
|---|---|---|
| FENTANYL_PATCH_NOT_CANCER | 40 | PARTIAL: điều kiện giảm đau ung thư cho dạng dán, không suy sang dạng tiêm STT 7. Cần xác định đường dùng, chỉ định thực tế. |
| GLUCOSAMINE_NOT_KNEE_OA | 80 | PARTIAL: đường uống, thoái hóa khớp gối nhẹ/trung bình. M17 chưa chứng minh mức độ; regex tên chưa chứng minh đường dùng. |
| RITUXIMAB_NOT_NHL | 400 | PARTIAL: dạng tiêm, u lympho không Hodgkin tế bào B CD20 dương tính; ICD C82/C83/C85 không chứng minh mô bệnh học hay CD20. |
| ABIRATERONE_NOT_PROSTATE_CA | 403 | PARTIAL: abiraterone acetate uống, ung thư tiền liệt tuyến sau thất bại nội tiết hoặc hóa trị, tỷ lệ 30%; C61 không đủ xác nhận điều kiện hoặc số tiền. |

Không thay đổi logic trong lượt này. Tiếp theo xác minh bản ký, hiệu lực theo ngày dịch vụ, ngoại lệ TT37 và các hoạt chất còn lại; kiểm tra code thực thi, dữ liệu đường dùng, tỷ lệ thanh toán và tiền quỹ thực tế trước mọi tính tiền. Không nâng VERIFIED.


### Đợt 6b — Đối chiếu nhóm Galantamin
Nguồn đối chiếu toàn văn dạng HTML thứ cấp TT20: https://www.atld.vn/law/1921/content (PL I STT 93, 170, 593, 907, 945, 949, 950; chưa đọc bản ký). Đối chiếu thêm QĐ134/QĐ-BYT năm 2026 tại https://thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Quyet-dinh-134-QD-BYT-2026-Danh-muc-Van-ban-quy-pham-phap-luat-het-hieu-luc-toan-bo-2025-689708.aspx và báo cáo tổng kết Bộ Y tế ngày 06/01/2026 đã dẫn ở đợt 1: Điều 3–6 TT20 hết hiệu lực từ 01/01/2025; Điều 7 TT37 chưa áp dụng đến khi danh mục thay thế được ban hành. Không suy rằng toàn bộ TT20 hết hiệu lực. Chưa xác nhận lịch sử văn bản đến 15/12/2026.

| ID | STT | Kết quả |
|---|---|---|
| GALANTAMINE_INJ_OUT_OF_SCOPE | 945 | PARTIAL: nội trú là điều kiện của bệnh thần kinh ngoại vi liên quan rối loạn vận động; các chỉ định khác cần đối chiếu riêng, không suy từ ICD đơn độc. |
| GALANTAMINE_ORAL_NOT_ALZHEIMER | 945 | PARTIAL: uống, Alzheimer nhẹ–trung bình, ICD không đủ xác định mức độ. |
| ZOLEDRONIC_OUT_OF_SCOPE | 93 | PARTIAL: tiêm, di căn xương hoặc loãng xương với điều kiện cơ sở riêng; không coi tăng calci máu ác tính theo HDSD là điều kiện thanh toán đã xác minh tại cột ghi chú; kiểm tra ngoại lệ TT37. |
| ALENDRONATE_NOT_OSTEOPOROSIS | 82 | PENDING: cần đọc trực tiếp mục 82 và quy định cơ sở; không suy từ mục 83 phối hợp vitamin D3. |
| AMOXICILLIN_SULBACTAM_INJ | 170 | GAP: điều kiện viêm tai giữa hoặc viêm phổi cộng đồng chỉ cho tiêm; code thiếu route; không áp cho ampicilin+sulbactam STT172 hoặc sultamicillin STT210. |
| NIMODIPINE_NOT_SAH | 593 | PARTIAL: tiêm/uống, xuất huyết màng não do phình mạch hoặc chấn thương; I67.1 không đủ chứng minh xuất huyết. |
| PIRACETAM_INJ_NOT_MYOCLONUS | 949 | GAP: giới hạn chỉ định áp cho tiêm; regex suy từ tên/hàm lượng có nguy cơ nhầm đường dùng. |
| VINPOCETINE_NOT_VASCULAR_DEMENTIA | 950 | GAP: cột ghi chú áp cho tiêm, không áp đồng loạt đường uống; I67/I69 không chứng minh sa sút trí tuệ nguyên nhân mạch. |
| THIOCTIC_NOT_DIABETIC_NEUROPATHY | 907 | GAP: uống/tiêm, rối loạn cảm giác do viêm đa dây thần kinh đái tháo đường; E10.5/E11.5/E14.5 không tự chứng minh biến chứng thần kinh. |

Chưa thay đổi logic, chưa chạy CI. Ưu tiên test đường dùng xác định/không xác định, ngoại lệ cấp cứu hội chẩn TT37, dữ liệu chẩn đoán thiếu; không suy ra số tiền chỉ từ ICD. Không nâng VERIFIED.


### Đợt 6c — Tám mục hoạt chất còn lại
Đối chiếu ngày 15/12/2026 với trích đoạn TT20 tại https://vanban.vcci.com.vn/thong-tu-202022tt-byt-ve-danh-muc-va-ty-le-dieu-kien-thanh-toan-doi-voi-thuoc-hoa-duoc-sinh-pham-thuoc-phong-xa-va-chat-danh-dau-thuoc-pham-vi-duoc-huong-cua-nguoi-tham-gia-bao-hiem-y-te ; https://thuvienphapluat.vn/van-ban/The-thao-Y-te/Circular-20-2022-TT-BYT-payment-conditions-of-chemical-medications-under-health-insurance-554928.aspx ; https://www.atld.vn/law/1921/content. PDF chính phủ 15/VBHN-BYT https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/12/15-vbhn-byt.pdf không mở được toàn văn trong lượt này. PDF đăng tại BV Quảng Trị https://quangtrihospital.vn/uploads/news/2023_02/20_2022_tt-byt_ban-hanh-danh-muc-va-ty-le-dieu-kien-thanh-toan-doi-voi-thuoc-hoa.pdf đọc được trích xuất, screenshot lỗi. Không coi đã đọc bản ký.

| ID | STT PL I | Kết quả |
|---|---|---|
| ALENDRONATE_NOT_OSTEOPOROSIS | 82 | PARTIAL: uống, loãng xương; BV Lão khoa TW hoặc khoa cơ xương khớp BV hạng ĐB/I. Đã đối chiếu riêng mục 82, không suy từ mục 83. |
| PEGINTERFERON_NOT_HCV | 279 | PARTIAL: tiêm, HCV theo hướng dẫn BYT khi không sử dụng được DAA; 30%. ICD không chứng minh điều kiện DAA. |
| OSELTAMIVIR_NOT_INFLUENZA | 283 | PARTIAL: uống, điều trị cúm; cần xác nhận chỉ định thực tế. |
| FLUNARIZINE_NOT_MIGRAINE | 344 | PARTIAL: uống, dự phòng migraine khi biện pháp khác không hiệu quả/kém dung nạp. |
| PEMETREXED_NOT_NSCLC_MESOTHELIOMA | 382 | PARTIAL: tiêm, NSCLC hoặc trung biểu mô màng phổi ác tính, 50%; C34 không chứng minh mô học. |
| DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION và ACID_SUPPRESSION_NO_GI_DX | 683, ghi chú chung 682–685 | GAP: hướng dẫn sử dụng được cấp phép hoặc hướng dẫn điều trị BYT hoặc dự phòng loét/xuất huyết do stress tại hồi sức tích cực. Không coi danh sách ICD và tuổi trong code là điều kiện đóng; đối chiếu thuốc cụ thể, không suy từ tên giường thiếu. |
| SGLT2_NOT_DM_CKD_HF | 778, 779 | GAP: uống, tỷ lệ 70%; cột ghi chú không liệt kê ba nhóm ICD E11/N18/I50. Tách điều kiện chuyên môn theo HDSD khỏi tỷ lệ pháp định; chưa đủ căn cứ tự động tính giảm trừ. |
| LEVONORGESTREL_IUS_NOT_MENORRHAGIA | 887 | PARTIAL: đặt tử cung, rong kinh vô căn; N92.0/N92.1 không tự chứng minh nguyên nhân vô căn. |

Bổ sung nguồn CV3293/BYT-BH 30/05/2025 https://thuvienphapluat.vn/cong-van/Bao-hiem/Cong-van-3293-BYT-BH-2025-huong-dan-thanh-toan-thuoc-Bao-hiem-y-te-theo-Thong-tu-37-2024-TT-BYT-667153.aspx : hướng dẫn sử dụng thuốc vượt hạng theo Điều 8 khoản 2 TT37, yêu cầu hồ sơ danh mục và chứng minh phù hợp gửi cơ quan quản lý và BHXH. Cần phân biệt cột hạng với điều kiện riêng cột 8; chưa đọc bản ký CV, không suy ngoại lệ áp dụng vô điều kiện. Không nâng VERIFIED, không sửa logic hoặc Production. Danh sách 19 mục ưu tiên đã có đối chiếu bước đầu; không phải toàn bộ quy tắc thuốc.


## Đợt 7 — Xét nghiệm
Nguồn: chỉ mục chính thức TT39 https://vanban.chinhphu.vn/?classid=0&docid=211771&pageid=27160 và 17/VBHN-BYT https://vanban.chinhphu.vn/?docid=212220&pageid=27160; đối chiếu toàn văn https://thuvienphapluat.vn/van-ban/Bao-hiem/Thong-tu-39-2024-TT-BYT-sua-doi-Thong-tu-35-2016-TT-BYT-dieu-kien-thanh-toan-dich-vu-y-te-631518.aspx?tab=7 và https://thuvienphapluat.vn/van-ban/Bao-hiem/Van-ban-hop-nhat-17-VBHN-BYT-2024-Thong-tu-dieu-kien-thanh-toan-dich-vu-ky-thuat-y-te-bao-hiem-638186.aspx (Danh mục 1 mục 11–12 của TT35 đã sửa). CẢNH BÁO NGUỒN: ảnh trang đầu https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt.pdf hiện trả văn bản để trống số/ngày; không dùng làm bằng chứng bản ký, cần kiểm tra lại các đợt 2–3 từng dẫn URL này.

| ID | Kết quả |
|---|---|
| LAB_CRP_WITH_PROCALCITONIN | GAP P0: mục 11–12 Danh mục 1 trong TT39/VBHN17 không còn câu loại thanh toán CRP khi đồng chỉ định PCT như logic đang dẫn TT50/2017. Cần xác minh bản ký và chuyển tiếp; không áp tự động loại CRP cho hồ sơ thuộc TT39. CRP có chỉ định riêng cả bệnh mạch vành, tự miễn. |
| LAB_PROCALCITONIN_OVER_ONCE_PER_DAY | PARTIAL/GAP: giới hạn 24h sốc nhiễm trùng, 48h nhiễm trùng nặng áp dụng theo dõi đáp ứng điều trị; cần mục đích, thời điểm thực hiện, lâm sàng và kết quả. Điều kiện dừng gồm hết dấu hiệu chỉ định và PCT không vượt 2 lần tham chiếu. Không dùng ICD R57.2 đơn độc hoặc ngày y lệnh để kết luận số tiền. |
| LAB_AFB_OVER_2_PER_DAY | PENDING: chưa tìm được căn cứ trực tiếp giới hạn thanh toán hai lần/ngày. |
| LAB_CROSSMATCH_OVER_UNITS | PENDING: cần quy định theo chế phẩm, phương pháp, lần phát máu, xét nghiệm lại; không suy từ quy định định nhóm ABO sang phản ứng hòa hợp. |
| LAB_LDL_WITH_LIPID_PANEL | PENDING: phân biệt định lượng trực tiếp và tính toán, hóa chất thực tế; chưa xác minh điều kiện giá áp dụng HĐIII. |
| LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN | PENDING: cần phương pháp và căn cứ giá. |
| LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT | PENDING: tìm thấy ghi chú trong tài liệu đề nghị giá, không coi là quyết định giá áp dụng HĐIII. |
| LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN | PENDING: tương tự bilirubin gián tiếp, cần quyết định giá chính thức. |

Chưa sửa logic, chưa chạy CI; ưu tiên sửa cảnh báo CRP/PCT lỗi thời sau xác minh bản ký và test theo ngày áp dụng. Không nâng VERIFIED hoặc thay đổi Production.


### Cập nhật đợt 7b–7d
Các commit e68715da, e64663c9, 9fd675de đã chuyển 8 mã xét nghiệm ưu tiên sang cảnh báo không tiền. Chưa xác nhận metadata, manifest và CI; chưa có danh mục giá HĐIII để nghiệm thu.

## Đợt 8 — Chuẩn XML
Nguồn đối chiếu: https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Quyet-dinh-3556-QD-BYT-2026-sua-doi-mot-so-truong-du-lieu-tai-Quyet-dinh-3176-QD-BYT-734839.aspx ; PDF https://cdn.thuvienphapluat.vn/uploads/phapluat/2022-2/NTMH/TVPL_BAI/quyet-dinh-3556qd-byt-2026-sua-doi-bo-sung.pdf (trích đoạn trang 2, 92; mở PDF và screenshot không thành công trong lượt này, chưa xác nhận bản ký). QĐ3556 ngày 18/11/2026 bảo lưu phần không sửa tại QĐ1931 ngày 29/06/2026, QĐ3176, QĐ4750 và QĐ130; triển khai theo cập nhật hệ thống giám định BHYT, không tự suy ngày chuyển phiên bản tại HĐIII.

| ID | Kết quả |
|---|---|
| DQ_RESULT_AFTER_DISCHARGE | GAP: XML3 STT39 NGAY_KQ cho phép để trống khi gửi thông tuyến nếu chưa có kết quả; bổ sung trước đề nghị giám định theo TT48 Điều 7.1; nếu sau 7 ngày mới có kết quả thì nhập cổng, QĐ3556 đính chính giới hạn 30 thành 60 ngày. Không tự coi kết quả sau ra viện là vi phạm thanh toán. |
| DQ_CLS_NO_RESULT_DATE | GAP: chưa có thông tin giai đoạn gửi dữ liệu, không kết luận thiếu kết quả chỉ vì trường trống. |
| DQ_RESULT_BEFORE_ORDER / DQ_ORDER_OUTSIDE_STAY | PARTIAL: kiểm tra trình tự, dữ liệu thiếu và ngoại lệ, không tự xác định tiền. |
| DQ_EXAM_AFTER_DEATH | GAP: ngày ra viện của ca có KET_QUA_DTRI=5 chỉ là bằng chứng gián tiếp; cần đối chiếu định danh, ngày tử vong và thời điểm dịch vụ trước khi tính tiền. |
| DQ_TREAT_DAYS_MISMATCH / DQ_ZERO_TREAT_DAYS | PARTIAL: cần đọc lại QĐ1931, bảng SO_NGAY_DTRI, loại KCB và thời điểm cổng áp dụng từng chuẩn; không áp hồi tố. |

Chưa sửa logic XML hoặc nâng VERIFIED. Kiểm tra bổ sung trường GIA_TRI XML4 và tương thích phiên bản, metadata, test và manifest trước nghiệm thu.


## Đợt 9 — Tập ứng viên 103 chuyên đề DVKT

Truy vấn chỉ đọc Production ngày 15/12/2026: bhyt_review_topics có 1.062 bản ghi hoạt động, 502 có trường legal_basis không rỗng, 585 có payment_basis không rỗng, 361 mã riêng biệt, 665 bản ghi không mã. Hai source_ref “Các chuyên đề DVKT (DM có ĐK thanh toán) | CẦN RÀ PHÁP LÝ: TT 35/2016” (55) và “Các chuyên đề DVKT (DM có ĐK thanh toán) | căn cứ chưa nêu văn bản” (48) tạo tập ứng viên 103 khóa riêng biệt. Cả 103 có legal_basis và payment_basis; audit_rule trống. Nhãn source_ref cũ không chứng minh trường legal_basis trống. Chưa xác nhận tập này trùng danh sách 103 đã duyệt; không thay đổi phạm vi 309 mã hoặc dữ liệu Production.

Nguồn chỉ mục chính thức: https://vanban.chinhphu.vn/?docid=212220&pageid=27160 và https://vanban.chinhphu.vn/?classid=0&docid=211771&pageid=27160 . Nội dung đối chiếu qua kết quả tìm kiếm toàn văn 17/VBHN-BYT tại https://thuvienphapluat.vn/van-ban/bao-hiem/Van-ban-hop-nhat-17-VBHN-BYT-2024-Thong-tu-dieu-kien-thanh-toan-dich-vu-ky-thuat-y-te-bao-hiem-638186.aspx và TT39 tại https://vbpl.freshdesk.com/support/solutions/articles/16000205251 . Chưa đọc bản ký và xác minh lịch sử sửa đổi tới 15/12/2026 trong đợt này.

| Chuyên đề | Đối chiếu | Trạng thái |
|---|---|---|
| Bơm rửa phế quản | Danh mục điều kiện VBHN17: không tính riêng nội soi phế quản; cần liên kết cùng lần kỹ thuật | PARTIAL |
| Phục hồi chức năng | TT39 phụ lục, tổng 6/ngày, vật lý trị liệu 4/ngày, nhóm khác 3/ngày; phải phân loại đúng và không cộng hai trần thành 7 | PARTIAL |
| Điện não đồ video | TT39 phụ lục, STT sửa đổi 6, mục 8: các trường hợp động kinh, thăm dò chưa đủ kết luận hoặc định vị ổ động kinh/chuẩn bị phẫu thuật; ICD không đủ | PARTIAL |
| Đặt nội khí quản hai nòng | TT39 phụ lục, STT sửa đổi 8, mục 10: ho máu một bên hoặc nghi ngờ, phẫu thuật lồng ngực, rửa phổi toàn bộ/nội soi màng phổi | PARTIAL |

Đã đọc 25 bản ghi đầu theo tên, đối chiếu bước đầu 4 mục; 21 mục còn lại trong lô và 78 mục chưa đọc cần xử lý tiếp. Không nâng VERIFIED, không sửa runtime hoặc dữ liệu Production. Cần lấy đủ danh sách đã duyệt, ánh xạ rule, điều khoản trực tiếp, thời điểm hiệu lực, ngoại lệ, test, căn cứ tiền riêng.


## Đợt 10 — Kiểm soát hiệu lực và bãi bỏ điều kiện DVKT
Đối chiếu 15/12/2026: khoản 2 Điều 2 TT39/2024 bãi bỏ mục 14 Danh mục 1 và các mục 12, 37, 50 Danh mục 2 của TT35/2016, từ 01/01/2025. Nguồn toàn văn thứ cấp: https://hethongphapluat.com/thong-tu-39-2024-tt-byt-sua-doi-thong-tu-35-2016-tt-byt-ve-danh-muc-va-ty-le-dieu-kien-thanh-toan-doi-voi-dich-vu-ky-thuat-y-te-thuoc-pham-vi-duoc-huong-cua-nguoi-tham-gia-bao-hiem-y-te-do-bo-truong-bo-y-te-ban-hanh.html ; https://luatvietnam.vn/y-te/van-ban-hop-nhat-17-vbhn-byt-2024-hop-nhat-thong-tu-ban-hanh-danh-muc-dieu-kien-thanh-toan-dich-vu-ky-thuat-y-te-thuoc-bhyt-383230-d5.html . Chưa xác minh tên tương ứng của cả bốn mục từ bản gốc theo lịch sử sửa đổi, không tự ánh xạ bằng STT danh mục mới.

GAP: https://vanban.org/van-ban/thong-tu-35-2016-tt-byt-danh-muc-ty-le-dieu-kien-thanh-toan-dich-vu-ky-thuat liệt kê TT18/2025/TT-BYT hiệu lực 01/07/2025 trong lịch sử sửa đổi, chưa hợp nhất. Cần xác minh phạm vi sửa đổi từ nguồn chính thức, không dùng VBHN17 như nguồn duy nhất cho kỳ 2026. Chưa nâng VERIFIED, chưa sửa rule, chưa xác định tập ứng viên là danh sách 103 được duyệt. Giữ DRAFT và không thay đổi Production.


## Đợt 11 — Xác định phạm vi TT18/2025
Đối chiếu CSDL quốc gia: https://vbpl.moj.gov.vn/nganhangnhanuoc/Pages/vbpq-luocdo.aspx?ItemID=115653 và trích xuất trang 3 văn bản https://vbpl.vn/FileData/TW/Lists/vbpq/Attachments/179250/VanBanGoc_660827.pdf#page=3 ; đối chiếu HTML Điều 4: https://hethongphapluat.com/thong-tu-18-2025-tt-byt-quy-dinh-ve-phan-dinh-tham-quyen-cua-chinh-quyen-dia-phuong-02-cap-va-phan-cap-trong-linh-vuc-kham-benh-chua-benh-do-bo-truong-bo-y-te-ban-hanh/dieu-4 . Điều 4 khoản 3 điểm b thay thuật ngữ huyện đảo thành đặc khu tại điểm đ khoản 2 cột điều kiện thanh toán STT15 Danh mục 1 (phẫu thuật nội soi có Robot). Điều 4 khoản 1–2: hiệu lực 01/07/2025, quy định hết hiệu lực 01/03/2027; cần theo dõi sửa đổi tiếp và không tự suy điều kiện sau thời điểm đó. Không có căn cứ từ thay đổi này để sửa hàng loạt điều kiện DVKT. Mở PDF/screenshot thất bại, chưa xác nhận hình ảnh bản ký; PARTIAL. TT39 có điều khoản chuyển tiếp ca vào viện trước hiệu lực, ra viện sau hiệu lực, áp dụng văn bản trước đó: https://vanban.org/van-ban/thong-tu-39-2024-tt-byt-sua-doi-35-2016-tt-byt-danh-muc-ty-le-dieu-kien . Chưa xác định tên bốn mục bị bãi bỏ do không mở được toàn văn danh mục gốc. Không nâng VERIFIED, không đổi runtime/Production.


## Đợt 12 — Ánh xạ chính xác bốn mục bị bãi bỏ
Nguồn toàn văn gốc chính thức (HTML, CSDL quốc gia về VBPL): https://vbpl.moj.gov.vn/bocongthuong/Pages/vbpq-toanvan.aspx?ItemID=115653 ; khoản 2 Điều 2 TT39/2024: https://vanban.org/van-ban/thong-tu-39-2024-tt-byt-sua-doi-35-2016-tt-byt-danh-muc-ty-le-dieu-kien/dieu-2 ; chỉ mục chính thức TT39: https://vanban.chinhphu.vn/?classid=0&docid=211771&pageid=27160 .

| Mục gốc TT35 | DVKT | Hệ quả rà soát |
|---|---|---|
| DM1 STT14 | Phẫu thuật thể thủy tinh bằng phaco/femtosecond | Không áp điều kiện riêng cũ về thị lực, cơ sở, người thực hiện và giá tương đương từ mục bị bãi bỏ cho ca thuộc TT39; rà căn cứ hiện hành riêng |
| DM2 STT12 | Nội soi khớp | Không áp điều kiện hạng BV/chứng chỉ từ mục bị bãi bỏ; kiểm tra phạm vi hành nghề và danh mục được duyệt theo quy định riêng |
| DM2 STT37 | Tập tri giác và nhận thức | Không dùng giới hạn 10 ngày/đợt từ STT37; STT26 trong bản gốc là mục khác (10 lần/đợt), phải kiểm tra lịch sử sửa đổi và điều kiện hiện hành riêng |
| DM2 STT50 | Siêu âm tim khác | Không áp yêu cầu bằng cấp/chứng chỉ riêng từ mục bị bãi bỏ; không suy rằng không cần phạm vi hành nghề |

Rà chuỗi tên DVKT trong bhyt-pttt-cdha-rules.ts, bhyt-reference-rules.ts, bhyt-dvkt-rules.ts và bhyt-rule-meta.ts tại HEAD 36093625: chưa thấy rule trực tiếp chứa bốn điều kiện cũ. Có DOPPLER_HEART_WITH_CONTRAST_ECHO (TT39) và RETROBULBAR_INJECTION_WITH_EYE_SURGERY (QĐ3906/4068), là điều kiện khác, không tự xóa. Kiểm tra chuỗi tên không chứng minh toàn runtime sạch; cần rà rule tổng quát, cấu hình tổ chức, dữ liệu danh mục, test và bản hợp nhất hiện hành. Xác nhận tên bốn mục trên HTML chính thức; chưa đối chiếu bản ký TT39 hoặc toàn bộ lịch sử giữa TT35 và TT39, không nâng VERIFIED toàn chuyên đề. Không đổi runtime/Production.


## Đợt 13 — Đối chiếu bốn chuyên đề DVKT bổ sung
Nguồn chính thức HTML TT35: https://vbpl.moj.gov.vn/bocongthuong/Pages/vbpq-toanvan.aspx?ItemID=115653 (Điều 2–3); chỉ mục VBHN17: https://chinhphu.vn/?docid=212220&pageid=27160 ; bản HTML hợp nhất thứ cấp: https://thuvienphapluat.vn/van-ban/Bao-hiem/Van-ban-hop-nhat-17-VBHN-BYT-2024-Thong-tu-dieu-kien-thanh-toan-dich-vu-ky-thuat-y-te-bao-hiem-638186.aspx . Đối chiếu dữ liệu 25 bản ghi đã đọc ở đợt 9 với Danh mục 2:

| Chuyên đề | STT | Kết quả và dữ liệu cần kiểm tra |
|---|---|---|
| Điện di miễn dịch huyết thanh | 67 | PARTIAL: tăng gamma globulin hoặc bệnh globulin miễn dịch đơn dòng; cần chẩn đoán/kết quả xét nghiệm, không suy từ ICD đơn độc |
| Clostridium nuôi cấy/định danh hoặc C. difficile miễn dịch tự động | 85 | PARTIAL: tiêu chảy nghi C. difficile sau dùng kháng sinh; cần triệu chứng, lịch sử dùng thuốc, đúng phương pháp xét nghiệm |
| CMV Real-time PCR | 86 | PARTIAL: nghi CMV trong bệnh não/gan/mắt, ghép tạng/tế bào gốc, sốt kéo dài hoặc suy giảm miễn dịch không rõ căn nguyên; cần mục đích và hồ sơ lâm sàng |
| Điều trị bằng bồn xoáy/bể sục | 40 | PARTIAL/GAP: tối đa 5 lần một lượt KCB đối với Sudeck hoặc mỏm cụt đau; dữ liệu nguồn ghi 'đợt điều trị' khác thuật ngữ hợp nhất, cần ánh xạ lượt KCB và số lần thực tế |

Điều 2–3 TT35: tách tỷ lệ/giá riêng của DM1 khỏi điều kiện DM2; kiểm tra phê duyệt kỹ thuật, quy trình, giá và điều kiện cột 3. DM3 không tự suy thành danh sách cấm hiện hành nếu chưa rà sửa đổi. Không tự tính tiền từ ICD hoặc thiếu dữ liệu. Tiến độ tập ứng viên: đã đối chiếu sơ bộ 8/103 (4 ở đợt 9 + 4 ở đợt 13); chưa xác nhận phạm vi gốc, chưa nghiệm thu VERIFIED. Nguồn hợp nhất là HTML thứ cấp; chưa xác minh bản ký, lịch sử hiệu lực đầy đủ hoặc runtime cho bốn mục. Không thay đổi Production.


## Đợt 14 — Điều kiện MRI và châm tê/châm cứu
Đối chiếu ngày 15/12/2026, chỉ mục chính thức VBHN17 ngày 31/12/2024: https://vanban.chinhphu.vn/?classid=2629&docid=212220&pageid=27160 ; bản PDF lưu tại hiệp hội, trang 42: https://hiephoibenhvientu.com.vn/wp-content/uploads/2025/01/Thong-tu-17-vbhn-byt.pdf#page=42 ; HTML đối chiếu: https://caselaw.vn/van-ban-phap-luat/461878-van-ban-hop-nhat-so-17-vbhn-byt-ngay-31-12-2024-cua-bo-truong-bo-y-te-hop-nhat-thong-tu-ve-danh-muc-va-ty-le-dieu-kien-thanh-toan-doi-voi-dich-vu-ky-thuat-y-te-thuoc-pham-vi-duoc-huong-cua-nguoi-tham-gia-bao-hiem-y-te%3AKV%C4%83n .

| STT DM2 | Điều kiện tóm tắt | Dữ liệu bắt buộc trước khi kết luận |
|---|---|---|
| 45 | Châm cứu tính theo phương pháp và bệnh, không nhân theo vị trí cơ thể | Phương pháp, bệnh được điều trị, lượt điều trị, dòng chi phí |
| 46 | Không tính thêm châm tê khi thực hiện phẫu thuật/thủ thuật | Liên kết cùng lần thực hiện, không chỉ trùng ngày |
| 51 | IVUS/FFR gắn với can thiệp tim mạch | Hồ sơ can thiệp và liên kết dịch vụ |
| 59 | MRI tim bẩm sinh có tương phản: ít nhất hai tổn thương | Số tổn thương xác nhận trong hồ sơ |
| 60 | MRI tim bẩm sinh: thăm dò thông thường chưa đủ kết luận giải phẫu/luồng thông | Kết quả thăm dò trước đó và mục đích MRI |
| 62 | MRI gan tương phản đặc hiệu sau MRI tương phản thường chưa xác định bản chất u | Kết quả MRI trước, loại tương phản và mục đích |
| 63 | MRI cơ tim có tương phản: viêm cơ tim hoặc đánh giá sống còn sau nhồi máu | Chẩn đoán hoặc chỉ định đánh giá sống còn |
| 64 | MRI động mạch vành: bệnh mạch vành, đánh giá trước mổ tim bẩm sinh hoặc bất thường giải phẫu vành | Chỉ định cụ thể, hồ sơ bệnh và kế hoạch mổ nếu áp dụng |

Tám mục PARTIAL, chưa đối chiếu bản ký và hiệu lực đầy đủ, chưa ánh xạ runtime/test; không tự suy từ ICD, trùng ngày hoặc thiếu hồ sơ. Không thay đổi 309 mã duyệt, không tự xuất toán. Không cộng vào số nghiệm thu VERIFIED. Cần loại trùng với các đợt trước trước khi báo số tiến độ lũy kế.
