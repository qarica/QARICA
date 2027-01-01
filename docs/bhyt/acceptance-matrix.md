# Ma trận nghiệm thu BHYT · QARICA

Mốc rà soát [3e75bb95](https://github.com/qarica/QARICA/commit/3e75bb95b73b6c998e58e5607e3ba94bbff7be89) · Logic Hash `573eaa1be539e7f0`

[103 mục DVKT](#dvkt) · [369 mã](#rules) · [Tiền giường](#beds) · [Nhật ký duyệt](#log)

## Cách sử dụng

- Tra theo STT kiểm kê hoặc số Danh mục 2 (DM2) trong [bảng nguồn](legal-audit-dvkt-103-mapping.md). Bảng mã dùng số DM2. Liên kết là ứng viên theo dịch vụ hoặc điều kiện liên quan. Ví dụ DM2 10 là điều kiện hỗ trợ cho DM2 5. Kiểm tra cặp dịch vụ chỉ phản ánh một phần điều kiện. Dấu — nghĩa là chưa gán, chưa kết luận thiếu quy tắc.
- Luồng chuyên đề kiểm tra bản ký, điều khoản, hiệu lực, chuyển tiếp và ngoại lệ. Luồng kỹ thuật kiểm tra đầu vào XML, logic, bằng chứng thiếu, test biên và tiền. Số tệp test chỉ đếm tệp bhyt*.test.ts trong src/lib có nhắc trực tiếp mã. Test sinh động có thể không nằm trong số đếm này.
- Đối chiếu hai luồng theo từng mã. Ghi bằng chứng theo [G1–G7](legal-acceptance-gate.md), SHA, người duyệt và ngày vào nhật ký. Chỉ đóng từng mã khi đủ bằng chứng áp dụng. Mã được duyệt không tự động đóng cả chuyên đề. Rà lại khi logic hoặc văn bản thay đổi.
- 19 mã kiểm tra dữ liệu được ghi “Dữ liệu”. 350 mã cần xác minh ghi “Đối chiếu”. Cả hai là phân loại mặc định. Chưa có mã nào được ký duyệt trong ma trận này.
- Đợt 1 kiểm tra tiền giường và chồng lấn chi phí. Đợt 2 đối chiếu tập nuốt, HDF và HbA1c với hồ sơ gốc. Đợt 3 rà các mục chưa gán theo nhóm, kể cả quy tắc độc lập ngoài DM2.

<a id="dvkt"></a>
## Chuyên đề DVKT

| STT | DM2 | Dịch vụ | Mã ứng viên | Việc cần đối chiếu |
|---:|---:|---|---|---|
| 1 | 103 | Bơm rửa phế quản | DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 2 | 18 | Các dịch vụ kỹ thuật phục hồi chức năng | DVKT_REHAB_DAILY | Trần tổng 6, không cộng trần nhóm thành 7. |
| 3 | 51 | Các dịch vụ kỹ thuật: Siêu âm trong lòng mạch hoặc Đo dự trữ lưu lượngđộng mạch vành FFR/Siêu âm trong lòng mạch vành (iVUS)/Đo phân suất dự trữ lưu lượng vành (FFR)/ Siêu âm nội mạch | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 4 | 46 | Các DVKT châm tê | DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 5 | 45 | Các DVKT châm, cứu | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 6 | 101 | Các xét nghiệm giải phẫu bệnh | DVKT_BIOPSY_WITHOUT_PATHOLOGY | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 7 | 53 | Chụp cắt lớp vi tính động mạch vành | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 8 | 63 | Chụp cộng hưởng từ bệnh lý cơ tim có tiêm thuốc tương phản | LAB_NEED_CARDIAC_MRI_MYOCARDIUM | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 9 | 64 | Chụp cộng hưởng từ động mạch vành | LAB_NEED_CORONARY_MRI | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 10 | 62 | Chụp cộng hưởng từ gan với chất tương phản đặc hiệu mô | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 11 | 60 | Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh | LAB_NEED_CARDIAC_MRI_CONGENITAL | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 12 | 59 | Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh có tiêm thuốc tương phản | LAB_NEED_CARDIAC_MRI_CONGENITAL | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 13 | 61 | Chụp cộng hưởng từ tim đánh giá khuếch tán sức căng | LAB_NEED_CARDIAC_MRI_MYOCARDIUM | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 14 | 66 | Chụp động mạch vành | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 15 | 54 | Chụp và nút mạch điều trị chảy máu mũi số hóa xóa nền | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 16 | 55 | Chụp và nút mạch tiền phẫu các khối u số hóa xóa nền | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 17 | 85 | Clostridium nuôi cấy, định danh/Clostridium difficile miễn dịch tự động | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 18 | 86 | CMV Real-time PCR | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 19 | 10 | Đặt nội khí quản 2 nòng | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 20 | 6 | Đặt nội khí quản có cửa hút trên bóng chèn | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 21 | 67 | Điện di miễn dịch huyết thanh | LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 22 | 8 | Điện não đồ video | LAB_NEED_EEG_NO_NEURO_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 23 | 40 | Điều trị bằng bồn xoáy hoặc bể sục | DVKT_WHIRLPOOL_OVER_CASE_CAP | Lượt KCB thay cho đợt điều trị. |
| 24 | 58 | Điều trị bơm tắc mạch trực tiếp qua da số hóa xóa nền | LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 25 | 7 | Điều trị rối loạn nhịp tim phức tạp bằng sóng cao tần | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 26 | 57 | Điều trị tiêm trực tiếp qua da số hóa xóa nền | LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 27 | 68 | Định danh kháng thể bất thường | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 28 | 69 | Định lượng CD25 (IL2R) hòa tan trong huyết thanh bằng kỹ thuật ELISA | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 29 | 70 | Định lượng gen bệnh máu ác tính bằng kỹ thuật Real - Time PCR | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 30 | 84 | Định lượng HbA1c [Máu] để xác định phác đồ điều trị hoặc để đánh giá kết quả điều trị bệnh đái tháo đường | LAB_INTERVAL_HBA1C_90D | 90 ±3 ngày; ngoại lệ thai kỳ dùng insulin. |
| 31 | 74 | Định lượng PIVKA | LAB_NEED_PIVKA_NO_LIVER_TUMOR | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 32 | 83 | Định lượng Pro-BNP | LAB_NEED_PRO_BNP_NO_HEART_FAILURE | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 33 | 100 | Định lượng SCC (Squamous cell carcinoma antigen)[Máu] | LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER | Phạm vi ung thư biểu mô vảy rộng hơn phổi/cổ tử cung. |
| 34 | 71 | Định lượng yếu tố XIII (Tên khác: Định lượng yếu tố ổn định sợi huyết) | LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 35 | 72 | Định type HLA cho 1 locus (Locus A, hoặc Locus B, hoặc Locus C, hoặc Locus DR, hoặc Locus DQ) bằng kỹ thuật PCRSSP | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 36 | 73 | Định type HLA độ phân giải cao cho 1 locus (Locus A, hoặc Locus B, hoặc Locus C, hoặc Locus DR, hoặc Locus DQ, hoặc Locus DP) bằng kỹ thuật PCR-SSO | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 37 | 43 | Đo áp lực bàng quang bằng cột thước nước | LAB_NEED_BLADDER_PRESSURE_NEURO | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 38 | 44 | Đo áp lực bàng quang bằng máy niệu động học | LAB_NEED_BLADDER_PRESSURE_NEURO | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 39 | 11 | Đo biến đổi thể tích toàn thân - Body Plethysmography | LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 40 | 9 | Đo đa ký hô hấp | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 41 | 105 | Ghép vật liệu thay thế da điều trị vết thương, vết bỏng | DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 42 | 2 | Hạ thân nhiệt chỉ huy | LAB_NEED_HYPOTHERMIA_THERAPEUTIC | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 43 | 87 | HBV đo tải lượng Realtime PCR; HBV đo tải lượng hệ thống tự động | LAB_INTERVAL_HBV_VIRAL_LOAD_90D | Mốc tuần điều trị, ALT, tuân thủ, hai phương pháp. |
| 44 | 93 | HBV kháng thuốc giải trình tự gene | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 45 | 88 | HCV đo tải lượng Realtime PCR; HCV đo tải lượng hệ thống tự động | LAB_INTERVAL_HCV_VIRAL_LOAD_140D | Tuần 12 sau kết thúc điều trị, hai phương pháp. |
| 46 | 92 | HCV genotype giải trình tự gene | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 47 | 89 | Helicobacter pylori nuôi cấy, định danh và kháng thuốc | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 48 | 91 | HIV kháng thuốc giải trình tự gene | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 49 | 107 | Khâu cầm máu, thắt mạch máu để cấp cứu chảy máu trong bỏng sâu | DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 50 | 21 | Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống ngực- thắt lưng TLSO (điều trị cong vẹo cột sống) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 51 | 22 | Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống thắt lưng LSO (điều trị cong vẹo cột sống) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 52 | 32 | Kỹ thuật sử dụng giày, nẹp chỉnh hình điều trị bệnh lý bàn chân của người bệnh đái tháo đường | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 53 | 24 | Kỹ thuật sử dụng giày, nẹp chỉnh hình điều trị các dị tật bàn chân (bàn chân bẹt, bàn chân lõm, bàn chân vẹo trong, bàn chân vẹo ngoài...) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | Lượt KCB và khoảng cách đợt. |
| 54 | 31 | Kỹ thuật sử dụng nẹp bàn chân FO | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 55 | 34 | Kỹ thuật sử dụng nẹp chỉnh hình tư thế chân, tay cho bệnh nhân sau bỏng | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 56 | 33 | Kỹ thuật sử dụng nẹp chỉnh hình tư thế cổ cho bệnh nhân sau bỏng | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 57 | 30 | Kỹ thuật sử dụng nẹp cổ bàn chân AFO | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 58 | 23 | Kỹ thuật sử dụng nẹp cổ bàn tay WHO | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | Lượt KCB và khoảng cách đợt. |
| 59 | 20 | Kỹ thuật sử dụng nẹp dạng khớp háng (SWASH) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | Phân biệt nội trú và ngoại trú. |
| 60 | 29 | Kỹ thuật sử dụng nẹp gối cổ bàn chân KAPHO | DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 61 | 28 | Kỹ thuật sử dụng nẹp trên gối có khớp háng HKAFO | DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 62 | 19 | Kỹ thuật sử dụng tay giả dưới khuỷu/trên khuỷu; Sử dụng chân giả trên gối/dưới gối/tháo khớp háng. | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 63 | 25 | Kỹ thuật tập sử dụng và điều khiển xe lăn | DVKT_WHEELCHAIR_TRAINING_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 64 | 35 | Kỹ thuật tập tay và bàn tay cho người bệnh liệt nửa người và liệt tủy | DVKT_REHAB_HAND_VISIT_CAP | Một lần/ngày, 30 ngày/lượt KCB. |
| 65 | 108 | Làm lại thành âm đạo, tầng sinh môn | DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 66 | 104 | Lập trình máy tạo nhịp tim | DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG | Cùng thời điểm. |
| 67 | 3 | Lọc máu hấp phụ bằng quả lọc resin | LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 68 | 102 | Nhuộm PAS Periodic Acid Schiff | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 69 | 76 | Nuôi cấy cụm tế bào gốc (colony forming culture) | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 70 | 77 | Phát hiện gen bệnh Thalassemia bằng kỹ thuật PCR-RFLP | LAB_NEED_THALASSEMIA_GENE_TEST | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 71 | 79 | Phát hiện kháng thể kháng tiểu cầu bằng kỹ thuật Flowcytometry | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 72 | 15 | Phẫu thuật cắt lọc, xử lý vết thương tầng sinh môn phức tạp | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 73 | 14 | Phẫu thuật xử lý vết thương da đầu phức tạp | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 74 | 36 | Phong bế thần kinh bằng Phenol để điều trị co cứng cơ | LAB_NEED_SPASTICITY_BOTULINUM_PHENOL | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 75 | 106 | Rạch hoại tử bỏng giải thoát chèn ép | DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 76 | 52 | Siêu âm doppler mạch máu | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 77 | 109 | Siêu âm Doppler tim | DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | Cùng thời điểm chỉ định. |
| 78 | 49 | Siêu âm tim 4D | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 79 | 47 | Siêu âm tim cản âm | DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 80 | 48 | Siêu âm tim qua thực quản | LAB_NEED_TEE_NO_CARDIAC_INDICATION | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 81 | 17 | Sử dụng oxy cao áp điều trị vết thương mạn tính | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 82 | 16 | Tắm điều trị người bệnh trong hồi sức, cấp cứu bỏng | DVKT_BURN_BATH_OVER_CASE_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 83 | 27 | Tập các chức năng sinh hoạt hằng ngày ADL với các dụng cụ trợ giúp thích nghi | DVKT_ADL_TRAINING_OVER_CAP | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 84 | 38 | Tập mạnh cơ đáy chậu (cơ sàn chậu, Pelvis floor) | LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 85 | 39 | Tập nuốt | DVKT_SWALLOW_VISIT_COUNT | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 86 | 26 | Tập tri giác và nhận thức | DVKT_COGNITIVE_TRAINING_OVER_CAP | Mục 26 khác mục 37 bị bãi bỏ. |
| 87 | 1 | Thăm dò huyết động theo phương pháp PiCCO | LAB_NEED_PICCO_NO_SHOCK | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 88 | 4 | Thẩm tách siêu lọc máu (Hemodiafiltration offline: HDF ON - LINE) | DVKT_HDF_ONLINE_FREQUENCY, HD_HDF_MONTH_OVER_12, HD_WITH_HDF_SAME_CASE, HD_WITH_HDF_SAME_DAY | Giới hạn tháng chỉ nhánh lọc máu chu kỳ. |
| 89 | 5 | Thở máy xâm nhập hai phổi độc lập | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 90 | 81 | Thu thập và chiết tách tế bào gốc, máu và các chế phẩm máu để lưu trữ | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 91 | 41 | Tiêm Botulinum toxine vào cơ thành bàng quang để điều trị bàng quang tăng hoạt động | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 92 | 42 | Tiêm Botulinum toxine vào điểm vận động để điều trị co cứng cơ | LAB_NEED_SPASTICITY_BOTULINUM_PHENOL | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 93 | 95 | Vi khuẩn định danh giải trình tự gene | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 94 | 90 | Vi nấm giải trình tự gene | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 95 | 94 | Virus giải trình tự gene | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 96 | 97 | Xét nghiệm đột biến gen BRAF | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 97 | 98 | Xét nghiệm đột biến gen EGFR | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 98 | 96 | Xét nghiệm đột biến gen Her 2 | LAB_NEED_HER2_GENE_NO_CANCER | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 99 | 99 | Xét nghiệm đột biến gen KRAS | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 100 | 75 | Xét nghiệm giải trình tự gen | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 101 | 78 | Xét nghiệm phát hiện đột biến gen thalassemia bằng kỹ thuật PCR | LAB_NEED_THALASSEMIA_GENE_TEST | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 102 | 82 | Xét nghiệm và chẩn đoán hóa mô miễn dịch tủy xương cho một dấu ấn (Marker) trên máy nhuộm tự động | LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |
| 103 | 80 | Xét nghiệm xác định kháng thể kháng tiểu cầu trực tiếp | — | Cần đối chiếu đầy đủ điều kiện và dữ liệu. |


<a id="rules"></a>
## Danh mục quy tắc

| Mã | Tên | DM2 | Phân loại | Tệp test | Nghiệm thu |
|---|---|---|---|---:|---|
| ADMIN_DRUG_DAYS_OVER_LIMIT | Số ngày dùng thuốc ngoại trú vượt giới hạn kê đơn | — | Đối chiếu | 2 | Chờ |
| ADMIN_OUTPATIENT_EXAM_ONLY | Điều trị ngoại trú chỉ phát sinh tiền khám bệnh | — | Đối chiếu | 2 | Chờ |
| ADMIN_STAFF_SAME_TIME_MULTI_PATIENT | Một nhân viên y tế thực hiện dịch vụ kỹ thuật cùng một thời điểm cho từ hai người bệnh | — | Đối chiếu | 5 | Chờ |
| BED_DELIVERY_OVER_NORM | Giường đẻ/mổ lấy thai vượt định mức ngày | — | Đối chiếu | 1 | Chưa rõ căn cứ |
| BED_EARLY_DISCHARGE | Ra viện trước 9 giờ vẫn tính giường ngày cuối | — | Đối chiếu | 1 | Chưa rõ căn cứ |
| BED_FOLDING_FULL_PRICE | Băng ca/giường gấp (mã K) tính nguyên giá | — | Đối chiếu | 2 | Sẵn sàng ký |
| BED_MULTI_DEPT_DAY_OVER | Nhiều khoa trong cùng một ngày: tiền giường vượt ½ giá khoa cao nhất + ½ giá khoa thấp nhất | — | Đối chiếu | 4 | Sẵn sàng ký |
| BED_NO_CARE_DAY | Ngày giường không có thuốc/DVKT trong ngày | — | Đối chiếu | 1 | Chưa rõ căn cứ |
| BED_OVER_CAPACITY | Số người nằm giường trong ngày vượt số giường thực kê (chưa tính nằm ghép) | — | Đối chiếu | 8 | Sẵn sàng ký |
| BED_SHARED_UNDERPAID_RATIO | Giường nằm ghép (CV 644) chưa tính 50%/33% | — | Đối chiếu | 5 | Sẵn sàng ký |
| BED_SHORT_STAY | Giường tính cho đợt nằm viện ≤ 4 giờ hoặc < 24 giờ | — | Đối chiếu | 1 | Sẵn sàng ký |
| BED_STATISTICAL_EXCESS | Giường thống kê thừa so với thời gian vào–ra viện | — | Đối chiếu | 5 | Sẵn sàng ký |
| BED_SURGICAL_PRICE_BEFORE_SURGERY | Giá giường ngoại khoa áp dụng trước ngày phẫu thuật (đang điều trị trước phẫu thuật) | — | Đối chiếu | 1 | Sẵn sàng ký |
| BED_SURGICAL_PRICE_NO_PROCEDURE | Giá giường ngoại khoa ở ca không có phẫu thuật, thủ thuật | — | Đối chiếu | 1 | Sẵn sàng ký |
| BED_SURGICAL_PRICE_OVER_10_DAYS | Giá giường ngoại khoa/bỏng áp dụng quá 10 ngày sau phẫu thuật (từ ngày 11 áp giá giường nội khoa) | — | Đối chiếu | 1 | Sẵn sàng ký |
| BLOOD_PRICE_OVER_MAX | Giá máu/chế phẩm máu vượt mức giá tối đa | — | Đối chiếu | 1 | Chờ |
| CDHA_CT64_MULTI_PER_DAY | Chụp CT 64–128 dãy nhiều lần trong ngày y lệnh | — | Đối chiếu | 2 | Chờ |
| CDHA_CT_CONTRAST_WITHOUT_DRUG | Chụp CT có thuốc cản quang nhưng không tính tiền thuốc cản quang | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_DEXA_2Y | Đo mật độ xương DEXA làm lại dưới 2 năm | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_DM_CHEST_XRAY_365D | X-quang ngực ở người bệnh ĐTĐ típ 2 làm lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_DM_ECHO_DOPPLER_365D | Siêu âm tim, Doppler mạch ở người bệnh ĐTĐ típ 2 làm lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_DM_FUNDUS_365D | Chụp/soi đáy mắt ở người bệnh ĐTĐ típ 2 không có bệnh mắt làm lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_DM_ULTRASOUND_ABDOMEN_180D | Siêu âm ổ bụng ở người bệnh ĐTĐ típ 2 làm lại sau 90 nhưng dưới 180 ngày | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_ECG_90D_CHRONIC | Điện tim ở người bệnh ĐTĐ/THA làm lại dưới 90 ngày | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_PET_CT_1Y | PET/CT làm lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D | Siêu âm ổ bụng làm lại dưới 90 ngày | — | Đối chiếu | 1 | Chờ |
| CDHA_US_AFTER_DELIVERY | Siêu âm tử cung phần phụ/ổ bụng sau ngày đẻ | — | Đối chiếu | 1 | Chờ |
| DENGUE_ADMISSION_NO_CRITERIA | Nhập viện sốt xuất huyết Dengue không dấu hiệu cảnh báo, dữ liệu không thấy tiêu chí nhập viện | — | Đối chiếu | 1 | Chờ |
| DENGUE_CORTICOID_UNCOMPLICATED | Corticoid toàn thân ở sốt xuất huyết Dengue chưa có biến chứng | — | Đối chiếu | 1 | Chờ |
| DENGUE_IV_FLUID_NO_WARNING | Truyền dịch ở sốt xuất huyết Dengue không dấu hiệu cảnh báo, không thấy mã mất nước hay nôn | — | Đối chiếu | 1 | Chờ |
| DENGUE_NS1_LATE | Xét nghiệm NS1 Dengue từ ngày thứ 8 của bệnh trở đi (tính từ ngày vào viện) | — | Đối chiếu | 1 | Chờ |
| DENGUE_NSAID | Thuốc NSAID (aspirin, ibuprofen, diclofenac…) ở người bệnh sốt xuất huyết Dengue | — | Đối chiếu | 1 | Chờ |
| DENGUE_PARACETAMOL_OVER_4G | Paracetamol vượt 60 mg/kg/ngày hoặc trên 4 g/ngày ở người lớn sốt xuất huyết Dengue | — | Đối chiếu | 1 | Chờ |
| DM_ACEI_WITH_ARB | Phối hợp thuốc ức chế men chuyển với ức chế thụ thể ở người bệnh ĐTĐ típ 2 | — | Đối chiếu | 1 | Chờ |
| DM_CAPILLARY_GLUCOSE_OVER_DAILY | Glucose máu mao mạch nội trú ở người bệnh ĐTĐ típ 2 vượt số lần/ngày theo Bảng 11.1 | — | Đối chiếu | 1 | Chờ |
| DM_FRUCTOSAMINE_WITH_HBA1C | Fructosamin cùng lần khám có HbA1c ở người bệnh ĐTĐ típ 2 | — | Đối chiếu | 1 | Chờ |
| DM_GESTATIONAL_ADMISSION_NO_CRITERIA | Nhập viện ĐTĐ thai kỳ không thấy tiêu chí nhập viện trong dữ liệu (glucose, HbA1c, insulin, bất thường thai) | — | Đối chiếu | 1 | Chờ |
| DM_INSULIN_WITH_C_PEPTIDE | Định lượng insulin và C-peptide cùng lần ở người bệnh ĐTĐ típ 2 | — | Đối chiếu | 1 | Chờ |
| DM_REFILL_BEFORE_SUPPLY_END | Người bệnh ĐTĐ típ 2 được cấp lại cùng thuốc khi thuốc lần trước còn trên 7 ngày | — | Đối chiếu | 1 | Chờ |
| DM_STATIN_WITH_FIBRATE | Statin phối hợp fibrat, niacin hoặc omega-3 ở người bệnh ĐTĐ típ 2 không thấy tăng triglycerid | — | Đối chiếu | 1 | Chờ |
| DQ_ADMIT_AFTER_DISCHARGE | Ngày vào sau ngày ra | — | Dữ liệu | 1 | Chờ |
| DQ_CLS_NO_RESULT_DATE | Cận lâm sàng không có ngày kết quả | — | Dữ liệu | 1 | Chờ |
| DQ_EXAM_AFTER_DEATH | Khám, chữa bệnh sau ngày tử vong | — | Đối chiếu | 2 | Chờ |
| DQ_INVALID_GENDER | Giới tính mã hóa sai (chỉ 1, 2, 3) | — | Dữ liệu | 2 | Chờ |
| DQ_ORDER_OUTSIDE_STAY | Y lệnh nằm ngoài thời gian đợt khám, chữa bệnh | — | Dữ liệu | 1 | Chờ |
| DQ_RESULT_AFTER_DISCHARGE | Thời gian trả kết quả có sau thời điểm ra viện | — | Đối chiếu | 1 | Chờ |
| DQ_RESULT_BEFORE_ORDER | Thời gian trả kết quả có trước y lệnh | — | Dữ liệu | 1 | Chờ |
| DQ_TREAT_DAYS_MISMATCH | Số ngày điều trị nội trú lệch so với ngày ra − ngày vào + 1 | — | Đối chiếu | 3 | Chờ |
| DQ_ZERO_TREAT_DAYS | Số ngày điều trị bằng 0 dù có thời gian nằm viện | — | Đối chiếu | 2 | Chờ |
| DRUG_AGE_COLISTIN_UNDER_2_MONTHS | Colistin cho trẻ dưới 02 tháng tuổi | — | Đối chiếu | 2 | Chờ |
| DRUG_AGE_MAX_METHYLPHENIDATE | Methylphenidat cho người bệnh từ 16 tuổi trở lên | — | Đối chiếu | 1 | Chờ |
| DRUG_CLAVULANIC_OVER_200MG | Amoxicillin + Acid clavulanic: liều một lần quá 200 mg acid clavulanic | — | Đối chiếu | 1 | Chờ |
| DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED | Calci + vitamin D3 ở người bệnh có chống chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED | Thuốc chứa codein ở người bệnh hen | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_CORYOL_CONTRAINDICATED | Coryol ở người bệnh suy tim/suy gan/hen/sốc tim | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE | Diacerein khi không thoái hóa khớp háng/gối hoặc có bệnh gan | — | Đối chiếu | 1 | Chờ |
| DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED | Diclofenac ở người bệnh có chống chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED | Etoricoxib ở người bệnh thiếu máu cục bộ tim/não | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED | Levofloxacin/Ofloxacin ở người bệnh động kinh | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED | Gelactive Fort ở người bệnh có chống chỉ định | — | Đối chiếu | 1 | Chờ |
| DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED | Gliclazid + metformin ở người bệnh có chống chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_IVABRADINE_CONTRAINDICATED | Ivabradin ở người bệnh có chống chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED | Melanov-M (glibenclamid + metformin) ở người bệnh suy thận | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_METFORMIN_CONTRAINDICATED | Metformin ở người bệnh có chống chỉ định | — | Đối chiếu | 1 | Chờ |
| DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED | Phalintop ở người bệnh đái tháo đường | — | Đối chiếu | 1 | Chờ |
| DRUG_CONTRA_TIOGA_CONTRAINDICATED | Tioga ở người bệnh đái tháo đường hoặc viêm/tắc mật | — | Đối chiếu | 1 | Chờ |
| DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED | Trimetazidin (Vastarel) ở người bệnh có chống chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED | Ursodeoxycholic acid ở người bệnh có chống chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY | Vitamin 3B ở người bệnh u ác tính | — | Đối chiếu | 1 | Chờ |
| DRUG_DOSE_OVER_LABEL_MAX | Liều thuốc vượt liều tối đa theo hướng dẫn sử dụng (Amlodipin, Meloxicam, Saxagliptin theo ngày; Azithromycin theo đợt) | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_ABIRATERONE_NOT_PROSTATE_CA | Abirateron khi không có ung thư tiền liệt tuyến | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX | Thuốc ức chế tiết acid khi không có chẩn đoán dạ dày–thực quản | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS | Albumin truyền khi không có sốc/hội chứng suy hô hấp tiến triển | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS | Alendronat khi không có loãng xương | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_ALFUZOSIN_NOT_BPH | Alfuzosin khi không có u phì đại tiền liệt tuyến | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY | Aminoleban ngoài chỉ định bệnh não gan | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ | Amoxicilin + sulbactam ngoài chỉ định BHYT | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION | Ampicilin + sulbactam khi ca không có chẩn đoán nhiễm khuẩn | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_APIXABAN_NOT_COVID | Apixaban khi không có COVID-19 | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_BENDAMUSTINE_OUT_OF_SCOPE | Bendamustin khi không có bạch cầu lympho mạn/u lympho không Hodgkin | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX | Thuốc chứa calci khi không có chẩn đoán thiếu calci/loãng xương | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION | Cefotaxim (Goldcefo) khi ca không có chẩn đoán nhiễm khuẩn | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_CETUXIMAB_OUT_OF_SCOPE | Cetuximab khi không có ung thư đại trực tràng hoặc ung thư tế bào vảy vùng đầu cổ | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL | Đạm thận dạng uống ngoài chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_ELTROMBOPAG_NOT_ITP | Eltrombopag khi không có xuất huyết giảm tiểu cầu miễn dịch mạn | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_ERLOTINIB_NOT_NSCLC | Erlotinib khi không có chẩn đoán ung thư phổi | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER | Fentanyl dán ngoài da khi không có ung thư | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE | Flunarizin khi không có đau nửa đầu | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE | Gabapentin/Pregabalin ngoài chỉ định động kinh cục bộ, đau thần kinh | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_GALANMER_NOT_B12_ANEMIA | Galanmer (mecobalamin) khi không có thiếu máu hồng cầu to/bệnh thần kinh ngoại biên do thiếu B12 | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE | Galantamin tiêm ngoài chỉ định thanh toán | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER | Galantamin uống khi không có sa sút trí tuệ Alzheimer | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_GEFITINIB_NOT_NSCLC | Gefitinib khi không có chẩn đoán ung thư phổi | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_GINKGO_OUT_OF_SCOPE | Ginkgo biloba ngoài chỉ định thanh toán | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA | Glucosamin khi không thoái hóa khớp gối | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE | Glutathion ngoài chỉ định thanh toán | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_IMATINIB_NOT_CML_GIST | Imatinib khi không có bạch cầu tủy mạn hoặc u mô đệm dạ dày ruột | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE | Immune globulin ngoài chỉ định thanh toán | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS | Itoprid khi không có chẩn đoán viêm dạ dày mạn/rối loạn tiêu hóa chức năng | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_LEVONORGESTREL_IUS_NOT_MENORRHAGIA | Levonorgestrel đặt tử cung khi không có rong kinh vô căn | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE | Meclofenoxat ngoài chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_MOLNUPIRAVIR_NOT_COVID | Molnupiravir khi không có COVID-19 | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_NILOTINIB_NOT_CML | Nilotinib khi không có bạch cầu tủy mạn | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_NIMODIPINE_NOT_SAH | Nimodipin khi không xuất huyết dưới nhện/màng não | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_OBIKITON_NOT_MALNUTRITION | Obikiton khi không có suy dinh dưỡng | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY | L-Ornithin-L-Aspartat khi không bệnh não gan | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA | Oseltamivir khi không có chẩn đoán cúm | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_OXYCODONE_NOT_CANCER | Oxycodon uống khi không có ung thư | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_PEGINTERFERON_NOT_HCV | Peginterferon khi không có viêm gan C | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_PEMETREXED_NOT_NSCLC_MESOTHELIOMA | Pemetrexed khi không có ung thư phổi/trung biểu mô màng phổi | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE | Citicolin/Cerebrolysin/Cholin alfoscerat tiêm ngoài chỉ định đột quỵ, chấn thương sọ não | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS | Piracetam tiêm khi không giật rung cơ vỏ não | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH | Permixon/Tadimax khi không có u lành tuyến tiền liệt (hoặc u xơ tử cung với Tadimax) | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_RITUXIMAB_NOT_NHL | Rituximab khi không có u lympho không Hodgkin | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_SGLT2_NOT_DM_CKD_HF | Dapagliflozin/Empagliflozin khi không có đái tháo đường típ 2, suy thận mạn hoặc suy tim | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_SILIBININ_NOT_MUSHROOM_POISONING | Silibinin tiêm khi không có ngộ độc nấm | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_SILYMARIN_NOT_LIVER | Silymarin khi không có bệnh gan/nhiễm độc gan | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID | Sorafenib khi không có chẩn đoán ung thư gan/tuyến giáp | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_SUCCIMER_NOT_LEAD_POISONING | Succimer khi không có ngộ độc chì | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_SUGAMMADEX_NO_QUALIFYING_DX | Sugammadex khi ca không có bệnh thuộc nhóm được thanh toán | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE | Tacrolimus ngoài chỉ định | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY | Acid thioctic khi không viêm đa dây thần kinh đái tháo đường | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY | Tolperison (Mydocalm) khi không có chẩn đoán đột quỵ/co cứng cơ | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_TRASTUZUMAB_NOT_HER2_CANCER | Trastuzumab khi không có chẩn đoán ung thư vú/dạ dày | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA | Trimetazidin (Vastarel) khi không có chẩn đoán đau thắt ngực/bệnh tim thiếu máu cục bộ | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_TT20_ICD | Thuốc có điều kiện thanh toán theo nhóm bệnh (TT 20/2022, thuốc YHCT) kê cho ca có ICD ngoài nhóm được thanh toán | — | Đối chiếu | 1 | Chờ |
| DRUG_INDIC_VALGANCICLOVIR_NOT_CMV_TRANSPLANT | Valganciclovir khi không có CMV hoặc ghép tạng/tế bào gốc | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA | Vinpocetin tiêm khi không sa sút trí tuệ do mạch | — | Đối chiếu | 0 | Chờ |
| DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE | Acid zoledronic ngoài chỉ định | — | Đối chiếu | 0 | Chờ |
| DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS | Meglumin natri succinat (Reamberin) dùng từ ngày thứ 12 trở đi | — | Đối chiếu | 1 | Chờ |
| DRUG_P0_SOURCE_REVIEW | Thuốc cần đối chiếu điều kiện ICD, tuổi hoặc thanh toán (nguồn nội bộ) | — | Đối chiếu | 1 | Chờ |
| DRUG_PAY_RATIO_OVER_CAP | Thuốc có tỷ lệ thanh toán quy định (albumin 70%, đạm 3 ngăn 50%, glutathion 50%) nhưng dòng thanh toán cao hơn | — | Đối chiếu | 1 | Chờ |
| DRUG_SAFETY_AGE | Độ tuổi không phù hợp sử dụng thuốc | — | Đối chiếu | 2 | Chờ |
| DRUG_SAFETY_ICD | Thuốc có chống chỉ định với bệnh được chẩn đoán (ICD) | — | Đối chiếu | 1 | Chờ |
| DRUG_SAFETY_PAIR | Cặp thuốc tương tác chống chỉ định cùng ngày y lệnh hoặc khoảng ngày kê dùng giao nhau | — | Đối chiếu | 2 | Chờ |
| DRUG_SR_XR_MR_SPLIT_DOSE | Thuốc giải phóng kéo dài (SR/XR/MR) kê liều lẻ (bẻ viên) | — | Đối chiếu | 1 | Chờ |
| DUPLICATE_ITEM | Chỉ định lặp | — | Dữ liệu | 9 | Chờ |
| DVKT_ADL_TRAINING_OVER_CAP | Tập ADL với dụng cụ trợ giúp — vượt 10 lần/đợt điều trị | 27 | Đối chiếu | 1 | Chờ |
| DVKT_ANA_DSDNA_PAIR | ANA và anti-dsDNA ELISA tách dòng cùng phút | — | Đối chiếu | 1 | Chờ |
| DVKT_BIOPSY_GUIDANCE | Siêu âm u/hạch cùng phút với sinh thiết dưới hướng dẫn siêu âm | — | Đối chiếu | 1 | Chờ |
| DVKT_BIOPSY_WITHOUT_PATHOLOGY | Nội soi sinh thiết không có giải phẫu bệnh | 101 | Đối chiếu | 1 | Chờ |
| DVKT_BURN_BATH_OVER_CASE_CAP | Tắm điều trị bỏng nhiều lần — kiểm tra phân loại vết bỏng | 16 | Đối chiếu | 2 | Chờ |
| DVKT_CATHETER_IN_SURGERY | Đặt sonde bàng quang trong cơ cấu phẫu thuật | — | Đối chiếu | 1 | Chờ |
| DVKT_CESAREAN_DRESSING_OVER_3 | Thay băng vết mổ lấy thai từ lần thứ 4 | — | Đối chiếu | 3 | Chờ |
| DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE | Truyền hóa chất tĩnh mạch ở người bệnh nội trú áp mã giá ngoại trú | — | Đối chiếu | 1 | Chờ |
| DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE | Hút đờm ống thông kín khi ca không có thở máy/đặt nội khí quản/mở khí quản | — | Đối chiếu | 1 | Chờ |
| DVKT_CLOSED_SUCTION_OVER_BED_DAYS | Hút đờm ống thông kín vượt tổng số ngày giường chia 3 | — | Đối chiếu | 1 | Chờ |
| DVKT_COGNITIVE_TRAINING_OVER_CAP | Tập tri giác và nhận thức — vượt 15 lần/lượt KCB | 26 | Đối chiếu | 1 | Chờ |
| DVKT_DM3_NOT_YET_COVERED | DVKT thuộc Danh mục 3: quỹ BHYT tạm thời chưa thanh toán | — | Đối chiếu | 1 | Chờ |
| DVKT_EQUIV_CODE_NOT_SHARED | Mã tương đương của DVKT không có trong danh mục mã dịch vụ kỹ thuật dùng chung | — | Đối chiếu | 1 | Chờ |
| DVKT_EYE_QTKT_SHORT_TIME | Kỹ thuật Mắt có thời gian thực hiện ngắn hơn mức tối thiểu của quy trình kỹ thuật | — | Đối chiếu | 1 | Chờ |
| DVKT_HDF_ONLINE_FREQUENCY | HDF Online nhiều ngày thực hiện trong tháng — cần đối chiếu chỉ định | 4 | Đối chiếu | 1 | Chờ |
| DVKT_JOINT_INJECTION_OVER_CASE_CAP | Tiêm khớp/gân — xác minh số vị trí và số đợt | — | Đối chiếu | 1 | Chờ |
| DVKT_NO_APPROVED_PRICE | DVKT có mã nhưng chưa có giá BHYT được phê duyệt trong bảng giá đã nạp | — | Đối chiếu | 1 | Chờ |
| DVKT_OBSTETRIC_MONITOR_REPEAT | Monitoring sản khoa nhiều hơn 1 lần/ngày | — | Đối chiếu | 4 | Chờ |
| DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP | Nẹp HKAFO/KAPHO — vượt 03 lần/lần đầu sử dụng | 28, 29 | Đối chiếu | 1 | Chờ |
| DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | Áo nẹp/giày nẹp/nẹp WHO/SWASH — vượt 01 lần/đợt điều trị | 20, 21, 22, 23, 24 | Đối chiếu | 1 | Chờ |
| DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | Nẹp AFO/FO/giày chỉnh hình đái tháo đường/nẹp sau bỏng — vượt 01 lần/lần đầu sử dụng | 30, 31, 32, 33, 34 | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY | Châm tê cùng phẫu thuật/thủ thuật | 46 | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE | Nuôi cấy/định danh/kháng thuốc tự động cùng kháng thuốc tự động | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_BLADDER_WASH_WITH_CATHETER | Rửa bàng quang cùng đặt sonde bàng quang | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS | Ghép xương cùng kết hợp xương | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY | Bơm rửa phế quản cùng nội soi phế quản | 103 | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | Phẫu thuật bỏng cùng thay băng bỏng | 105, 106, 107 | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_CABG_WITH_OTHER_CARDIAC | Bắc cầu động mạch vành cùng thay/tạo hình van | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY | Cắt túi mật cùng phẫu thuật gan | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA | Gây mê khác tính cùng nội soi đại trực tràng | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR | Đẻ thường/đẻ khó cùng làm lại thành âm đạo, tầng sinh môn | 108 | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | Siêu âm Doppler tim cùng siêu âm tim cản âm | 47, 109 | Đối chiếu | 2 | Chờ |
| DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY | Dẫn lưu Douglas cùng phẫu thuật ổ bụng | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION | Chụp động mạch DSA cùng can thiệp tim mạch | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR | Vá/tạo hình màng cứng cùng phẫu thuật u não | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_EAR_MEDICATION_WITH_WAX_REMOVAL | Làm thuốc tai cùng lấy nút biểu bì ống tai | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER | Thận nhân tạo cấp cứu cùng đặt catheter tĩnh mạch trung tâm | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_ENTROPION_WITH_ANESTHESIA | Đối chiếu gây mê riêng trong phẫu thuật quặm | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_ESOPHAGECTOMY_WITH_JEJUNOSTOMY | Cắt thực quản tạo hình bằng dạ dày cùng mở thông hỗng tràng/hồi tràng | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_FNA_WITH_MGG_STAIN | Chọc hút kim nhỏ cùng nhuộm May-Grünwald-Giemsa | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_HYSTERECTOMY_WITH_ADNEXECTOMY | Cắt tử cung hoàn toàn và hai phần phụ cùng cắt u buồng trứng hoặc cắt phần phụ | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST | Thoát vị bẹn cùng cắt nang thừng tinh | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION | Cắt mống mắt chu biên cùng cắt bè củng giác mạc hoặc lấy thể thủy tinh trong bao | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_JOINT_ASPIRATION_INJECTION_CO_TAY | Hút dịch khớp co tay tính cùng tiêm khớp co tay | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_JOINT_ASPIRATION_INJECTION_GOI | Hút dịch khớp goi tính cùng tiêm khớp goi | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_JOINT_ASPIRATION_INJECTION_HANG | Hút dịch khớp hang tính cùng tiêm khớp hang | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_KERATOMETRY_WITH_IOL_POWER_MEASUREMENT | Đo khúc xạ giác mạc Javal cùng đo công suất thể thủy tinh nhân tạo bằng siêu âm | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR | Mở bụng thăm dò cùng khâu lỗ thủng dạ dày tá tràng | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_LYMPH_DISSECTION_WITH_GASTRIC_SURGERY | Nạo vét hạch cùng phẫu thuật dạ dày | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_LYMPH_DISSECTION_WITH_LIVER_RESECTION | Nạo vét hạch cùng cắt gan nội soi | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY | Nạo vét hạch cùng phẫu thuật khác | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY | Mở sào bào cùng tạo hình tai giữa | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_NERVE_HARVEST_WITH_NERVE_GRAFT | Nội soi lấy thần kinh cùng phẫu thuật nối/ghép thần kinh | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG | Lập trình máy tạo nhịp cùng điện tim | 104 | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_PANCREATIC_ANASTOMOSIS_WITH_DISTAL_PANCREATECTOMY | Nối tụy ruột cùng cắt thân đuôi tụy | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST | Đo chức năng hô hấp cùng test giãn phế quản | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY | Tiêm hậu nhãn cầu/cạnh nhãn cầu cùng phẫu thuật nhãn khoa | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM | Cắt dây chằng vàng cùng cố định cột sống | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_STREPTOKINASE_WITH_PLEURAL_TAP | Bơm streptokinase vào khoang màng phổi cùng chọc dò/chọc tháo dịch màng phổi | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE | Hút đờm cùng đặt nội khí quản, mở khí quản, cấp cứu ngừng tuần hoàn, nội soi hoặc phẫu thuật | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING | Hút huyết khối ĐMV cùng chụp, nong, đặt stent ĐMV | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY | Mở khí quản cùng mở sụn giáp dây thanh | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN | Nội soi có sinh thiết cùng nội soi không sinh thiết (cùng cơ quan) | — | Đối chiếu | 2 | Chờ |
| DVKT_PAIR_UPPER_ENDOSCOPY_WITH_INTERVENTION | Nội soi TQ-DD-TT cùng nội soi can thiệp | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ | Đặt sonde JJ cùng nội soi tán sỏi niệu quản | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN | Siêu âm ổ bụng cùng siêu âm tiết niệu/tử cung phần phụ | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_VALVE_MITRAL_WITH_AORTIC | Van hai lá cùng van động mạch chủ | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC | Van ba lá cùng can thiệp khác trên tim | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS | Nội soi lấy mạch làm cầu nối cùng phẫu thuật cầu nối/tạo thông động-tĩnh mạch | — | Đối chiếu | 0 | Chờ |
| DVKT_PAIR_XRAY_CHEST_TWO_VIEWS | Chụp X-quang ngực thẳng và nghiêng/chếch tính thành hai dịch vụ | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_XRAY_KNEE_TWO_VIEWS | Chụp X-quang khớp gối thẳng và nghiêng/chếch tính thành hai dịch vụ | — | Đối chiếu | 1 | Chờ |
| DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS | Chụp X-quang khớp vai thẳng và nghiêng/chếch tính thành hai dịch vụ | — | Đối chiếu | 0 | Chờ |
| DVKT_PARALLEL_STAFF | Cùng lượt có nhiều dịch vụ khác nhân sự trùng phút thực hiện | — | Đối chiếu | 1 | Chờ |
| DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY | Hút dẫn lưu màng phổi áp lực âm liên tục quá 1 lần trong ngày y lệnh | — | Đối chiếu | 1 | Chờ |
| DVKT_REHAB_DAILY | Phục hồi chức năng — đối chiếu số kỹ thuật khác nhau trong ngày | 18 | Đối chiếu | 1 | Chờ |
| DVKT_REHAB_HAND_VISIT_CAP | Tập tay và bàn tay — đối chiếu số lần/ngày và số ngày/lượt | 35 | Đối chiếu | 1 | Chờ |
| DVKT_RESP_BED_DAYS | Thở máy và oxy — đối chiếu thời lượng với ngày giường | — | Đối chiếu | 1 | Chờ |
| DVKT_ROBOT_PAY_RATIO_OVER | Phẫu thuật nội soi có Robot thanh toán quá tỷ lệ 40%/30% của Danh mục 1 | — | Đối chiếu | 1 | Chờ |
| DVKT_SEX_MISMATCH | DVKT không phù hợp giới tính | — | Đối chiếu | 1 | Chờ |
| DVKT_SUFFIX_CODE_CHECK | Kiểm tra hậu tố & mã hóa đặc biệt của DVKT (_TB, 0000) | — | Đối chiếu | 1 | Chờ |
| DVKT_SWALLOW_VISIT_COUNT | Tập nuốt — đối chiếu số lần trong lượt khám chữa bệnh | 39 | Đối chiếu | 1 | Chờ |
| DVKT_TRANSFER_CLS_CODE_FORMAT | Mã dịch vụ chuyển gửi cận lâm sàng/nhận chuyển giao kỹ thuật sai cấu trúc | — | Dữ liệu | 1 | Chờ |
| DVKT_VENT_BOUNDARY_HOURS | Thở máy — đối chiếu giờ ngày vào và ra viện | — | Đối chiếu | 1 | Chờ |
| DVKT_WHEELCHAIR_TRAINING_OVER_CAP | Tập sử dụng và điều khiển xe lăn — vượt 03 lần/lần đầu sử dụng | 25 | Đối chiếu | 1 | Chờ |
| DVKT_WHIRLPOOL_OVER_CASE_CAP | Điều trị bằng bồn xoáy/bể sục quá 05 lần/lượt KCB | 40 | Đối chiếu | 1 | Chờ |
| ENT_ENDOSCOPY_WITH_EAR_WAX | Nội soi TMH tính cùng lấy nút biểu bì ống tai | — | Đối chiếu | 2 | Chờ |
| EQUIP_INSPECTION_DEADLINE_2026 | Rà soát mốc kiểm định thiết bị y tế theo Thông tư 59/2025/TT-BYT | — | Đối chiếu | 1 | Chờ |
| EXAM_AFTER_INPATIENT | Công khám ngoại trú ngay sau đợt nội trú | — | Đối chiếu | 1 | Chờ |
| EXAM_EMERGENCY_ADMIT | Công khám tính cho người bệnh vào thẳng cấp cứu/hồi sức | — | Đối chiếu | 1 | Chờ |
| EXAM_IN_INPATIENT_WARD | Công khám tính tại khoa điều trị nội trú hoặc sau thời điểm nhập viện nội trú | — | Đối chiếu | 1 | Chờ |
| EXAM_OVER_CAPACITY | Công khám vượt 65 lượt/ngày/bác sĩ (từ lượt 66 chỉ 50%) | — | Đối chiếu | 4 | Chờ |
| EXAM_PICKUP_ONLY | Công khám tính khi chỉ nhận thuốc theo hẹn | — | Đối chiếu | 1 | Chờ |
| EXAM_REPEATED_SPECIALTY | Công khám lặp trong đợt (RHM/YHCT/PHCN) | — | Đối chiếu | 2 | Chờ |
| EXAM_SECOND_SPECIALTY_FULL_PRICE | Khám chuyên khoa thứ hai trong cùng lần đến khám nhưng thanh toán trên 30% giá | — | Đối chiếu | 2 | Chờ |
| EXAM_VISIT_RATIO_SCALE | Công khám từ lần thứ 3 trong ca thanh toán cao hơn thang tỷ lệ 100/30/10/0 | — | Đối chiếu | 1 | Chờ |
| EXAM_WITH_ENT_ENDOSCOPY | Công khám TMH cùng ngày nội soi TMH | — | Đối chiếu | 3 | Chờ |
| HD_DAILY_OVER_CAPACITY | Số ca thận nhân tạo trong ngày vượt công suất máy | — | Đối chiếu | 1 | Chờ |
| HD_HDF_MONTH_OVER_12 | Có HDF Online mà tổng buổi lọc máu trong tháng vượt 12 | 4 | Đối chiếu | 1 | Chờ |
| HD_WITH_HDF_SAME_CASE | Thận nhân tạo thường quy và HDF Online trong cùng hồ sơ | 4 | Đối chiếu | 1 | Chờ |
| HD_WITH_HDF_SAME_DAY | Thận nhân tạo + HDF Online cùng ngày | 4 | Đối chiếu | 2 | Chờ |
| ICD_CONTRAINDICATED | ICD thuộc nhóm chống chỉ định | — | Đối chiếu | 2 | Chờ |
| ICD_MISMATCH | ICD không thuộc nhóm chỉ định | — | Đối chiếu | 3 | Chờ |
| ICD_MISSING | Thiếu ICD | — | Đối chiếu | 2 | Chờ |
| ICD_Z_PAID_BY_BHYT | Mã ICD nhóm Z (khám sàng lọc/sức khỏe) thanh toán BHYT | — | Đối chiếu | 1 | Chờ |
| LAB_AFB_OVER_2_PER_DAY | Xét nghiệm AFB quá 2 lần trong ngày y lệnh | — | Đối chiếu | 4 | Chờ |
| LAB_AG_RATIO_WITH_ALBUMIN_GLOBULIN | Tỷ lệ A/G tính cùng albumin và globulin/protein toàn phần | — | Đối chiếu | 1 | Chờ |
| LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT | Bilirubin gián tiếp tính cùng bilirubin toàn phần và trực tiếp | — | Đối chiếu | 1 | Chờ |
| LAB_CROSSMATCH_OVER_UNITS | Phản ứng hòa hợp nhiều hơn số túi máu | — | Đối chiếu | 3 | Chờ |
| LAB_CRP_WITH_PROCALCITONIN | Định lượng CRP/CRPhs chỉ định cùng Procalcitonin | — | Đối chiếu | 1 | Chờ |
| LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN | Globulin tính cùng protein toàn phần và albumin | — | Đối chiếu | 2 | Chờ |
| LAB_INTERVAL_AFP_90D_NO_LIVER_CA | AFP làm lại dưới 90 ngày (dưới 30 ngày nếu có ung thư gan) | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_CBC_180D_CHRONIC | Tổng phân tích tế bào máu ở người bệnh ĐTĐ/THA làm lại dưới 180 ngày | — | Đối chiếu | 0 | Chờ |
| LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY | Định lượng creatinin làm lại dưới 1 năm khi không có bệnh lý thận | — | Đối chiếu | 0 | Chờ |
| LAB_INTERVAL_DIALYSIS_3M | Xét nghiệm định kỳ 3 tháng ở người bệnh thận nhân tạo chu kỳ làm lại dưới 90 ngày | — | Đối chiếu | 2 | Chờ |
| LAB_INTERVAL_DIALYSIS_6M | Xét nghiệm định kỳ 6 tháng ở người bệnh thận nhân tạo chu kỳ làm lại dưới 180 ngày | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_DIALYSIS_CBC_30D | Tổng phân tích máu/ure ở người bệnh thận nhân tạo chu kỳ làm lại dưới 30 ngày | — | Đối chiếu | 0 | Chờ |
| LAB_INTERVAL_DM_BNP_365D | BNP/NT-proBNP ở người bệnh ĐTĐ típ 2 không suy tim làm lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_DM_DENTAL_EXAM_365D | Khám Răng Hàm Mặt định kỳ ở người bệnh ĐTĐ típ 2 nhắc lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_DM_UACR_365D | Albumin/protein niệu (uACR, PR/CR) ở người bệnh ĐTĐ típ 2 không bệnh thận làm lại dưới 1 năm | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_HBA1C_90D | HbA1c khoảng cách ngắn — rà mục đích và ngoại lệ | 84 | Đối chiếu | 4 | Chờ |
| LAB_INTERVAL_HBV_VIRAL_LOAD_90D | HBV tải lượng khoảng cách ngắn — rà mốc điều trị | 87 | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_HCV_VIRAL_LOAD_140D | HCV tải lượng khoảng cách ngắn — rà mốc điều trị | 88 | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_LIPID_PANEL_60D | Bộ mỡ máu làm lại dưới 60 ngày | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_PALONOSETRON_7D | Palonosetron lặp lại liều dưới 7 ngày | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_RANIBIZUMAB_28D | Lucentis/ranibizumab tiêm lại dưới 28 ngày | — | Đối chiếu | 0 | Chờ |
| LAB_INTERVAL_TRIGGER_FINGER_STEROID_90D | Tiêm corticoid tại chỗ ngón tay lò xo nhắc lại dưới 3 tháng | — | Đối chiếu | 1 | Chờ |
| LAB_INTERVAL_URIC_ACID_90D | Acid uric làm lại dưới 90 ngày | — | Đối chiếu | 2 | Chờ |
| LAB_LDL_WITH_LIPID_PANEL | LDL tính cùng 3 xét nghiệm mỡ máu còn lại | — | Đối chiếu | 2 | Chờ |
| LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION | Định nhóm máu ABO, Rh khi không phẫu thuật và không truyền máu | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE | Alpha chymotrypsin khi không có chấn thương, phẫu thuật, bỏng | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_ANTIBODY_IDENTIFICATION_NO_SCREENING | Định danh kháng thể bất thường khi ca không có xét nghiệm sàng lọc kháng thể bất thường | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_AORTIC_ROOT_VALVE_NO_ROOT_DX | Ống van động mạch chủ khi ca không có ICD hẹp/hở van ĐMC kèm phồng, lóc hoặc nhiễm trùng gốc ĐMC | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_BLADDER_PRESSURE_NEURO | Đo áp lực bàng quang khi không có ICD tổn thương tủy sống/não/nứt đốt sống | 43, 44 | Đối chiếu | 1 | Chờ |
| LAB_NEED_BNP_NO_HEART_FAILURE_RENAL | BNP khi không đồng thời có suy tim và suy thận | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX | Đo biến đổi thể tích toàn thân khi không có ICD thần kinh/mô liên kết-phổi kẽ/COPD, giãn phế quản | 11 | Đối chiếu | 1 | Chờ |
| LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX | Hóa mô miễn dịch tủy xương khi không có ICD bệnh huyết học ác tính/di căn tủy | 82 | Đối chiếu | 1 | Chờ |
| LAB_NEED_BOTULINUM_BLADDER_NO_DX | Tiêm Botulinum vào cơ thành bàng quang khi không có ICD bàng quang tăng hoạt/tổn thương thần kinh | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_BURN_BATH_NO_BURN_DX | Tắm điều trị bệnh nhân bỏng khi không có ICD bỏng | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CARDIAC_MRI_CONGENITAL | Cộng hưởng từ tim tim bẩm sinh khi không có ICD bệnh tim bẩm sinh | 59, 60 | Đối chiếu | 1 | Chờ |
| LAB_NEED_CARDIAC_MRI_MYOCARDIUM | Cộng hưởng từ cơ tim khi không có ICD bệnh cơ tim/viêm cơ tim/nhồi máu cơ tim | 61, 63 | Đối chiếu | 1 | Chờ |
| LAB_NEED_CATIONIC_EMULSION_NO_OCULAR_SURFACE_PROCEDURE | Dung dịch nhũ tương tích điện dương bảo vệ bề mặt nhãn cầu khi ca không có thủ thuật/phẫu thuật can thiệp bề mặt nhãn cầu | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CD25_NO_HLH_OR_TRANSPLANT | Định lượng CD25 (IL-2R) hòa tan khi không có hội chứng thực bào/tăng hoạt tính lympho T/sau ghép tế bào gốc | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CKMB_NO_MYOCARDIAL_INJURY | CK-MB khi không có bệnh tim thiếu máu/cơ tim/đau ngực | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CLOSED_DRAIN_SET_NO_CRANIAL_SURGERY | Bộ dẫn lưu kín khi ca không có phẫu thuật sọ não | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_COAGULATION_NO_SURGERY_TRANSFUSION | Đông máu cơ bản khi không phẫu thuật/truyền máu | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_COLONY_CULTURE_NO_DX | Nuôi cấy cụm tế bào gốc khi ca không có ghép tự thân/suy tủy/bạch cầu mạn dòng tủy | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_COOMBS_NO_HEMOLYSIS | Nghiệm pháp Coombs trực tiếp khi không có tan máu/bất đồng nhóm máu/phản ứng truyền máu | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CORONARY_ANGIOGRAPHY_NO_ISCHEMIC_DX | Chụp động mạch vành khi không có ICD bệnh mạch vành/đau ngực/ngừng tuần hoàn | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CORONARY_CT_NO_DX | Chụp cắt lớp vi tính động mạch vành khi không có ICD bệnh mạch vành/đau ngực | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CORONARY_MRI | Cộng hưởng từ động mạch vành khi không có ICD Kawasaki/bất thường mạch vành/tim bẩm sinh | 64 | Đối chiếu | 1 | Chờ |
| LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC | Nuôi cấy vi khuẩn nhưng ca không dùng kháng sinh | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL | Nuôi cấy vi nấm nhưng ca không dùng thuốc kháng nấm | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_C_DIFFICILE_NO_DIARRHEA | Clostridium (difficile) khi ca không có ICD tiêu chảy | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_DEEP_BRAIN_STIM_NO_PARKINSON_PROCEDURE | Hệ thống điện cực kích thích não sâu khi ca không có phẫu thuật đặt điện cực sâu điều trị Parkinson | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_DOUBLE_LUMEN_TUBE_NO_HEMOPTYSIS | Đặt nội khí quản 2 nòng khi không có ICD ho máu | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_DSA_EPISTAXIS_NO_DX | Chụp và nút mạch điều trị chảy máu mũi khi không có ICD chảy máu mũi/u vòm | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX | Bơm tắc/tiêm mạch qua da DSA khi không có ICD dị dạng mạch/u máu | 57, 58 | Đối chiếu | 1 | Chờ |
| LAB_NEED_EEG_NO_NEURO_DX | Ghi điện não đồ khi không có chẩn đoán động kinh/tổn thương não | 8 | Đối chiếu | 1 | Chờ |
| LAB_NEED_EGD_WITH_HEART_FAILURE | Nội soi thực quản-dạ dày-tá tràng ở người bệnh suy tim | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER | Định lượng yếu tố XIII khi không có ICD rối loạn đông máu | 71 | Đối chiếu | 1 | Chờ |
| LAB_NEED_FROZEN_SECTION_NO_SURGERY | Sinh thiết tức thì (cắt lạnh) khi không có phẫu thuật cùng ca | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE | HBsAg/HCV Ab test nhanh khi không có bệnh gan | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_HER2_GENE_NO_CANCER | Đột biến gen Her2 khi không có ICD ung thư vú/dạ dày/phổi | 96 | Đối chiếu | 1 | Chờ |
| LAB_NEED_HLA_TYPING_NO_TRANSPLANT | Định type HLA khi ca không có chỉ định/dịch vụ ghép tế bào gốc hoặc ghép tạng | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_HYPERBARIC_OXYGEN_NO_WOUND | Oxy cao áp khi không có ICD vết thương/loét mạn tính | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_HYPOTHERMIA_THERAPEUTIC | Hạ thân nhiệt chỉ huy khi không có ICD ngừng tuần hoàn/tăng thân nhiệt ác tính/bệnh não thiếu oxy | 2 | Đối chiếu | 1 | Chờ |
| LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX | Điện di miễn dịch huyết thanh khi không có ICD tăng gamma globulin/bệnh đơn dòng | 67 | Đối chiếu | 1 | Chờ |
| LAB_NEED_LIPID_PANEL_NO_DISORDER | Bộ mỡ máu khi không có rối loạn lipid máu và không dùng thuốc hạ mỡ máu | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_MRI_LIVER_SPECIFIC_CONTRAST_NO_PLAIN_MRI | Chụp cộng hưởng từ gan với chất tương phản đặc hiệu mô khi ca không có chụp CHT gan thường trước đó | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX | Tập mạnh cơ đáy chậu khi không có ICD sa sinh dục/tiểu-đại tiện không tự chủ | 38 | Đối chiếu | 1 | Chờ |
| LAB_NEED_PICCO_NO_SHOCK | Thăm dò huyết động PiCCO khi không có ICD sốc | 1 | Đối chiếu | 1 | Chờ |
| LAB_NEED_PIVKA_NO_LIVER_TUMOR | PIVKA khi không có khối u gan | 74 | Đối chiếu | 1 | Chờ |
| LAB_NEED_PRO_BNP_NO_HEART_FAILURE | Pro-BNP khi không có chẩn đoán suy tim | 83 | Đối chiếu | 1 | Chờ |
| LAB_NEED_PRO_GRP_NO_SCLC | Pro-GRP khi không có ung thư phổi | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_PULMONARY_VALVE_CONDUIT_NO_DX | Ống van động mạch phổi sinh học khi ca không có ICD bệnh van/thân ĐM phổi hoặc tim bẩm sinh liên quan | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING | Lọc máu hấp phụ resin khi không có ICD ngộ độc | 3 | Đối chiếu | 1 | Chờ |
| LAB_NEED_RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX | Vận động trị liệu hô hấp khi không có ICD bệnh phổi mạn tính | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_RF_ABLATION_NO_ARRHYTHMIA | Điều trị rối loạn nhịp bằng sóng cao tần khi không có ICD rối loạn nhịp | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER | SCC — đối chiếu ung thư biểu mô tế bào vảy và mục đích xét nghiệm | 100 | Đối chiếu | 1 | Chờ |
| LAB_NEED_SPASTICITY_BOTULINUM_PHENOL | Botulinum/Phenol điều trị co cứng cơ khi không có ICD nguyên nhân theo văn bản | 36, 42 | Đối chiếu | 1 | Chờ |
| LAB_NEED_SUBGLOTTIC_ETT_NO_VENTILATION | Ống nội khí quản có cửa hút trên bóng chèn khi ca không có dịch vụ thở máy | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_SWALLOW_TRAINING_NO_DX | Tập nuốt khi không có ICD phù hợp | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_TEE_NO_CARDIAC_INDICATION | Siêu âm tim qua thực quản khi không có ICD/dịch vụ tim mạch phù hợp | 48 | Đối chiếu | 1 | Chờ |
| LAB_NEED_THALASSEMIA_GENE_TEST | Xét nghiệm gen Thalassemia khi không có ICD Thalassemia | 77, 78 | Đối chiếu | 1 | Chờ |
| LAB_NEED_TROPONIN_NO_CARDIAC | Troponin khi không có bệnh tim thiếu máu/cơ tim | — | Đối chiếu | 3 | Chờ |
| LAB_NEED_VIDEO_EEG_NO_EPILEPSY | Điện não đồ video khi không có ICD động kinh | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_VORTEX_BATH_NO_SUDECK | Bồn xoáy/bể sục khi không có ICD hội chứng Sudeck/mỏm cụt đau | — | Đối chiếu | 1 | Chờ |
| LAB_NEED_Y90_MICROSPHERE_NO_LIVER_CANCER | Hạt vi cầu Y-90 khi ca không có ung thư gan nguyên phát hoặc thứ phát chưa di căn ngoài gan | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE | Thuốc tê/mê tính riêng cùng ngày phẫu thuật, thủ thuật | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS | Thuốc chống đông tính riêng cùng thận nhân tạo | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN | Vi khuẩn nuôi cấy cùng vi khuẩn nhuộm soi | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE | Khí máu cùng điện giải đồ/lactat/calci ion hóa | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_CBC_WITH_HEMATOGRAM | Tổng phân tích tế bào máu cùng huyết đồ | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_CBC_WITH_MANUAL_PLATELET | Tổng phân tích tế bào máu cùng số lượng tiểu cầu thủ công | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR | Chlamydia test nhanh cùng nhuộm soi viêm âm đạo | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_DENGUE_NS1_WITH_IGM_IGG | Dengue NS1Ag cùng IgM/IgG thực hiện đồng thời | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY | Nhuộm Giemsa phát hiện H. pylori cùng nội soi dạ dày có sinh thiết | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY | H. pylori Ag test nhanh cùng nội soi dạ dày/tá tràng | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE | VTYT tiêm truyền tính riêng cùng dịch vụ tiêm/truyền | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM | Calci ion hóa cùng calci toàn phần | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_MRI_CONTRAST_IN_PRICE | Thuốc cản quang từ tính tính riêng cùng chụp cộng hưởng từ có thuốc | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_OXYGEN_WITH_VENTILATOR | Oxy cùng thở máy | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_OXYTOCIN_IN_DELIVERY | Oxytocin tính riêng cùng đỡ đẻ/mổ lấy thai | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_RETICULOCYTE_WITH_HEMATOGRAM_MARROW | Hồng cầu lưới cùng huyết đồ hoặc tủy đồ | — | Đối chiếu | 0 | Chờ |
| LAB_PAIR_VITAMIN_K1_IN_DELIVERY | Vitamin K1 cùng đẻ thường/mổ lấy thai | — | Đối chiếu | 1 | Chờ |
| LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE | Cartridge tính riêng cùng xét nghiệm Xpert MTB/RIF | — | Đối chiếu | 1 | Chờ |
| LAB_PROCALCITONIN_OVER_ONCE_PER_DAY | Procalcitonin thanh toán quá 1 lần trong ngày y lệnh | — | Đối chiếu | 3 | Chờ |
| LIMIT_EXCEEDED | Vượt giới hạn số lượng | — | Đối chiếu | 3 | Chờ |
| NOT_CONCURRENT | DVKT không thanh toán đồng thời | — | Đối chiếu | 2 | Chờ |
| PRICE_ABOVE_NQ | Đơn giá vượt giá NQ | — | Đối chiếu | 6 | Chờ |
| PTTT_ENDODONTIC_NO_XRAY | Điều trị tủy răng không có phim X-quang răng | — | Đối chiếu | 1 | Chờ |
| PTTT_MULTI_PROCEDURE_RATIO | Đối chiếu tỷ lệ thanh toán nhiều phẫu thuật/thủ thuật cùng ngày | — | Đối chiếu | 1 | Chờ |
| PTTT_REPORT_MISMATCH | Tường trình phẫu thuật (XML5) chưa khớp DVKT tính tiền hoặc phương pháp vô cảm | — | Đối chiếu | 1 | Chờ |
| REFERRAL_ONE_YEAR_CONDITION_CHECK | Phiếu chuyển cơ sở KCB giá trị 1 năm không đúng bệnh/điều kiện | — | Đối chiếu | 1 | Chờ |
| REF_CARD_MULTI_PER_PATIENT | Một người bệnh dùng nhiều thẻ BHYT trong cùng thời gian | — | Đối chiếu | 1 | Chờ |
| REF_CARD_OUTSIDE_VALIDITY | Ngày khám nằm ngoài thời hạn giá trị thẻ BHYT | — | Đối chiếu | 1 | Chờ |
| REF_DRUG_GRADE_CONDITION | Thuốc có điều kiện thanh toán theo hạng bệnh viện, cơ sở không thuộc hạng được thanh toán | — | Đối chiếu | 1 | Chờ |
| REF_DRUG_NOT_IN_CATALOG | Thuốc không có trong danh mục thuốc của cơ sở | — | Đối chiếu | 2 | Chờ |
| REF_EQUIP_INSPECTION_EXPIRED | Thực hiện bằng máy đã hết hạn kiểm định | — | Đối chiếu | 2 | Chờ |
| REF_EQUIP_NO_DEVICE | Dịch vụ cận lâm sàng không có mã máy thực hiện | — | Đối chiếu | 3 | Chờ |
| REF_EQUIP_OVER_CAPACITY | Số lượt thực hiện của máy trong ngày vượt công suất | — | Đối chiếu | 1 | Chờ |
| REF_EQUIP_UNKNOWN_DEVICE | Mã máy không có trong danh mục thiết bị | — | Đối chiếu | 2 | Chờ |
| REF_LAB_METFORMIN_LOW_EGFR | Metformin khi độ lọc cầu thận ước tính dưới 60 | — | Đối chiếu | 1 | Chờ |
| REF_PTTT_GT_PRICE_AVAILABLE | Phẫu thuật có gây tê nhưng thanh toán mã không GT (giá gây mê cao hơn giá gây tê) | — | Đối chiếu | 1 | Chờ |
| REF_PTTT_NO_ANESTHESIA_PRICE | Gây tê tính kèm phẫu thuật chưa có giá gây tê | — | Đối chiếu | 1 | Chờ |
| REF_STAFF_LICENSE_EXPIRED | Nhân viên y tế thực hiện khi chứng chỉ hành nghề đã hết hạn | — | Đối chiếu | 1 | Chờ |
| REF_STAFF_NOT_BHYT_REGISTERED | Người thực hiện không có trong danh sách nhân sự đăng ký KCB BHYT tại ngày thực hiện | — | Đối chiếu | 2 | Chờ |
| REF_STAFF_OTHER_SITE | Đối chiếu đăng ký hành nghề tại nhiều cơ sở | — | Đối chiếu | 1 | Chờ |
| REF_STAFF_OUT_OF_SCOPE | Người hành nghề thực hiện kỹ thuật ngoài phạm vi hành nghề | — | Đối chiếu | 2 | Chờ |
| REF_STAFF_REG_DEPT_MISMATCH | Người thực hiện đăng ký KCB BHYT ở khoa khác với khoa của dòng chi phí | — | Đối chiếu | 1 | Chờ |
| REF_STAFF_REG_TIME_OUTSIDE | Thực hiện ngoài khung giờ/ngày làm việc đã đăng ký KCB BHYT | — | Đối chiếu | 1 | Chờ |
| REF_STAFF_UNKNOWN | Mã nhân viên y tế không có trong danh mục nhân viên của cơ sở | — | Đối chiếu | 1 | Chờ |
| REF_VTYT_NOT_IN_CATALOG | VTYT không có trong danh mục VTYT của cơ sở | — | Đối chiếu | 1 | Chờ |
| REF_VTYT_NO_PROCEDURE | VTYT ngoài cơ cấu giá phẫu thuật/thủ thuật nhưng ca không có phẫu thuật/thủ thuật | — | Đối chiếu | 1 | Chờ |
| REF_VTYT_OVER_LIMIT | Thuốc/VTYT vượt định mức theo danh mục của cơ sở | — | Đối chiếu | 1 | Chờ |
| REF_VTYT_PAY_SEPARATELY | VTYT ghi chú không thanh toán riêng nhưng đề nghị thanh toán | — | Đối chiếu | 1 | Chờ |
| SINUS_SURGERY_WITH_NASAL_POLYP | Cắt polyp mũi tính thêm trong PTNS mở xoang | — | Đối chiếu | 2 | Chờ |
| TECHNIQUE_NOT_APPROVED_FOR_DEPT | Kỹ thuật chưa duyệt cho khoa | — | Đối chiếu | 3 | Chờ |
| THYROID_US_WITH_NECK_US | Siêu âm tuyến giáp cùng siêu âm hạch cổ/phần mềm cổ | — | Đối chiếu | 2 | Chờ |
| TRIGGER_FINGER_STEROID_CONTRA | Tiêm corticoid tại chỗ ngón tay lò xo khi có nhiễm khuẩn tại chỗ hoặc đang dùng thuốc chống đông | — | Đối chiếu | 1 | Chờ |
| TRIGGER_FINGER_STEROID_OVER_3_PER_YEAR | Tiêm corticoid tại chỗ ngón tay lò xo quá ba đợt trong 12 tháng | — | Đối chiếu | 1 | Chờ |
| VTYT_DVKT_LINK_MISMATCH | VTYT không khớp mã DVKT liên kết hoặc quy định thanh toán | — | Đối chiếu | 1 | Chờ |
| VTYT_IOL_OVER_EYES | Thủy tinh thể nhân tạo nhiều hơn 2 trong một đợt | — | Đối chiếu | 2 | Chờ |
| VTYT_IOL_OVER_PRICE_CAP | Thủy tinh thể nhân tạo vượt mức thanh toán tối đa | — | Đối chiếu | 1 | Chờ |
| VTYT_IV_CATHETER_OVER_DAYS | Kim luồn nhiều hơn số ngày dùng thuốc/giường của đợt điều trị | — | Đối chiếu | 1 | Chờ |
| VTYT_OVERLAP_TENDER_MULTI_PRICE | Trùng mã/mã hiệu VTYT qua nhiều giai đoạn hoặc lệch giá thầu | — | Đối chiếu | 1 | Chờ |
| VTYT_OVER_DON_GIA_BH | Đơn giá VTYT vượt mức thanh toán BHYT (DON_GIA_BH) | — | Đối chiếu | 2 | Chờ |
| VTYT_PL01_OVER_PAY_CAP | VTYT có mức thanh toán tối đa tại Phụ lục 01 (stent, khớp nhân tạo, máy tạo nhịp, xi măng, kích thích não sâu): số quỹ thanh toán/đơn giá BHYT vượt mức | — | Đối chiếu | 1 | Chờ |
| VTYT_STENT_MULTI_PAYMENT | Stent mạch vành phủ thuốc: stent thứ 2 trở đi thanh toán theo tỷ lệ/mức trần | — | Đối chiếu | 1 | Chờ |
| VTYT_TENDER_EXPIRED_AT_ORDER | VTYT sử dụng ngoài hiệu lực thầu | — | Đối chiếu | 1 | Chờ |
| VTYT_TOTAL_OVER_45_SALARY | Sàng lọc tổng chi phí VTYT theo ngày so với trần 45 tháng lương cơ sở/lần DVKT | — | Đối chiếu | 3 | Chờ |
| XML_BED_CODE_FORMAT | Mã giường sai định dạng (QĐ 3556) | — | Dữ liệu | 1 | Chờ |
| XML_CHRONIC_VISIT_TYPE_01 | Bệnh mạn tính ghi loại KCB 01 từ 3 lượt/người | — | Đối chiếu | 1 | Chờ |
| XML_COPAY_OVER_6TLCS | Cùng chi trả lũy kế vượt 6 TLCS | — | Đối chiếu | 2 | Chờ |
| XML_DEPT_MAPPING_WARNING | HIS xuất khoa chỉ định thay khoa thực hiện cho CLS (cảnh báo ánh xạ khoa) | — | Dữ liệu | 1 | Chờ |
| XML_DOITUONG_KCB_INVALID | Mã đối tượng KCB không thuộc danh mục QĐ 3276 | — | Đối chiếu | 1 | Chờ |
| XML_DOITUONG_KCB_REDUCED_BENEFIT | Mã đối tượng KCB tự đến không đúng tuyến (không/giảm hưởng BHYT) | — | Đối chiếu | 1 | Chờ |
| XML_FIELD_TOO_LONG | Trường XML vượt độ dài tối đa | — | Dữ liệu | 1 | Chờ |
| XML_HUYEN_NOT_NULL | Mã huyện cư trú phải để null | — | Dữ liệu | 1 | Chờ |
| XML_ICD_MAIN_MULTIPLE | Mã bệnh chính có nhiều hơn 1 mã | — | Dữ liệu | 1 | Chờ |
| XML_ICD_OTHER_OVERLAP | Mã bệnh khác trùng mã đã xác định | — | Dữ liệu | 1 | Chờ |
| XML_ICD_SECONDARY_OVER_12 | Mã bệnh kèm theo vượt 12 mã | — | Dữ liệu | 1 | Chờ |
| XML_ICD_SEPARATOR | Mã bệnh phân cách sai (phải dùng ;) | — | Dữ liệu | 2 | Chờ |
| XML_OUTPATIENT_TO_INPATIENT_RATE | Ca khám ngoại trú có cận lâm sàng rồi nhập nội trú chưa ghi đủ loại KCB hoặc mức hưởng | — | Đối chiếu | 1 | Chờ |
| XML_PP_DIEU_TRI_BLANK | Phương pháp điều trị để trống | — | Dữ liệu | 1 | Chờ |
| XML_TOTAL_BALANCE | Tổng chi − chi BH ≠ người bệnh tự trả | — | Dữ liệu | 4 | Chờ |
| XML_TOTAL_DRUG_VTYT_NOT_NULL | T_THUOC hoặc T_VTYT tại XML1 chưa để giá trị null (QĐ 3556) | — | Dữ liệu | 1 | Chờ |
| XML_TRANSFER_IN_INCOMPLETE | Hồ sơ chuyển đến thiếu/không khớp mã đối tượng 1.3 | — | Dữ liệu | 1 | Chờ |
| XML_TRANSFER_OUT_MISMATCH | Nơi chuyển đến không khớp loại ra viện chuyển tuyến | — | Dữ liệu | 1 | Chờ |

<a id="beds"></a>
## Đợt 1 · Tiền giường

Căn cứ cần kiểm chứng trong [kiểm toán nghiệp vụ](legal-audit-2026-12-15.md). Kiểm tra [nội trú](../../src/lib/bhyt-inpatient-rules.ts), [nằm ghép](../../src/lib/bhyt-shared-bed.ts) và [tổng hợp](../../src/lib/bhyt-risk-aggregate.ts). Với cùng line_id, giữ tổng thô và cận dưới riêng. Không dùng tổng thô để giảm trừ khi nhiều phát hiện có tiền. Thiếu số tiền phải giữ null.

Rà luồng B ngày 15/12/2026 (Logic Hash sau sửa `dfc8a9d567a3c0b8`). Căn cứ đối chiếu: TT 39/2024/TT-BYT Điều 1 khoản 4 (bổ sung Điều 4c TT 35/2016), bản gốc trên vbpl.vn, hiệu lực 01/01/2025, Điều 2 chuyển tiếp cho người bệnh vào viện trước ngày đó; QĐ 3556/QĐ-BYT trường TYLE_TT_DV, MA_GIUONG, MA_LOAI_RV. Chưa tìm thấy văn bản sửa Điều 4c đến 15/12/2026. "Sẵn sàng ký" nghĩa là logic khớp văn bản gốc ở mức cảnh báo đối chiếu; chưa phải ký nghiệm thu. Người ký ghi tên, ngày vào nhật ký.

| Mã | Đối chiếu trước khi duyệt | Tiền | Kết quả rà B | Căn cứ và lý do |
|---|---|---|---|---|
| BED_STATISTICAL_EXCESS | Ngày vào, ra, kết quả điều trị mâu thuẫn và ngoại lệ +1 | Đối chiếu hồ sơ | Đạt | 4c.1a–b: ngày ra − ngày vào; +1 khi tử vong, nặng lên xin về hoặc chuyển cơ sở, hoặc qua cấp cứu rồi chuyển cơ sở. Code nới thêm khi KET_QUA_DTRI = 4 hoặc thiếu mã nên chỉ có thể báo thiếu, không báo sai. Không tính tiền. |
| BED_SHORT_STAY | Mốc 240 phút, 24 giờ, loại giường và cấp cứu | Đối chiếu hồ sơ | Đạt | 4c.1c–d: trên 4 giờ đến dưới 24 giờ tính 1 ngày; từ 4 giờ trở xuống không tính giường nội trú, áp cho mọi ca, không riêng cấp cứu. Văn bản không nói về giường lưu (MA_NHOM 16) nên ca chỉ có giường lưu cần đối chiếu riêng. Chưa tính tiền dù ca ≤ 4 giờ có căn cứ trừ toàn bộ. |
| BED_FOLDING_FULL_PRICE | Mã K, nguồn thành tiền BH và tỷ lệ đã trả | Kiểm tra công thức | Đạt sau sửa | 4c khoản 13: băng ca, giường gấp 50%; QĐ 3556 TYLE_TT_DV ghi 50. Đã sửa: trước chỉ bắt tỷ lệ 100%, nay bắt mọi tỷ lệ trên 50%, tiền = thành tiền BH × (tỷ lệ − 50%) / tỷ lệ. Mã giường chuẩn QĐ 3556 không còn ký hiệu K nên chỉ nhận diện được file mã cũ. |
| BED_MULTI_DEPT_DAY_OVER | Hai khoa, từ ba khoa, 240/241 phút và tổng phân bổ XML3 | Kiểm tra công thức | Đạt | 4c.2: hai khoa mỗi khoa ½ ngày; từ ba khoa lấy trung bình giá cao nhất và thấp nhất trong các khoa nằm trên 4 giờ. Khớp cách ghi SL 0,5 và TYLE_TT_DV của QĐ 3556. Phân bổ tiền về dòng là quy ước, tổng ngày theo văn bản. |
| BED_NO_CARE_DAY | Ngày thiếu thuốc hoặc DVKT và dữ liệu nhóm bị thiếu | Đối chiếu hồ sơ | Chưa rõ căn cứ | Nguồn gần nhất: CV 4262/BHXH-CSYT ngày 28/10/2016 Mục 1 khoản 1.5 (ngày không được điều trị, chăm sóc đầy đủ thì không tính), dẫn TT 28/2014/TT-BYT chỉ tiêu 20; sổ tay giám định BHXH (GIƯỜNG #15) lấy ngày có y lệnh thuốc/DVKT làm thước đo. Định nghĩa hiện hành TT 20/2019/TT-BYT chỉ tiêu 16 (slide tập huấn 2026 dẫn cùng TT 39/2024) tính ngày điều trị khi có ít nhất một trong theo dõi, chẩn đoán, điều trị hoặc chăm sóc, nên ngày không có thuốc/DVKT chưa chắc sai. TT 39/2024 Điều 4c không có điều kiện này. Giữ cảnh báo không tiền. |
| BED_EARLY_DISCHARGE | Xác minh căn cứ mốc 09 giờ | Đối chiếu hồ sơ | Chưa rõ căn cứ | Mốc 09 giờ chỉ có trong sổ tay giám định BHXH (GIƯỜNG #20): trừ 1 ngày giường cuối khi ra trước 09 giờ và ngày y lệnh thuốc/PTTT cuối khác ngày ra; điều kiện này khớp code. Sổ tay dẫn Chỉ thị 25/CT-BYT ngày 21/12/2020 mục 1.b, nhưng mục đó chỉ nói không chỉ định nội trú khi không thực sự cần, không có mốc giờ. Điều 4c không có mốc 9 giờ; ngày ra − ngày vào đã do mã thống kê thừa kiểm. Giữ cảnh báo không tiền hoặc tắt. |
| BED_SURGICAL_PRICE_BEFORE_SURGERY | Ngày thực hiện, chỉ định và mổ nơi khác | Đối chiếu hồ sơ | Đạt | 4c khoản 14: có chỉ định mổ nhưng phải điều trị trước thì áp giá giường nội khoa tương ứng. Cảnh báo mức thấp, không tính tiền, mô tả nêu ngoại lệ mổ nơi khác. |
| BED_SURGICAL_PRICE_NO_PROCEDURE | Phân loại thủ thuật và hồ sơ chuyển đến | Đối chiếu hồ sơ | Đạt | 4c.3: giá ngoại khoa gắn với sau phẫu thuật, cơ sở nhận chuyển được tính số ngày còn lại. Chỉ chạy khi ca có MA_NHOM, mô tả nêu ngoại lệ chuyển đến. Không tính tiền. |
| BED_SURGICAL_PRICE_OVER_10_DAYS | Mổ lại, ngày thứ 10/11 và thời gian ở cơ sở trước | Đối chiếu hồ sơ | Đạt | 4c.3: tối đa 10 ngày sau phẫu thuật, từ ngày thứ 11 áp giá nội khoa; văn bản không nói ngày mổ là ngày 0 hay 1, code báo từ ngày mổ + 11 nên có thể sót 1 ngày, không báo sai. Mổ lại tính lại từ lần mổ gần nhất. Dòng giường nhiều ngày bắt đầu trước ngày 11 chưa được tách. |
| BED_OVER_CAPACITY | Sổ sử dụng giường, lượt nối tiếp, giường ngừng dùng và hiệu lực theo khoa | Đối chiếu hồ sơ | Đạt | 4c.4a: 01 người/01 giường; TT 39/2024 Điều 2 yêu cầu hợp đồng ghi số giường. Số giường thực kê lấy từ cấu hình theo kỳ hiệu lực. Chỉ sàng lọc, không quy giảm trừ cho lượt nào. |
| BED_SHARED_UNDERPAID_RATIO | So sánh 33% với 1/3, phạm vi CV 644, ghép đồng thời và số lượng lẻ | Kiểm tra công thức | Đạt | 4c.4b: ghép 2 người 1/2, từ 3 người 1/3, điều kiện "cùng một thời điểm". Người duyệt quyết định ngày 15/12/2026 giữ mốc trùng trên 4 giờ theo CV 644, nên ca trùng dưới 4 giờ không bị bắt. Rà lại cùng ngày: không tìm thấy bản gốc CV 644 trên Drive lẫn web nên không xác nhận được còn hiệu lực; TT 22/2023/TT-BYT Điều 6 khoản 4, TT 39/2024 Điều 4c khoản 4, sổ tay giám định BHXH (GIƯỜNG #22) và slide tập huấn 2026 đều chỉ ghi "cùng một thời điểm", không có mốc 4 giờ. QĐ 3556 ghi 33 cho 1/3 nên so 33 đúng chuẩn dữ liệu. Tiền nhân thêm mức hưởng (phần quỹ), khác các mã giường khác dùng chi phí đề nghị BHYT. |
| BED_DELIVERY_OVER_NORM | Đẻ thường, mổ lấy thai và ngoại lệ biến chứng | Đối chiếu hồ sơ | Chưa rõ căn cứ | Định mức 3 ngày đẻ thường, 5–7 ngày mổ lấy thai chỉ có trong sổ tay giám định BHXH (GIƯỜNG #10, #11; cơ sở thanh toán ghi "Định mức"); các bảng tổng hợp chuyên đề quy về 339/GĐB-NVGĐ2 ngày 13/9/2018, là văn bản nội bộ ngành BHXH, chưa thấy bản gốc. Không có văn bản BYT nào đặt định mức này; Điều 4c không có. Giữ cảnh báo không tiền. |

Tìm căn cứ bổ sung ngày 15/12/2026 cho 4 mã chưa rõ và CV 644. Drive: sổ tay "TH chuyên đề giám định BHYT 450" (sheet GIƯỜNG), Tổng hợp chuyên đề Lớp T10.2024, TTH đến 2.2025, TH chuyên đề Tỉnh T7–8/2026, slide "Buổi 2 - Hướng dẫn thanh toán BHYT KB và Ngày Giường" (2026), tìm toàn văn "644/TTKS", "8216", "nằm ghép", "trước 9 giờ". Web: vbpl.vn, thuvienphapluat.vn, luatvietnam.vn, hoatieu.vn, cổng BHXH Việt Nam và BHXH tỉnh. Sổ tay và slide là tài liệu nghiệp vụ thứ cấp, không phải văn bản quy phạm; 339/GĐB-NVGĐ2 là văn bản nội bộ BHXH. Không đổi logic mã nào sau lần rà này.

Đối chiếu bản kiểm toán tiền giường từ công cụ khác (người duyệt gửi ngày 15/12/2026) với code tại 6ec008a1: (1) số ngày giường bị nhân tỷ lệ thanh toán: đã sửa từ commit 02ec4bc, mã thống kê thừa và nằm ngắn dùng tổng số lượng thô (`rawBedTotal`); (2) loại trừ sớm theo giá mọi khoa khi từ ba khoa: đã sửa từ 02ec4bc và 9e824c1, bước loại trừ sớm chỉ áp cho hai khoa, từ ba khoa chỉ xét khoa nằm trên 4 giờ, có test biên 240/241 phút; (3) nằm ghép thiếu kiểm ngày giờ sai, mã người bệnh không xác định, đoạn giường chia nhỏ: đã có, kèm test ngày giờ không hợp lệ và test gộp đoạn liền nhau trước khi áp mốc 4 giờ; (4) trùng tiền trên một dòng: đã có cận dưới theo dòng trong tổng hợp, có test; (5) ngoại khoa không phẫu thuật nêu ngoại lệ mổ nơi khác, vượt công suất dùng số giường thực kê theo kỳ hiệu lực: đã có. Không điểm nào cần sửa logic. KT251 trong code là tên chuyên đề giám định gắn với CV 644; không tìm thấy văn bản KT251 hay CV 8216 trên Drive lẫn web.

Chồng lấn trên cùng dòng XML3: băng ca bị loại khỏi mã nhiều khoa và mã nằm ghép nên không cộng trùng. Mã nhiều khoa và mã nằm ghép có thể cùng có tiền trên một dòng; [tổng hợp](../../src/lib/bhyt-risk-aggregate.ts) giữ cận dưới theo dòng và đánh dấu không chính xác, đã có test. Các mã còn lại không tính tiền.

<a id="log"></a>
## Nhật ký duyệt

| Mã hoặc DM2 | Cổng | Bằng chứng và hiệu lực | SHA | Kết quả | Người duyệt | Ngày |
|---|---|---|---|---|---|---|
| Đợt 1 | G4–G5 | Kiểm thử chồng lấn cùng dòng và tiền chưa xác định | 3e75bb95 + test đi kèm | Chờ đối soát hồ sơ | — | — |
| Đợt 1 · 13 mã giường | G1–G5 | TT 39/2024 Điều 4c bản gốc vbpl.vn, QĐ 3556 TYLE_TT_DV; 9 đạt (1 sau sửa băng ca; nằm ghép giữ mốc 4 giờ theo quyết định người duyệt 15/12/2026), 4 chưa rõ căn cứ | 6ec008a1 + sửa băng ca, Logic Hash dfc8a9d5 | Sẵn sàng để ký 9 mã | Chờ người duyệt | 2026-12-15 |
| Đợt 1 · 4 mã giường chưa rõ + CV 644 | G1 | Tìm thêm trên Drive và web: chỉ có sổ tay giám định BHXH, CV 4262/BHXH-CSYT 2016, CT 25/CT-BYT 2020, 339/GĐB-NVGĐ2 (nội bộ); không thấy CV 644, CV 8216 | Logic Hash dfc8a9d5 | Vẫn chưa rõ căn cứ 4 mã | Chờ người duyệt | 2026-12-15 |
