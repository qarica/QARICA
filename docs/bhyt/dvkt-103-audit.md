# Rà soát 103 chuyên đề DVKT có điều kiện — trạng thái logic engine

Nguồn: `docs/bhyt/acceptance-matrix.md` (103 chuyên đề, đối chiếu mã quy tắc) + văn bản điều kiện thanh toán trong thư viện chuyên đề (TT 35/2016/TT-BYT, TT 39/2024/TT-BYT).

Phân loại: **CÓ QUY TẮC** = có ít nhất một quy tắc runtime gắn với chuyên đề (kiểm tra ICD/số lần/cặp dịch vụ; ánh xạ ICD suy từ tên bệnh trong văn bản, chưa DATA_VERIFIED trên file thật, mức LOW, không tính tiền). **CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ** = điều kiện nằm ở hồ sơ lâm sàng/kết quả trước đó, engine chưa kết luận được từ file HIS — ghi rõ dữ liệu cần.

Tổng: 103 chuyên đề — **70 có quy tắc**, **33 cần dữ liệu ngoài dòng chi phí** (không bịa mã ICD / điều kiện).

| STT | Chuyên đề | Quy tắc runtime | Trạng thái | Còn thiếu / dữ liệu cần |
|---|---|---|---|---|
| 103 | Bơm rửa phế quản | DVKT_PAIR_BRONCHIAL_LAVAGE_WITH_BRONCHOSCOPY | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 18 | Các dịch vụ kỹ thuật phục hồi chức năng | DVKT_REHAB_DAILY | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 51 | Các dịch vụ kỹ thuật: Siêu âm trong lòng mạch hoặc Đo dự trữ lưu lượngđộng mạch vành FFR/Siêu âm trong lòng mạch vành (iVUS)/Đo phân suất dự trữ lưu lượng vành (FFR)/ Siêu âm nội mạch | DVKT_CORONARY_SUPPORT | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 46 | Các DVKT châm tê | DVKT_PAIR_ACUPUNCTURE_ANESTHESIA_WITH_SURGERY | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 45 | Các DVKT châm, cứu | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Cần đối chiếu điều kiện theo văn bản. Dữ liệu cần: Hồ sơ lâm sàng |
| 101 | Các xét nghiệm giải phẫu bệnh | DVKT_BIOPSY_WITHOUT_PATHOLOGY | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 53 | Chụp cắt lớp vi tính động mạch vành | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện là kết quả thăm dò (gắng sức/siêu âm tim) và chỉ định lâm sàng. Dữ liệu cần: Kết quả thăm dò trước đó trong hồ sơ |
| 63 | Chụp cộng hưởng từ bệnh lý cơ tim có tiêm thuốc tương phản | LAB_NEED_CARDIAC_MRI_MYOCARDIUM | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 64 | Chụp cộng hưởng từ động mạch vành | LAB_NEED_CORONARY_MRI | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 62 | Chụp cộng hưởng từ gan với chất tương phản đặc hiệu mô | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: đã chụp CHT gan thường nhưng chưa xác định bản chất khối u. Dữ liệu cần: Phiếu CHT gan trước đó cùng đợt (dịch vụ liên quan) — chưa có logic đối chiếu hai lần chụp |
| 60 | Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh | LAB_NEED_CARDIAC_MRI_CONGENITAL | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 59 | Chụp cộng hưởng từ tim đánh giá các bệnh lý tim bẩm sinh có tiêm thuốc tương phản | LAB_NEED_CARDIAC_MRI_CONGENITAL | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 61 | Chụp cộng hưởng từ tim đánh giá khuếch tán sức căng | LAB_NEED_CARDIAC_MRI_MYOCARDIUM | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 66 | Chụp động mạch vành | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Danh sách ≥9 chỉ định lâm sàng (ST chênh lên, đau thắt ngực, rối loạn nhịp…), nhiều nhánh không có mã ICD tương ứng 1–1. Dữ liệu cần: Hồ sơ lâm sàng/ECG; văn bản gốc đầy đủ (ý i trở đi bị cắt trong nguồn) |
| 54 | Chụp và nút mạch điều trị chảy máu mũi số hóa xóa nền | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Chỉ định: dị dạng mạch/u vòm họng không đáp ứng điều trị khác. Dữ liệu cần: Hồ sơ điều trị trước; ánh xạ ICD cần xác nhận |
| 55 | Chụp và nút mạch tiền phẫu các khối u số hóa xóa nền | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: khối u có chỉ định phẫu thuật, tăng sinh mạch. Dữ liệu cần: Hồ sơ phẫu thuật dự kiến, kết quả hình ảnh |
| 85 | Clostridium nuôi cấy, định danh/Clostridium difficile miễn dịch tự động | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: tiêu chảy nghi C. difficile sau kháng sinh. Dữ liệu cần: Cần dữ liệu kháng sinh trước đó + triệu chứng |
| 86 | CMV Real-time PCR | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: nhiều bệnh cảnh nghi CMV (não, gan, mắt, ghép…). Dữ liệu cần: Nghi ngờ lâm sàng không có mã ICD riêng |
| 10 | Đặt nội khí quản 2 nòng | DVKT_LUNG_SUPPORT | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 6 | Đặt nội khí quản có cửa hút trên bóng chèn | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: tiên lượng thở máy >48 giờ. Dữ liệu cần: Tiên lượng không có trong dữ liệu dòng chi phí |
| 67 | Điện di miễn dịch huyết thanh | LAB_NEED_IMMUNOELECTROPHORESIS_NO_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 8 | Điện não đồ video | LAB_NEED_EEG_NO_NEURO_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 40 | Điều trị bằng bồn xoáy hoặc bể sục | DVKT_WHIRLPOOL_OVER_CASE_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 58 | Điều trị bơm tắc mạch trực tiếp qua da số hóa xóa nền | LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 7 | Điều trị rối loạn nhịp tim phức tạp bằng sóng cao tần | DVKT_COMPLEX_RF_RECORD | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 57 | Điều trị tiêm trực tiếp qua da số hóa xóa nền | LAB_NEED_DSA_VASCULAR_MALFORMATION_NO_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 68 | Định danh kháng thể bất thường | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: kết quả sàng lọc dương tính. Dữ liệu cần: Kết quả xét nghiệm sàng lọc (không có trong dòng chi phí) |
| 69 | Định lượng CD25 (IL2R) hòa tan trong huyết thanh bằng kỹ thuật ELISA | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: hội chứng thực bào tế bào máu/tăng hoạt tính T/sau ghép. Dữ liệu cần: ICD hội chứng thực bào (D76.1) cần xác nhận; chưa có nguồn mã |
| 70 | Định lượng gen bệnh máu ác tính bằng kỹ thuật Real - Time PCR | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: theo dõi điều trị người đã xác định đột biến bằng định tính. Dữ liệu cần: Cần xét nghiệm định tính trước đó |
| 84 | Định lượng HbA1c [Máu] để xác định phác đồ điều trị hoặc để đánh giá kết quả điều trị bệnh đái tháo đường | LAB_INTERVAL_HBA1C_90D | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 74 | Định lượng PIVKA | LAB_NEED_PIVKA_NO_LIVER_TUMOR | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 83 | Định lượng Pro-BNP | LAB_NEED_PRO_BNP_NO_HEART_FAILURE | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 100 | Định lượng SCC (Squamous cell carcinoma antigen)[Máu] | LAB_NEED_SCC_NOT_CERVIX_LUNG_CANCER | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 71 | Định lượng yếu tố XIII (Tên khác: Định lượng yếu tố ổn định sợi huyết) | LAB_NEED_FACTOR_XIII_NO_COAG_DISORDER | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 72 | Định type HLA cho 1 locus (Locus A, hoặc Locus B, hoặc Locus C, hoặc Locus DR, hoặc Locus DQ) bằng kỹ thuật PCRSSP | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: có chỉ định ghép tế bào gốc/tạng. Dữ liệu cần: Chỉ định ghép trong hồ sơ |
| 73 | Định type HLA độ phân giải cao cho 1 locus (Locus A, hoặc Locus B, hoặc Locus C, hoặc Locus DR, hoặc Locus DQ, hoặc Locus DP) bằng kỹ thuật PCR-SSO | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: có chỉ định ghép tế bào gốc/tạng. Dữ liệu cần: Chỉ định ghép trong hồ sơ |
| 43 | Đo áp lực bàng quang bằng cột thước nước | LAB_NEED_BLADDER_PRESSURE_NEURO | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 44 | Đo áp lực bàng quang bằng máy niệu động học | LAB_NEED_BLADDER_PRESSURE_NEURO | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 11 | Đo biến đổi thể tích toàn thân - Body Plethysmography | LAB_NEED_BODY_PLETHYSMOGRAPHY_NO_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 9 | Đo đa ký hô hấp | DVKT_SLEEP_SUPPORT | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 105 | Ghép vật liệu thay thế da điều trị vết thương, vết bỏng | DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 2 | Hạ thân nhiệt chỉ huy | LAB_NEED_HYPOTHERMIA_THERAPEUTIC | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 87 | HBV đo tải lượng Realtime PCR; HBV đo tải lượng hệ thống tự động | LAB_INTERVAL_HBV_VIRAL_LOAD_90D | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 93 | HBV kháng thuốc giải trình tự gene | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: đang điều trị theo hướng dẫn nhưng nghi kháng thuốc. Dữ liệu cần: Phác đồ điều trị và thời gian — cần dữ liệu thuốc ARV/HBV |
| 88 | HCV đo tải lượng Realtime PCR; HCV đo tải lượng hệ thống tự động | LAB_INTERVAL_HCV_VIRAL_LOAD_140D | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 92 | HCV genotype giải trình tự gene | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: DVKT HCV genotype real-time PCR không xác định được. Dữ liệu cần: Kết quả PCR trước đó |
| 89 | Helicobacter pylori nuôi cấy, định danh và kháng thuốc | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: >15 ngày sau điều trị KS vẫn dương tính. Dữ liệu cần: Ngày điều trị diệt H. pylori trước đó (ngoài đợt) |
| 91 | HIV kháng thuốc giải trình tự gene | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: đang điều trị theo hướng dẫn nhưng nghi kháng thuốc. Dữ liệu cần: Phác đồ điều trị và thời gian — cần dữ liệu thuốc ARV/HBV |
| 107 | Khâu cầm máu, thắt mạch máu để cấp cứu chảy máu trong bỏng sâu | DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 21 | Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống ngực- thắt lưng TLSO (điều trị cong vẹo cột sống) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 22 | Kỹ thuật sử dụng áo nẹp chỉnh hình cột sống thắt lưng LSO (điều trị cong vẹo cột sống) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 32 | Kỹ thuật sử dụng giày, nẹp chỉnh hình điều trị bệnh lý bàn chân của người bệnh đái tháo đường | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 24 | Kỹ thuật sử dụng giày, nẹp chỉnh hình điều trị các dị tật bàn chân (bàn chân bẹt, bàn chân lõm, bàn chân vẹo trong, bàn chân vẹo ngoài...) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 31 | Kỹ thuật sử dụng nẹp bàn chân FO | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 34 | Kỹ thuật sử dụng nẹp chỉnh hình tư thế chân, tay cho bệnh nhân sau bỏng | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 33 | Kỹ thuật sử dụng nẹp chỉnh hình tư thế cổ cho bệnh nhân sau bỏng | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 30 | Kỹ thuật sử dụng nẹp cổ bàn chân AFO | DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 23 | Kỹ thuật sử dụng nẹp cổ bàn tay WHO | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 20 | Kỹ thuật sử dụng nẹp dạng khớp háng (SWASH) | DVKT_ORTHOSIS_PER_COURSE_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 29 | Kỹ thuật sử dụng nẹp gối cổ bàn chân KAPHO | DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 28 | Kỹ thuật sử dụng nẹp trên gối có khớp háng HKAFO | DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 19 | Kỹ thuật sử dụng tay giả dưới khuỷu/trên khuỷu; Sử dụng chân giả trên gối/dưới gối/tháo khớp háng. | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: số lần theo loại tay/chân giả và đợt hướng dẫn đầu tiên. Dữ liệu cần: Phân loại tay giả thẩm mỹ/chức năng và đợt đầu |
| 25 | Kỹ thuật tập sử dụng và điều khiển xe lăn | DVKT_WHEELCHAIR_TRAINING_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 35 | Kỹ thuật tập tay và bàn tay cho người bệnh liệt nửa người và liệt tủy | DVKT_REHAB_HAND_VISIT_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 108 | Làm lại thành âm đạo, tầng sinh môn | DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 104 | Lập trình máy tạo nhịp tim | DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 3 | Lọc máu hấp phụ bằng quả lọc resin | LAB_NEED_RESIN_HEMOPERFUSION_NO_POISONING | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 102 | Nhuộm PAS Periodic Acid Schiff | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: không thanh toán bệnh phẩm nạo hút buồng tử cung/ruột thừa. Dữ liệu cần: Loại bệnh phẩm (không có trong dòng chi phí) |
| 76 | Nuôi cấy cụm tế bào gốc (colony forming culture) | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: ghép tự thân hoặc suy tủy/bạch cầu mạn dòng tủy. Dữ liệu cần: Chỉ định ghép; ICD D61/C92.1 cần xác nhận |
| 77 | Phát hiện gen bệnh Thalassemia bằng kỹ thuật PCR-RFLP | LAB_NEED_THALASSEMIA_GENE_TEST | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 79 | Phát hiện kháng thể kháng tiểu cầu bằng kỹ thuật Flowcytometry | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: chỉ định ghép hoặc nghi kháng thể sau truyền tiểu cầu nhiều lần. Dữ liệu cần: Lịch sử truyền tiểu cầu |
| 15 | Phẫu thuật cắt lọc, xử lý vết thương tầng sinh môn phức tạp | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: mức độ tổn thương (dập nát/đứt cơ thắt…). Dữ liệu cần: Mô tả phẫu thuật |
| 14 | Phẫu thuật xử lý vết thương da đầu phức tạp | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: diện tích >5 cm²/vết thương >10 cm. Dữ liệu cần: Mô tả phẫu thuật |
| 36 | Phong bế thần kinh bằng Phenol để điều trị co cứng cơ | LAB_NEED_SPASTICITY_BOTULINUM_PHENOL | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 106 | Rạch hoại tử bỏng giải thoát chèn ép | DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 52 | Siêu âm doppler mạch máu | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: 01 lần không phân biệt bên cho mạch đối xứng. Dữ liệu cần: Phân loại hệ mạch đối xứng từ tên dịch vụ — chưa chuẩn hóa danh mục |
| 109 | Siêu âm Doppler tim | DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 49 | Siêu âm tim 4D | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: để thực hiện phẫu thuật/can thiệp tim mạch. Dữ liệu cần: Dịch vụ phẫu thuật/can thiệp dự kiến cùng đợt — chưa có nguồn bảng dịch vụ |
| 47 | Siêu âm tim cản âm | DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 48 | Siêu âm tim qua thực quản | LAB_NEED_TEE_NO_CARDIAC_INDICATION | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 17 | Sử dụng oxy cao áp điều trị vết thương mạn tính | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: vết thương không liền sau 6 tuần. Dữ liệu cần: Thời gian vết thương |
| 16 | Tắm điều trị người bệnh trong hồi sức, cấp cứu bỏng | DVKT_BURN_BATH_OVER_CASE_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 27 | Tập các chức năng sinh hoạt hằng ngày ADL với các dụng cụ trợ giúp thích nghi | DVKT_ADL_TRAINING_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 38 | Tập mạnh cơ đáy chậu (cơ sàn chậu, Pelvis floor) | LAB_NEED_PELVIC_FLOOR_TRAINING_NO_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 39 | Tập nuốt | DVKT_SWALLOW_SUPPORT, DVKT_SWALLOW_VISIT_COUNT | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 26 | Tập tri giác và nhận thức | DVKT_COGNITIVE_TRAINING_OVER_CAP | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 1 | Thăm dò huyết động theo phương pháp PiCCO | LAB_NEED_PICCO_NO_SHOCK | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 4 | Thẩm tách siêu lọc máu (Hemodiafiltration offline: HDF ON - LINE) | DVKT_HDF_ONLINE_FREQUENCY, HD_WITH_HDF_SAME_DAY, HD_AND_HDF_SAME_MONTH | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 5 | Thở máy xâm nhập hai phổi độc lập | DVKT_LUNG_SUPPORT | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 81 | Thu thập và chiết tách tế bào gốc, máu và các chế phẩm máu để lưu trữ | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: ghép tế bào gốc tự thân. Dữ liệu cần: Chỉ định ghép |
| 41 | Tiêm Botulinum toxine vào cơ thành bàng quang để điều trị bàng quang tăng hoạt động | DVKT_BLADDER_RECORD | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 42 | Tiêm Botulinum toxine vào điểm vận động để điều trị co cứng cơ | LAB_NEED_SPASTICITY_BOTULINUM_PHENOL | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 95 | Vi khuẩn định danh giải trình tự gene | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: không nuôi cấy được/khó nuôi cấy/>15 ngày hoặc chưa định hướng căn nguyên. Dữ liệu cần: Kết quả nuôi cấy trước đó |
| 90 | Vi nấm giải trình tự gene | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: không nuôi cấy được/khó nuôi cấy/>15 ngày hoặc chưa định hướng căn nguyên. Dữ liệu cần: Kết quả nuôi cấy trước đó |
| 94 | Virus giải trình tự gene | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: không nuôi cấy được/khó nuôi cấy/>15 ngày hoặc chưa định hướng căn nguyên. Dữ liệu cần: Kết quả nuôi cấy trước đó |
| 97 | Xét nghiệm đột biến gen BRAF | DVKT_BRAF_RECORD | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 98 | Xét nghiệm đột biến gen EGFR | DVKT_EGFR_RECORD | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 96 | Xét nghiệm đột biến gen Her 2 | LAB_NEED_HER2_GENE_NO_CANCER | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 99 | Xét nghiệm đột biến gen KRAS | DVKT_KRAS_RECORD | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 75 | Xét nghiệm giải trình tự gen | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: không nuôi cấy được/khó nuôi cấy/>15 ngày hoặc chưa định hướng căn nguyên. Dữ liệu cần: Kết quả nuôi cấy trước đó |
| 78 | Xét nghiệm phát hiện đột biến gen thalassemia bằng kỹ thuật PCR | LAB_NEED_THALASSEMIA_GENE_TEST | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 82 | Xét nghiệm và chẩn đoán hóa mô miễn dịch tủy xương cho một dấu ấn (Marker) trên máy nhuộm tự động | LAB_NEED_BONE_MARROW_IHC_NO_HEMATOLOGIC_DX | CÓ QUY TẮC | Ngưỡng/ICD chỉ là chỉ báo; điều kiện đầy đủ cần đối chiếu hồ sơ |
| 80 | Xét nghiệm xác định kháng thể kháng tiểu cầu trực tiếp | — | CẦN DỮ LIỆU NGOÀI DÒNG CHI PHÍ | Điều kiện: chỉ định ghép hoặc nghi kháng thể sau truyền tiểu cầu nhiều lần. Dữ liệu cần: Lịch sử truyền tiểu cầu |

## Đợt 2 (16/12/2026) — sheet "DVKT có điều kiện" (T10.2024), đã đọc 100% (≈17.500 ký tự, khoảng 70 mục)
Thêm 11 quy tắc `LAB_NEED_*` (LOW, tiền null, thiếu ICD → không kết luận; ICD ánh xạ do QARICA suy, cần xác nhận, chưa DATA_VERIFIED): chụp ĐM vành, CLVT ĐM vành, sóng cao tần rối loạn nhịp, điện não video, nút mạch chảy máu mũi, đặt NKQ 2 nòng, tắm điều trị bỏng, botulinum bàng quang, oxy cao áp, tập nuốt, bồn xoáy/bể sục.
Chưa dựng (cần dữ liệu ngoài dòng chi phí): CLVT 64–128 dãy (danh sách chỉ định theo tên kỹ thuật, không theo ICD); sinh thiết gan qua TM gan (cần Prothrombin <50); MRI gan chất tương phản đặc hiệu (cần MRI gan trước đó — liên ca); MRI tim khuếch tán (EF <50%); PiCCO “không đáp ứng ≥2 thuốc vận mạch”; HDF online ≤2 lần/3 tháng (liên lượt); đa ký hô hấp (2/3 triệu chứng, bảng Epworth); thở máy 2 phổi độc lập; Hi-Low EVAC (tiên lượng >5 ngày); PT da đầu/tầng sinh môn phức tạp (mô tả phẫu thuật); nội soi khớp, DVKT PHCN (phạm vi hành nghề — cần dữ liệu nhân sự, đang BLOCKED); tiêm khớp ≤3 vị trí/≤3 đợt/12 tháng; tay/chân giả, nẹp (đã có CASE_CAP #878/P2-A một phần).
Nhóm "không thanh toán thêm" (bơm rửa phế quản/NS phế quản, lập trình máy tạo nhịp/ECG, ghép da/bỏng/thay băng, làm lại thành âm đạo/khâu TSM): đã thuộc cơ chế PAIR/EXCLUSION hiện có hoặc cần đối chiếu mã — chưa bổ sung riêng.
