# Liên kết 1.062 chuyên đề ↔ catalog quy tắc (linkTopics)

Tổng 1062; cụm trùng nội dung 110 (221 chuyên đề). Ứng viên tự động CHƯA phải xác nhận.

| Trạng thái | Số |
|---|---|
| COVERED — Đã có quy tắc | 34 |
| PARTIAL — Bao phủ một phần | 93 |
| CANDIDATE — Có ứng viên, chờ xác nhận | 98 |
| NEEDS_DATA — Thiếu dữ liệu cấu hình | 22 |
| NO_RULE — Chưa có quy tắc | 463 |
| MISSING_BASIS — Thiếu căn cứ | 352 |

## Theo nhóm

| Nhóm | COVERED | PARTIAL | CANDIDATE | NEEDS_DATA | NO_RULE | MISSING_BASIS |
|---|---|---|---|---|---|---|
| (không nhóm) | 4 | 2 | 42 | 0 | 40 | 192 |
| Công khám | 0 | 0 | 0 | 0 | 1 | 0 |
| CĐHA -Đề án bệnh mạn tính | 0 | 0 | 0 | 0 | 1 | 0 |
| CĐHA | 0 | 0 | 0 | 0 | 25 | 4 |
| DVKT có điều kiện | 9 | 70 | 0 | 22 | 25 | 0 |
| DVKT cùng tác dụng | 0 | 0 | 0 | 0 | 5 | 0 |
| DVKT | 3 | 4 | 5 | 0 | 78 | 105 |
| Dữ liệu | 1 | 1 | 0 | 0 | 26 | 25 |
| Giường | 0 | 0 | 0 | 0 | 4 | 0 |
| Loại KCB | 0 | 0 | 0 | 0 | 1 | 0 |
| PHCN | 0 | 0 | 0 | 0 | 1 | 0 |
| PTTT | 6 | 0 | 0 | 0 | 26 | 5 |
| PT_TT | 0 | 0 | 0 | 0 | 1 | 0 |
| Thuốc | 0 | 2 | 45 | 0 | 108 | 5 |
| Thăm dò chức năng | 0 | 0 | 0 | 0 | 1 | 0 |
| Tiền Giường | 3 | 3 | 0 | 0 | 12 | 0 |
| Tiền giường | 3 | 5 | 0 | 0 | 9 | 3 |
| Tiền khám | 5 | 5 | 0 | 0 | 6 | 0 |
| VTYT | 0 | 0 | 0 | 0 | 9 | 2 |
| Xét nghiệm - Bệnh MT | 0 | 0 | 0 | 0 | 3 | 0 |
| Xét nghiệm | 0 | 1 | 6 | 0 | 81 | 11 |

## Ứng viên tự động (cần người xác nhận)

| Mã | Nhóm | Chuyên đề | Quy tắc ứng viên |
|---|---|---|---|
|  |  | Alpha chymotrypsin chỉ định sai CV 22098/QLD-ĐK | `LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE` |
|  |  | Alpha chymotrypsin
(Statripsine) | `LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE` |
|  |  | BILIRUBIN GIÁN TIẾP (BIL. I) | `LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT` |
|  |  | BILIRUBIN TRỰC TIẾP (BIL. D) | `LAB_BILIRUBIN_INDIRECT_WITH_TOTAL_DIRECT` |
|  |  | Calci ion hóa 
Calci ion: 
- Calci toàn phần
- Định lượng protein máu: | `LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM` |
|  |  | - Calci toàn phần | `LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM` |
|  | Thuốc | Chỉ định thuốc chứa hoạt chất Gliclazid + metformin (có SĐK VN-14275-11,VN-20575-17) không đúng hướng dẫn của Nhà sản xuất | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED`, `DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED` |
|  | Thuốc | Chỉ định thuốc chứa hoạt chất Glimepirid + metformin (có SĐK:VD-12002-10,VN-20807-17) không đúng hướng dẫn của Nhà sản xuất | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
|  | Thuốc | Chỉ định thuốc chứa hoạt chất Metformin (có SĐK VD-27507-17;VD-27526-17) không đúng hướng dẫn của Nhà sản xuất | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
|  |  | Chỉ định thuốc Glucosamin (40.64) không đúng điều kiện thanh toán của TT20,30 (điều trị thoái hóa khớp gối mức độ nhẹ và trung bình) | `DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA` |
|  | Thuốc | DAPA EMPA – Căn cứ vào tờ HDSD rename, dược thư, dapagliflozin và empagliflozin được chỉ định trong điều trị ĐTĐ tuyp 2, suy thận, suy tim | `DRUG_INDIC_SGLT2_NOT_DM_CKD_HF` |
| XN.KC.0001 | Xét nghiệm | Định lượng HbA1C khoảng cách | `LAB_INTERVAL_HBA1C_90D` |
|  | DVKT | DVKT chưa được cấp có thẩm quyền phê duyệt | `TECHNIQUE_NOT_APPROVED_FOR_DEPT` |
|  |  | DVKT chưa được cấp có thẩm quyền phê duyệt (Thời gian máu chảy Duke) | `TECHNIQUE_NOT_APPROVED_FOR_DEPT` |
|  |  | DVKT thực hiện 02 lần cùng thời gian trên 1 BN (rửa bàng quang+đặt sonde; khám nhi 2 lần) | `DVKT_PAIR_BLADDER_WASH_WITH_CATHETER`, `DVKT_CATHETER_IN_SURGERY` |
|  | Thuốc | ETIROCOXIB CCD – Căn cứ dược thư, tờ HDSD thuốc Etoricoxib chống chỉ định trên bệnh nhân thiếu máu cục bộ. | `DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED` |
|  |  | Fentanyl
Durogesic | `DRUG_INDIC_FENTANYL_PATCH_NOT_CANCER` |
|  | Thuốc | Glucosamin – Căn cứ cột 8 TT20, Glucosamin quỹ bảo hiểm y tế thanh toán điều trị thoái hóa khớp gối mức độ nhẹ và trung bình. | `DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA` |
|  |  | Glutathion | `DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE` |
| XN.SC.0009 | Xét nghiệm | HbsAg test nhanh sai chỉ định | `LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE` |
| XN.CN.0003 | Xét nghiệm | Helicobacter pylori Ag test nhanh | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY` |
| KT01_4 |  | Không thanh toán thêm xét nghiệm Vi khuẩn nhuộm soi khi đã thanh toán xét nghiệm Vi khuẩn nuôi cấy định danh, | `LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN`, `LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC` |
|  | Thuốc | METFORMIN QUALIEU – Căn cứ vào tờ HDSD thuốc, Dược thư QG 2022, liều tối đa tối với metformin dạng bào chế đặc biệt như giải phóng kéo dài,... là 2g/ngày. Nếu tiếp tục kh | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
|  | Thuốc | Permixon – Căn cứ tờ HDSD thuốc, thuốc chỉ định trên bệnh nhân u lành tuyến tiền liệt | `DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH` |
|  |  | Pro-calcitonin
Procalcitonin: 23.0130.1549
- CRP định lượng: 23.9000.1483
- CRPhs: 23.0050.1484 | `LAB_CRP_WITH_PROCALCITONIN` |
|  | Thuốc | Silymarin – Căn cứ tờ HDSD, thuốc Silymarin giúp hỗ trợ điều trị bệnh viêm gan mạn tính, xơ gan và tổn thương gan do nhiễm độc. | `DRUG_INDIC_SILYMARIN_NOT_LIVER` |
|  | Thuốc | TADIMAX – Căn cứ tờ HDSD thuốc, thuốc chỉ định trên bệnh nhân u lành tuyến tiền liệt hoặc u xơ tử cung | `DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH` |
|  |  | Thanh toán các thuốc chứa hoạt chất Omeprazol; Esomeprazol; Pantoprazol; Rabeprazol không đúng các trường hợp quy định Phụ lục I Thông tư số 20/2022/TT-BYT | `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION` |
| TH72 |  | Thanh toán các thuốc chứa hoạt chất "Omeprazol mã chi phí (40.677); Esomeprazol mã chi phí (40.678); Pantoprazol mã chi phí (40.679); Rabeprazol mã chi phí (40.680) không đúng quy định tại Thông tư số 20/2022/TT-BYT | `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION` |
| TH90 |  | Thanh toán chi phí thuốc Tioga (VD-29197-18) trong các trường hợp: đái tháo đường, viêm tắc mật không đúng tờ hướng dẫn sử dụng về chống chỉ định | `DRUG_CONTRA_TIOGA_CONTRAINDICATED` |
| KT104 |  | Thanh toán dịch vụ “Nhuộm Giemsa trên mảnh cắt mô phát hiện HP” không đúng hướng dẫn tại Quyết định số 5199/QĐ-BYT hướng dẫn quy trình kỹ thuật chuyên ngành Giải phẫu bệnh - Tế bào bệnh học | `LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY` |
| KT32 |  | Thanh toán dịch vụ Nội soi dạ dày hoặc tá tràng, không thanh toán thêm dịch vụ Xét nghiệm “Helicobacter pylori Ag test nhanh” và không thanh toán dịch vụ Test HP trên bệnh phẩm huyết thanh, huyết tương, máu toàn phần, khí thở không đúng do Thông tư số 22/2023/TT- BYT không quy định giá dịch vụ này | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY` |
|  |  | Thanh toán dịch vụ Vi khuẩn nuôi cấy định danh, không thanh toán thêm DVKT Vi khuẩn nhuộm soi | `LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN`, `LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC` |
|  | DVKT | Thanh toán DVKT Rửa bàng quang đồng thời Đặt ống sonde bàng quang | `DVKT_PAIR_BLADDER_WASH_WITH_CATHETER`, `DVKT_CATHETER_IN_SURGERY` |
| KT01_3 | DVKT | Thanh toán Phẫu thuật cắt nang thừng tinh một bên, không thanh toán thêm PT thoát vị bẹn | `DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST` |
| KT01_16 | DVKT | Thanh toán Phẫu thuật cắt ruột thừa, Phẫu thuật chửa ngoài tử cung vỡ, Phẫu thuật lấy thai, không thanh toán thêm dịch vụ Dẫn lưu Douglas | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY` |
| KT01_7 | DVKT | Thanh toán "Phẫu thuật khâu lỗ thủng dạ dày tá tràng", không thanh toán thêm Phẫu thuật "mở bụng thăm dò, lau rửa ổ bụng, đặt dẫn lưu" | `DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR` |
|  |  | Thanh toán Phẫu thuật ngoại khoa các loại, không thanh toán thêm Đặt sonde bàng quang | `DVKT_PAIR_BLADDER_WASH_WITH_CATHETER`, `DVKT_CATHETER_IN_SURGERY` |
| TH15 |  | Thanh toán thuốc Acid thioctic đường tiêm chỉ định sử dụng không đúng quy định Thông tư số 20/2022/TT-BYT: “Quỹ bảo hiểm y tế thanh toán điều trị rối loạn cảm giác do bệnh viêm đa dây thần kinh đái tháo đường”. | `DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY` |
| TH62 |  | Thanh toán thuốc Aminoleban chỉ định sử dụng không phù hợp với tờ hướng dẫn sử dụng | `DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY` |
|  |  | Thanh toán thuốc Aminoleban không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng
ký thuốc đã được Bộ Y tế cấp phép | `DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY` |
| TH06 |  | Thanh toán thuốc chứa hoạt chất Amoxicilin + sulbactam không đúng quy định tại Thông tư số 20/2022/TT-BYT: "Quỹ bảo hiểm y tế thanh toán trong điều trị viêm tai giữa hoặc viêm phổi cộng đồng". | `DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ` |
| TH01 |  | Thanh toán thuốc chứa hoạt chất Peptid không đúng quy định tại Thông tư số 20/2022/TT-BYT ((Cerebrolysin, Citicolin, Choline alfoscerat) chỉ định sử dụng đối với người bệnh không mắc các bệnh: bệnh đột quỵ cấp tính; Sau chấn thương và phẫuthuật chấn thương sọ não; Sau phẫu thuật thần kinh sọ não) | `DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE` |
| TH14 |  | Thanh toán thuốc chứa hoạt chất Vinpocetin (đường uống, tiêm) không đúng quy định tại Thông tư số 20/2022/TT-BYT: "Quỹ bảo hiểm y tế thanh toán trong điều trị triệu chứng thần kinh của chứng sa sút trí tuệ do nguyên nhân mạch". | `DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA` |
| TH21 |  | - Thanh toán thuốc có hoạt chất Diacerein không đúng hướng dẫn tại Công văn số 889/QLD-ĐK ngày 24/01/2019 của Cục Quản lý Dược về việc cập nhật thông tin dược lý "Chống chỉ định: bệnh nhân đang mắc các bệnh gan hoặc có tiền sử bệnh gan" - Thanh toán thuốc có hoạt chất Diacerein không đúng nội dung tại cột 8 Phụ lục 01 Thông tư số 20/2022/TT-BYT quy định "Điều trị triệu chứng cho các bệnh nhân thoái hóa khớp hông hoặc gối với tác dụng chậm" | `DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE` |
|  |  | Thanh toán thuốc Diacerein cho bệnh nhân từ 65 tuổi trở lên hoặc không có thoái hóa khớp gối/khớp hông, mắc bệnh gan, không đúng hướng dẫn tại Công văn số 5543/QLD-ĐK ngày 27/3/2015 của Cục Quản lý Dược về cập nhật thông tin dược lý đối với chế phẩm
chứa Diacerein | `DRUG_AGE_MAX_DIACEREIN`, `DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE` |
| TH97 |  | Thanh toán thuốc Diclofenac không đúng điều kiện chỉ định theo nội dung tại Phụ lục III Công văn số 5749/QLD-ĐK ngày 27/4/2017 của Cục Quản lý Dược về cập nhật hướng dẫn sử dụng | `DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED` |
|  |  | Thanh toán thuốc ginkgo biloba chỉ định không đúng các trường hợp quy định Phụ lục I Thông tư số 20/2022/TT-BYT | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` |
| TH19 |  | Thanh toán thuốc ginkgo biloba chỉ định không đúng quy định tại Thông tư số 20/2022/TT-BYT: Điều trị đau do viêm động mạch (đau thắt khi đi), Rối loạn thị giác (bệnh võng mạc do tiểu đường), Tai mũi họng (chóng mặt, ù tai, giảm thính lực), rối loạn tuần hoàn thần kinh cảm giác do thiếu máu cục bộ, hội chứng Raynaud | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` |
|  |  | Thanh toán thuốc hoạt chất Galantamin (uống) không đúng các trường hợp quy định Phụ lục I Thông tư số 20/2022/TT-BYT | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` |
|  |  | Thanh toán thuốc hoạt chất Metformin không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đã được Bộ Y tế cấp phép | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
| TH84 |  | Thanh toán thuốc Lysin+Vitamin+ Khoáng chất (mã 40.1042) chỉ định sử dụng không đúng quy định Thông tư số 20/2022/TT-BYT: "Quỹ bảo hiểm y tế thanh toán điều trị cho trẻ em dưới 6 tuổi suy dinh dưỡng" | `DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY` |
| TH.SC.0019 | Thuốc | Thuốc Acid Thioctic (Meglumin thioctat) | `DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY` |
| TH.SC.0037 | Thuốc | Thuốc Aminoleban sai chỉ định | `DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY` |
| TH.SC.0008 | Thuốc | Thuốc Amoxicilin + sulbactam dạng tiêm | `DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ` |
| TH.SC.0027 | Thuốc | Thuốc Ampicilin+Sulbactam sai chỉ định | `DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION` |
| TH.SC.0050 | Thuốc | Thuốc Calci+ Vitamin D3 sử dụng trong các trường hợp chống chỉ định | `DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY`, `DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED` |
|  | Thuốc | Thuốc có điều kiện: Mezapizin 10 (Flunarizin) | `DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Acid Thioctic (Meglumin thioctat) | `DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Amoxicilin + sulbactam dạng tiêm | `DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Ampicilin+Sulbactam sai chỉ định | `DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Ginkgo biloba | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Glutathion sai chỉ định | `DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Immune Globulin | `DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE` |
|  | Thuốc | Thuốc có điều kiện: Thuốc L-Ornithin - L-Aspartat | `DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Metformin | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Tacrolimus sai chỉ định | `DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Ursodeoxycholic acid | `DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED` |
| TH.SC.0044 | Thuốc | Thuốc Coryol | `DRUG_CONTRA_CORYOL_CONTRAINDICATED` |
| TH.SC.0011 | Thuốc | Thuốc có điều kiện: Thuốc Esomeprazol sai chỉ định (tên thương mại: Nexium,…) | `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION` |
|  |  | Thuốc Famotidin            Pantoprazol 
  Esomeprazol
  Omeprazol
  Rabeprazol | `DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION` |
| TH.SC.0012 | Thuốc | Thuốc có điều kiện: Thuốc Galantamin dạng tiêm sai chỉ định (tên thương mại: Nivalin,…) | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` |
| TH.SC.0013 | Thuốc | Thuốc có điều kiện: Thuốc Galantamin dạng uống sai chỉ định (tên thương mại: Nivalin,…) | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` |
| TH.SC.0041 | Thuốc | Thuốc Gelactive Fort sử dụng ở BN có chống chỉ định | `DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED` |
| TH.SC.0002 | Thuốc | Thuốc Ginkgo biloba | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` |
| TH.SC.0043 | Thuốc | Thuốc Gliclazid+ Metformin | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED`, `DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED` |
| TH.SC.0029 | Thuốc | Thuốc Glutathion sai chỉ định | `DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE` |
| TH.SC.0022 | Thuốc | Thuốc Immune Globulin | `DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE` |
| TH.SC.0042 | Thuốc | Thuốc Ivabradin | `DRUG_CONTRA_IVABRADINE_CONTRAINDICATED` |
| TH.SC.0003 | Thuốc | Thuốc L_Ornithin_L_Aspartat sai chỉ định | `DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY` |
|  |  | Thuốc L-Ornithin - L-Aspartat
(Hepa-merz; Vin -hepa). | `DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY` |
| TH.SC.0047 | Thuốc | Thuốc Meclofenoxat | `DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE` |
|  | Thuốc | Thuốc có điều kiện: Thuốc Meglumin natri succinat (tên thương mại: Reamberin...) kéo dài ngày sử dụng | `DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS` |
| TH.SC.0034 | Thuốc | Thuốc Metformin | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
| TH.SC.0034 | Thuốc | Thuốc Metformin chỉ định không hợp lý | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
| TH.SC.0034 | Thuốc | Thuốc Metformin sai chỉ định | `DRUG_CONTRA_METFORMIN_CONTRAINDICATED` |
|  |  | Thuốc tác dụng với Cholesterol và Lipid máu nhưng hs không có bệnh lý về rối loạn chuyển hóa lipid máu (E71; E71.3; E75; E75.5; E78; E78.0; E78.1; E78.2; E78.5; E78.8; E78.9; I20; I21; I22; I25.0; I25.1; I25.2) | `LAB_NEED_LIPID_PANEL_NO_DISORDER` |
| TH.SC.0026 | Thuốc | Thuốc Tacrolimus sai chỉ định | `DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE` |
| TH.SC.0033 | Thuốc | Thuốc Ursodeoxycholic acid | `DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED` |
| TH.SC.0045 | Thuốc | Thuốc Vitamin 3B | `DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY` |
| TH88 |  | Thuốc Zoledronic acid (mã 40.76) không đúng điều kiện ghi chú tại cột 8, Phụ lục I Thông tư số 20/2022/TT-BYT: Điều trị ung thư di căn xương tại Bệnh viện hạng đặc biệt, hạng I, II; Điều trị loãng xương tại Bệnh viện Lão khoa Trung ương và khoa cơ xương khớp của bệnh viện hạng đặc biệt, hạng I. | `DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE`, `REF_GRADE_ZOLEDRONIC` |
|  |  | Tolperison (Mydocalm) | `DRUG_INDIC_TOLPERISONE_NOT_POST_STROKE_SPASTICITY` |
|  |  | Ure máu chỉ định đồng thời Creatinin máu khi không có bệnh lý thận-tiết niệu | `LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY` |
|  |  | Ure máu đồng thời Creatinin máu khi không có bệnh thận-tiết niệu | `LAB_INTERVAL_CREATININE_1Y_NO_KIDNEY` |
|  | Xét nghiệm | Xét nghiệm Chlamydia test nhanh đồng thời với nhuộm soi viêm âm đạo. | `LAB_PAIR_CHLAMYDIA_RAPID_WITH_VAGINAL_SMEAR` |
|  |  | Xét nghiệm HbA1C chỉ định không đúng khoảng cách quy định của Bộ Y tế | `LAB_INTERVAL_HBA1C_90D` |
|  | Xét nghiệm | XN Helicobacter pylori ab test (máu) không thanh toán do chưa thống nhất phiên tương đương | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY` |
| XN.CN.0001 | Xét nghiệm | XN khí máu làm đồng thời điện giải đồ, lactat, calci ion hóa | `LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE` |
