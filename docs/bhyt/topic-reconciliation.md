# Đối chiếu chuyên đề (tth / tinh78 / thuoc2024) với Rule Master

> **Phân loại theo độ trùng từ khóa — chỉ là gợi ý để rà thủ công**, không phải kết luận đúng/sai hay đủ căn cứ. Cột "Quy tắc gần nhất" là mã trong Rule Master hiện có; "điểm" là tỷ lệ từ khóa đặc trưng trùng (0–1). **Hạn chế đã biết:** so khớp từ khóa có cả dương tính giả và âm tính giả (vd chuyên đề PPI TH72 đã có quy tắc `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX` nhưng tên quy tắc không chứa tên hoạt chất); mục "Chưa thấy quy tắc" cần rà thủ công từng dòng trước khi kết luận là thiếu. Khoảng trống đã xác nhận thủ công và xử lý trong lượt này: BNP/Pro-BNP, CK-MB, PIVKA, Coombs, Colistin theo tháng tuổi. Khoảng trống còn lại (chưa làm): liều tối đa/ngày (TH_TP*), Famotidin/Levofloxacin/Moxifloxacin/Mg-Al-simethicon theo HDSD, Tenofovir alafenamide ngoài danh mục, HSTC/HSCC theo cấu hình hạng, Phaco 2/4 ngày, Covid, MRI/CT theo chỉ định, thở máy/oxy theo giờ ra-vào viện, truyền hóa chất, PHCN định mức, DVKT nhi, vô cảm/PTTT còn lại, gene/giải phẫu bệnh/H. pylori. Chuyên đề nêu trong tài liệu BHXH **chưa phải quy định pháp luật** nếu cột Cơ sở pháp lý trống hoặc chỉ ghi "HDSD".

## 1. Bảng chuyên đề tth (278 chuyên đề)

Tổng hợp: Có thể đúng một phần/trùng một phần (cần rà): **87**; Đã có quy tắc tương ứng (cần rà điều kiện): **116**; Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS): **75**

| Mã | Nhóm | Chuyên đề | Căn cứ | Ghi chú | Quy tắc gần nhất (điểm) | Phân loại gợi ý |
|---|---|---|---|---|---|---|
| CD.SC.0004 | CĐHA | Chụp MRI hoặc dưới hướng dẫn của MRI đối với các trường hợp chống chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `ICD_CONTRAINDICATED` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0008 | Thuốc | Thuốc Amoxicilin + sulbactam dạng tiêm | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ` (0.61) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SH.0001 | Thuốc | Thuốc Chế phẩm YHCT sai hạng | có nêu căn cứ | TTĐT tạm không chạy chung | `ICD_MISMATCH` (0.39) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.CC.0002 | DVKT | Dịch vụ kỹ thuật Tiêm hậu nhãn cầu, tiêm cạnh nhãn cầu trong cơ cấu phẫu thuật mắt | có nêu căn cứ |  | `DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY` (0.93) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| VT.SQ.0003 | VTYT | Vật tư y tế của bệnh nhân nội trú không sử dụng thuốc tiêm | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| VT.SQ.0004 | VTYT | Vật tư y tế tiêm truyền thanh toán cùng ngày y lệnh với DV Tiêm, truyền của BN nội trú | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE` (0.78) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.KH.0001 | PTTT | Điều trị tủy răng không chụp phim cận chóp | có nêu căn cứ | TTĐT tạm không chạy chung | `PTTT_ENDODONTIC_NO_XRAY` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.KC.0006 | Xét nghiệm | Xét nghiệm ở BN Thận nhân tạo chu kỳ, các xét nghiệm khoảng cách 3tháng/lần | có nêu căn cứ |  | `LAB_INTERVAL_DIALYSIS_3M` (0.81) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KC.0007 | Xét nghiệm | Xét nghiệm ở BN Thận nhân tạo chu kỳ, các xét nghiệm khoảng cách 6tháng/lần | có nêu căn cứ |  | `LAB_INTERVAL_DIALYSIS_6M` (0.64) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KC.0008 | Xét nghiệm | Xét nghiệm Tổng phân tích máu ở BN Thận nhân tạo chu kỳ | có nêu căn cứ |  | `LAB_INTERVAL_DIALYSIS_CBC_30D` (0.43) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.KC.0009 | Xét nghiệm | Xét nghiệm Ure máu ở BN Thận nhân tạo chu kỳ | có nêu căn cứ |  | `LAB_INTERVAL_DIALYSIS_6M` (0.52) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.KH.0006 | Xét nghiệm | Nhuộm Giemsa trên mảnh cắt mô phát hiện HP | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_HP_GIEMSA_WITH_STOMACH_BIOPSY` (0.35) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.KH.0005 | Xét nghiệm | Helicobacter pylori Ag test nhanh không thực hiện trên bệnh phẩm phân | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.CN.0003 | Xét nghiệm | Helicobacter pylori Ag test nhanh | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY` (0.80) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0014 | Xét nghiệm | Xét nghiệm sinh thiết tức thì bằng cắt lạnh | có nêu căn cứ | TTĐT tạm không chạy chung | `XML_COPAY_OVER_6TLCS` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0012 | Xét nghiệm | Nghiệm pháp Coombs trực tiếp | có nêu căn cứ |  | `LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION` (0.21) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.TK.0006 | Xét nghiệm | Xét nghiệm AFB thanh toán nhiều hơn 2 lần/ngày | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_AFB_OVER_2_PER_DAY` (0.76) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.TK.0004 | Xét nghiệm | Xét nghiệm Định lượng Globulin máu | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_GLOBULIN_WITH_PROTEIN_ALBUMIN` (0.72) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.KH.0001 | CĐHA | Siêu âm tử cung phần phụ, ổ bụng sau ngày đẻ | có nêu căn cứ | TTĐT tạm không chạy chung | `CDHA_US_AFTER_DELIVERY` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.CN.0001 | CĐHA | Đo chức năng hô hấp làm đồng thời với Test giãn phế quản | có nêu căn cứ |  | `DVKT_PAIR_PFT_WITH_BRONCHODILATOR_TEST` (0.66) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0028 | Thuốc | Thuốc Goldcefo sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `XML_HUYEN_NOT_NULL` (0.20) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0029 | Thuốc | Thuốc Glutathion sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE` (0.92) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0031 | Thuốc | Thuốc Lansoprazol | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0044 | Thuốc | Thuốc Coryol | chưa đủ căn cứ pháp lý | TTĐT tạm không chạy chung | `DRUG_CONTRA_CORYOL_CONTRAINDICATED` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0045 | Thuốc | Thuốc Vitamin 3B | chưa đủ căn cứ pháp lý | TTĐT tạm không chạy chung | `ICD_CONTRAINDICATED` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0004 | Thuốc | Thuốc Alpha chymotripsin sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE` (0.61) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0024 | Thuốc | Thuốc Famotidin uống | có nêu căn cứ |  | `REF_DRUG_WRONG_GRADE` (0.26) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.KC.0001 | Thuốc | Thuốc Palonosetron | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_PALONOSETRON_7D` (0.81) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0007 | Thuốc | Thuốc Đạm thận dạng uống | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0027 | Thuốc | Thuốc Ampicilin+Sulbactam sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` (0.38) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.TK.0006 | DVKT | Phẫu thuật Cắt mống mắt chu biên làm đồng thời với Cắt bè củng giác mạc hoặc PT lấy thủy t | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_IRIDECTOMY_WITH_TRABECULECTOMY_OR_LENS_EXTRACTION` (0.87) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| VT.KH.0001 | VTYT | Kim luồn | có nêu căn cứ |  | `VTYT_IV_CATHETER_OVER_DAYS` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.CN.0002 | DVKT | Chọc hút kim nhỏ làm đồng thời với Nhuộm May | có nêu căn cứ |  | `DVKT_PAIR_FNA_WITH_MGG_STAIN` (0.72) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TK.SQ.0003 | Tiền khám | Thanh toán chi phí khám bệnh sau đợt điều trị nội trú | có nêu căn cứ | TTĐT tạm không chạy chung | `EXAM_AFTER_INPATIENT` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.SC.0003 | DVKT | Nội soi thực quản, dạ dày, tá tràng sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_HP_RAPID_WITH_STOMACH_ENDOSCOPY` (0.41) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.KH.0002 | DVKT | DVKT Điều trị đích trong ung thư | có nêu căn cứ |  | `NOT_CONCURRENT` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.SC.0001 | DVKT | DVKT tiền phẫu thuật Phaco | có nêu căn cứ |  | `DVKT_PAIR_RETROBULBAR_INJECTION_WITH_EYE_SURGERY` (0.26) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0001 | Xét nghiệm | Đo hoạt độ CK | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.SC.0002 | Xét nghiệm | Đo hoạt độ CK-MB (Isozym MB of Creatine kinase) [Máu] | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.25) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0003 | Xét nghiệm | Định lượng Acid Uric [Máu] | có nêu căn cứ |  | `LAB_INTERVAL_URIC_ACID_90D` (0.68) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0001 | Thuốc | Thuốc Citicholin tiêm, Cerebrolysin concentrate (nhóm hoạt chất Peptid) tiêm, Choline alfr | có nêu căn cứ |  | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` (0.35) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0004 | Xét nghiệm | Đông máu cơ bản (Thời gian Prothrombin, Thời gian Thromboplastin, Thời gian Thrombin, Fibr | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.16) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.KH.0001 | Tiền Giường | Giường Hồi sức tích cực | có nêu căn cứ |  | `UTEROTONIC_WITH_NORMAL_DELIVERY` (0.21) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.KH.0002 | Tiền Giường | Giường Hồi sức cấp cứu | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.25) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| PT.SC.0001 | PTTT | Bơm thông lệ đạo | có nêu căn cứ | TTĐT tạm không chạy chung | `REF_STAFF_OUT_OF_SCOPE` (0.41) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.AG.0001 | Tiền Giường | Giường điều trị Ngoại khoa áp sai giá theo phân loại PTTT | có nêu căn cứ |  | `BED_SURGICAL_PRICE_BEFORE_SURGERY` (0.57) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.AG.0002 | Tiền Giường | Giường điều trị Ngoại khoa áp sai giá so với thời gian PT | có nêu căn cứ |  | `BED_SURGICAL_PRICE_BEFORE_SURGERY` (0.79) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.AG.0003 | Tiền Giường | Giường điều trị Ngoại khoa ở BN không phẫu thuật | có nêu căn cứ |  | `BED_SURGICAL_PRICE_BEFORE_SURGERY` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.ST.0001 | PTTT | Phẫu thuật,thủ thuật lần 2 trở đi trong cùng ca thực hiện | có nêu căn cứ |  | `PTTT_MULTI_PROCEDURE_RATIO` (0.42) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.SC.0001 | CĐHA | Ghi điện não đồ | có nêu căn cứ |  | `DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY` (0.63) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KC.0001 | Xét nghiệm | Định lượng HbA1C Xét nghiệm không đúng điều kiện TT 35/2016/TT-BYT | có nêu căn cứ |  | `XML_COPAY_OVER_6TLCS` (0.64) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0005 | Xét nghiệm | Định lượng HbA1C sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.SC.0006 | Xét nghiệm | Bộ mỡ máu sai chỉ định | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.22) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.KC.0002 | Xét nghiệm | Bộ mỡ máu sai khoảng cách | có nêu căn cứ |  | `LAB_INTERVAL_LIPID_PANEL_60D` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.KH.0003 | Tiền Giường | Giường điều trị BN mổ Phaco 01 mắt | có nêu căn cứ |  | `REF_VTYT_PAY_SEPARATELY` (0.52) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.KH.0004 | Tiền Giường | Giường điều trị BN mổ Phaco 02 mắt | có nêu căn cứ |  | `REF_VTYT_PAY_SEPARATELY` (0.52) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.SC.0002 | CĐHA | Chụp CT 64-128 dãy | có nêu căn cứ |  | `DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS` (0.21) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| CD.KC.0001 | CĐHA | Siêu âm ổ bụng | có nêu căn cứ |  | `CDHA_INTERVAL_ULTRASOUND_ABDOMEN_90D` (1.08) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.KC.0002 | CĐHA | Điện tim | có nêu căn cứ |  | `CDHA_INTERVAL_ECG_90D_CHRONIC` (0.69) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KC.0003 | Xét nghiệm | Tổng phân tích tế bào máu | có nêu căn cứ |  | `LAB_INTERVAL_CBC_180D_CHRONIC` (1.08) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KC.0004 | Xét nghiệm | Định lượng Creatinin | có nêu căn cứ |  | `LAB_INTERVAL_UACR_90D` (0.50) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.SC.0007 | Xét nghiệm | Định lượng BNP | có nêu căn cứ |  | `LAB_NEED_PRO_GRP_NO_SCLC` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.CN.0001 | DVKT | Vi khuẩn nuôi cấy,  định danh và kháng thuốc hệ thống tự động làm đồng thời với Vi khuẩn k | có nêu căn cứ |  | `DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE` (0.69) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0002 | Thuốc | Thuốc Ginkgo biloba | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` (0.74) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0008 | Xét nghiệm | Định lượng Pro- GRP | có nêu căn cứ |  | `LAB_NEED_PRO_GRP_NO_SCLC` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.CN.0001 | Xét nghiệm | XN Khí máu làm đồng thời với Điện giải đồ, định lượng Lactat, Calci ion hóa | có nêu căn cứ |  | `LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE` (0.82) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KH.0001 | Xét nghiệm | Vi khuẩn nuôi cấy làm đồng thời với vi khuẩn nhuộm soi | có nêu căn cứ |  | `LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN` (0.68) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0003 | Thuốc | Thuốc L-Ornithin - L-Aspartat | có nêu căn cứ |  | `DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY` (0.74) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.SC.0002 | PTTT | Nội soi Tai mũi họng sai chỉ định | có nêu căn cứ |  | `DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE` (0.48) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.TK.0001 | Xét nghiệm | Thừa xét nghiệm ở BN ngoại trú | có nêu căn cứ |  | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY` (0.81) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.SC.0003 | PTTT | Phẫu thuật Viêm phúc mạc ruột thừa | có nêu căn cứ |  | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY` (0.45) | Có thể đúng một phần/trùng một phần (cần rà) |
| PT.AG.0001 | PTTT | Tạo thông Động tĩnh mạch | có nêu căn cứ |  | `DVKT_PAIR_VESSEL_HARVEST_WITH_BYPASS` (0.66) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.AG.0002 | PTTT | Đặt catheter | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER` (0.42) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.KH.0002 | Xét nghiệm | Định nhóm máu ABO, Rh sai chỉ định | có nêu căn cứ |  | `LAB_NEED_ABO_RH_NO_SURGERY_TRANSFUSION` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.KC.0003 | CĐHA | PET/CT | có nêu căn cứ |  | `CDHA_INTERVAL_PET_CT_1Y` (0.23) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0005 | Thuốc | Thuốc Diacerein | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.SC.0003 | CĐHA | Chụp động mạch vành từ 256 dãy sai chỉ định | có nêu căn cứ |  | `ICD_CONTRAINDICATED` (0.24) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| PT.SC.0004 | PTTT | Điều trị bằng máy kéo giãn cột sống | có nêu căn cứ |  | `DQ_ZERO_TREAT_DAYS` (0.43) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.KC.0004 | CĐHA | Đo mật độ xương bằng kỹ thuật DEXA | có nêu căn cứ | TTĐT tạm không chạy chung | `CDHA_INTERVAL_DEXA_2Y` (0.79) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.KH.0005 | Tiền Giường | Giường đẻ thường | có nêu căn cứ |  | `REF_PTTT_GT_PRICE_AVAILABLE` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.KH.0006 | Tiền Giường | Giường đẻ mổ | có nêu căn cứ |  | `REF_PTTT_GT_PRICE_AVAILABLE` (0.28) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0009 | Xét nghiệm | HbsAg test nhanh sai chỉ định | có nêu căn cứ |  | `LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0010 | Xét nghiệm | HCV Ab test nhanh sai chỉ định | có nêu căn cứ |  | `LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.AG.0001 | Xét nghiệm | Pro-calcitonin | có nêu căn cứ |  | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` (0.20) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.CN.0003 | DVKT | Làm thuốc tai làm đồng thời với Lấy nút biểu bì ống tai | có nêu căn cứ |  | `ENT_ENDOSCOPY_WITH_EAR_WAX` (1.08) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.CN.0004 | DVKT | Siêu âm tuyến giáp làm đồng thời với Siêu âm hạch cổ, tuyến nước bọt, cơ phần mềm vùng cổ  | có nêu căn cứ |  | `THYROID_US_WITH_NECK_US` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.CN.0005 | DVKT | Nội soi thực quản dạ dày tá tràng có sinh thiết làm đồng thời với Nội soi thực quản dạ dày | có nêu căn cứ |  | `DVKT_PAIR_UPPER_ENDOSCOPY_BIOPSY_AND_PLAIN` (0.79) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.CC.0001 | Thuốc | Thuốc Oxytocin trong cơ cấu đẻ | có nêu căn cứ |  | `UTEROTONIC_WITH_NORMAL_DELIVERY` (0.74) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TK.KH.0001 | Tiền khám | Khám răng hàm mặt nhiều lần | có nêu căn cứ |  | `EXAM_AFTER_INPATIENT` (0.45) | Có thể đúng một phần/trùng một phần (cần rà) |
| TK.TK.0001 | Tiền khám | Khám YHCT, PHCN nhiều lần | có nêu căn cứ |  | `EXAM_REPEATED_SPECIALTY` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.KH.0007 | Tiền Giường | Giường điều trị bất hợp lý ( các bệnh không cần thiết điều trị nội trú) | có nêu căn cứ |  | `REF_VTYT_PAY_SEPARATELY` (0.48) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.SC.0001 | Tiền Giường | Giường Nội khoa loại 1 sai Thông tư 37, 15,39 | có nêu căn cứ |  | `DQ_ZERO_TREAT_DAYS` (0.44) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.SC.0002 | Tiền Giường | Giường Nội khoa loại 2 sai Thông tư37, 15,39 | có nêu căn cứ |  | `DQ_ZERO_TREAT_DAYS` (0.34) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.CN.0002 | Xét nghiệm | Calci ion hóa | có nêu căn cứ |  | `LAB_PAIR_IONIZED_CALCIUM_WITH_TOTAL_CALCIUM` (0.75) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0001 | PTTT | PT Cắt bỏ dây chằng vàng làm đồng thời  với PT Cố định cột sống | có nêu căn cứ |  | `DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM` (0.86) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0002 | PTTT | Nội soi đặt sonde JJ làm đồng thời với Nội soi tán sỏi niệu quản | có nêu căn cứ |  | `DVKT_PAIR_URETEROSCOPIC_LITHOTRIPSY_WITH_JJ` (0.79) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0003 | PTTT | PT Nạo vét hạch làm đồng thời với các PT khác | có nêu căn cứ |  | `DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY` (0.69) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0006 | Thuốc | Thuốc Glucosamin | có nêu căn cứ |  | `DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA` (0.45) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.KH.0002 | CĐHA | CT scanner ổ bụng rộng rãi | có nêu căn cứ |  | `DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN` (0.17) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.KH.0003 | Xét nghiệm | Nuôi cấy vi khuẩn không nhằm mục đích điều trị | có nêu căn cứ |  | `LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KH.0004 | Xét nghiệm | Nuôi cấy vi nấm không nhằm mục đích điều trị | có nêu căn cứ |  | `LAB_NEED_CULTURE_FUNGAL_NO_ANTIFUNGAL` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.CN.0006 | DVKT | Siêu âm ổ bụng làm đồng thời với siêu âm hệ tiết niệu, siêu âm tử cung phần phụ qua đường  | có nêu căn cứ |  | `DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.KH.0001 | Thuốc | Thuốc kháng sinh ngoại trú cấp nhiều đợt | có nêu căn cứ |  | `LAB_NEED_CULTURE_BACTERIAL_NO_ANTIBIOTIC` (0.55) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.AG.0004 | Tiền Giường | Giường không chăm sóc y tế | có nêu căn cứ |  | `REF_VTYT_PAY_SEPARATELY` (0.43) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.KC.0001 | Dữ liệu | Trùng dữ liệu XML | có nêu căn cứ |  | `XML_TRANSFER_IN_INCOMPLETE` (0.69) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0009 | Thuốc | Thuốc Nimodipin dạng tiêm, uống | có nêu căn cứ |  | `DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL` (0.50) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0010 | Thuốc | Thuốc Piracetam dạng tiêm | có nêu căn cứ |  | `DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS` (0.87) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0004 | PTTT | PT Vá màng cứng/ Tạo hình màng cứng làm đồng thời với PT Sọ não | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_DURAL_REPAIR_WITH_BRAIN_TUMOR` (0.77) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0005 | PTTT | PT Cắt túi mật làm đồng thời với PT Cắt gan/ Cắt khối tá tụy | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_CHOLECYSTECTOMY_WITH_LIVER_SURGERY` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| PT.CN.0006 | PTTT | PT Ghép xương làm đồng thời với PT Kết hợp xương | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_BONE_GRAFT_WITH_OSTEOSYNTHESIS` (0.77) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.TK.0001 | PTTT | Nội soi thực quản- dạ dày- tá tràng làm đồng thời với Nội soi can thiệp thực quản- dạ dày- | có nêu căn cứ |  | `ENDOSCOPY_DIAG_WITH_INTERVENTION` (0.42) | Có thể đúng một phần/trùng một phần (cần rà) |
| PT.CN.0007 | PTTT | Phẫu thuật Thay/Tạo hình van 2 lá làm đồng thời với phẫu thuật Thay/Tạo hình van động mạch | có nêu căn cứ |  | `DVKT_PAIR_CABG_WITH_OTHER_CARDIAC` (0.82) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0008 | PTTT | Phẫu thuật Thay/Tạo hình van 3 lá làm đồng thời với can thiệp khác trên tim (thay, tạo hìn | có nêu căn cứ |  | `DVKT_PAIR_VALVE_TRICUSPID_WITH_OTHER_CARDIAC` (0.66) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0009 | PTTT | Phẫu thuật Bắc cầu động mạch chủ- động mạch vành làm đồng thời với can thiệp khác trên tim | có nêu căn cứ |  | `DVKT_PAIR_CABG_WITH_OTHER_CARDIAC` (0.42) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.AG.0001 | DVKT | Thanh toán DVKT chuyên khoa Nhi đối với BN >16t | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0011 | Thuốc | Thuốc Esomeprazol sai chỉ định (tên thương mại: Nexium,…) | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX` (0.41) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0012 | Thuốc | Thuốc Galantamin dạng tiêm sai chỉ định (tên thương mại: Nivalin,…) | có nêu căn cứ |  | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0013 | Thuốc | Thuốc Galantamin dạng uống sai chỉ định (tên thương mại: Nivalin,…) | có nêu căn cứ |  | `DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER` (0.29) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.KH.0008 | Tiền Giường | Giường BN sử dụng thuốc đơn giản | có nêu căn cứ |  | `BED_SURGICAL_PRICE_BEFORE_SURGERY` (0.64) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.CN.0007 | DVKT | PHCN: Bó Parafin, Hồng ngoại, Chườm nóng, từ trường nhiệt, bùn khoáng | có nêu căn cứ |  | `DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE` (0.19) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| PT.SC.0005 | PTTT | DVKT PHCN không có tác dụng với bệnh Thoái hóa cột sống cổ/ cột sống thắt lưng- cùng | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_SPINE_FIXATION_WITH_LIGAMENTUM_FLAVUM` (0.27) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| PT.SC.0006 | PTTT | Vận động trị liệu hô hấp | có nêu căn cứ | TTĐT tạm không chạy chung | `ADMIN_DRUG_DAYS_OVER_LIMIT` (0.44) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.AG.0005 | Tiền Giường | Giường tại khoa Liên chuyên khoa | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_SAFETY_PAIR` (0.48) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0014 | Thuốc | Thuốc Vinpocetin | có nêu căn cứ | TTĐT tạm không chạy chung | `ADMIN_DRUG_DAYS_OVER_LIMIT` (0.46) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.KH.0009 | Tiền Giường | Giường Ngoại khoa BN PT Phaco sai phân loại | có nêu căn cứ |  | `DRUG_SAFETY_PAIR` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0015 | Thuốc | Thuốc Rabeprazol | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.KC.0001 | Tiền khám | Lượt khám ngoại trú BN ĐTĐ, THA dưới 3 tuần | có nêu căn cứ |  | `EXAM_CHRONIC_UNDER_3W` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0016 | Thuốc | Thuốc Albumin | có nêu căn cứ |  | `REF_LAB_ALBUMIN_ABOVE_THRESHOLD` (0.76) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.KH.0001 | DVKT | Nội soi tiêu hóa có sinh thiết không thực hiện giải phẫu bệnh | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_BIOPSY_WITHOUT_PATHOLOGY` (0.34) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.KH.0002 | Thuốc | Thuốc Meglumin natri succinat (tên thương mại: Reamberin) | có nêu căn cứ |  | `DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS` (0.59) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.KC.0005 | Xét nghiệm | Xét nghiệm HBV đo tải lượng tần suất cao | có nêu căn cứ |  | `LAB_INTERVAL_HBV_VIRAL_LOAD_90D` (0.88) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0017 | Thuốc | Thuốc Pantoprazol tiêm sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0018 | Thuốc | Thuốc Pantoprazol uống sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX` (0.44) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0019 | Thuốc | Thuốc Acid Thioctic (Meglumin thioctat) | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY` (0.39) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0020 | Thuốc | Thuốc Đạm 3 ngăn | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED` (0.22) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.KH.0001 | Dữ liệu | Giải quyết cấp cứu ở bệnh nhân trái tuyến | có nêu căn cứ |  | `DRUG_SAFETY_PAIR` (0.23) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| CD.TK.0001 | CĐHA | Chụp CT 64-128 dãy nhiều lần trong ngày y lệnh | có nêu căn cứ |  | `CDHA_CT64_MULTI_PER_DAY` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.TK.0001 | DVKT | Bệnh nhân thừa dịch vụ kỹ thuật ngoại trú | có nêu căn cứ |  | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY` (0.81) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0011 | Xét nghiệm | Marker ung thư sai chỉ định | có nêu căn cứ |  | `DRUG_SAFETY_PAIR` (0.41) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.DM.0001 | DVKT | Dịch vụ kỹ thuật ngoài danh mục tương đương | có nêu căn cứ |  | `LAB_INTERVAL_URIC_ACID_90D` (0.52) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.ST.0001 | Thuốc | Thuốc sai tỷ lệ thanh toán | có nêu căn cứ |  | `XML_DOITUONG_KCB_REDUCED_BENEFIT` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0013 | Xét nghiệm | Xét nghiệm SCC sai chỉnh định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0021 | Thuốc | Thuốc Alfuzosin sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.SC.0002 | DVKT | DVKT Đông y, PHCN sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `ICD_CONTRAINDICATED` (0.57) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.TK.0002 | PTTT | Phẫu thuật gây tê thanh toán giá gây mê | có nêu căn cứ |  | `REF_PTTT_GT_PRICE_AVAILABLE` (0.29) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0022 | Thuốc | Thuốc Immune Globulin | có nêu căn cứ |  | `DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE` (0.72) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.SQ.0001 | DVKT | Thay băng sai quy định | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.78) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.AG.0002 | Xét nghiệm | Xét nghiệm Kháng thể kháng dsDNA và Kháng thể kháng nhân thống kê thanh toán sai | có nêu căn cứ |  | `DVKT_PAIR_BACTERIAL_AUTO_ID_AND_RESISTANCE` (0.15) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0023 | Thuốc | Thuốc Famotidin tiêm | có nêu căn cứ |  | `DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS` (0.20) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0025 | Thuốc | Moxifloxacin | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.46) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SQ.0001 | Thuốc | Oxy thanh toán đồng thời với Thở máy | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_OXYGEN_WITH_VENTILATOR` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.SQ.0001 | CĐHA | Chụp CT có thuốc cản quang thống kê thanh toán sai quy định | có nêu căn cứ |  | `CDHA_CT_CONTRAST_WITHOUT_DRUG` (0.84) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SQ.0002 | Thuốc | Thuốc sử dụng sai hạng bệnh viện | có nêu căn cứ |  | `PRICE_ABOVE_NQ` (0.41) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0026 | Thuốc | Thuốc Tacrolimus sai chỉ định | có nêu căn cứ |  | `LAB_INTERVAL_URIC_ACID_90D` (0.62) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.CC.0002 | Thuốc | Thuốc tê, mê trong cơ cấu phẫu thuật, thủ thuật | có nêu căn cứ |  | `LAB_PAIR_ANESTHETIC_IN_SURGERY_PRICE` (0.76) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.TK.0002 | Xét nghiệm | Xét nghiệm Giải phẫu bệnh thống kê thừa | có nêu căn cứ |  | `DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY` (0.43) | Có thể đúng một phần/trùng một phần (cần rà) |
| TK.CN.0001 | Tiền khám | Khám Tai mũi họng đồng thời với Nội soi Tai mũi họng | có nêu căn cứ |  | `EXAM_WITH_ENT_ENDOSCOPY` (0.63) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.SQ.0002 | DVKT | Dịch vụ kỹ thuật không được thực hiện cho bệnh nhân điều trị nội trú | có nêu căn cứ | TTĐT tạm không chạy chung | `VTYT_IV_CATHETER_OVER_DAYS` (0.27) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.CC.0003 | Thuốc | Thuốc chống đông trong quy trình kỹ thuật Thận nhân tạo | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS` (0.70) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0030 | Thuốc | Thuốc Omeprazol | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0032 | Thuốc | Thuốc Levofloxacin | có nêu căn cứ |  | `LAB_INTERVAL_URIC_ACID_90D` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0033 | Thuốc | Thuốc Ursodeoxycholic acid | có nêu căn cứ |  | `LAB_INTERVAL_URIC_ACID_90D` (0.70) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0034 | Thuốc | Thuốc Metformin | có nêu căn cứ |  | `ICD_CONTRAINDICATED` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.SQ.0003 | DVKT | Hút đờm trong quy trình DVKT khác | có nêu căn cứ |  | `DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE` (0.65) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.TK.0001 | Tiền Giường | Giường thống kê thừa | có nêu căn cứ |  | `BED_STATISTICAL_EXCESS` (0.27) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.CC.0001 | DVKT | Chụp động mạch dưới DSA đồng thời với can thiệp tim mạch | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_DSA_ANGIOGRAPHY_WITH_CARDIAC_INTERVENTION` (0.28) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.SQ.0004 | DVKT | Gây mê khác trong Nội soi đại tràng | có nêu căn cứ |  | `DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA` (0.75) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| VT.SQ.0001 | VTYT | Bộ VTYT thanh toán vượt định mức | có nêu căn cứ |  | `VTYT_TOTAL_OVER_45_SALARY` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.SQ.0001 | Dữ liệu | Mã bác sĩ không có trong Danh mục nhân viên y tế gửi trên hệ thống Giám định BHYT | có nêu căn cứ |  | `REF_DRUG_GRADE_CONDITION` (0.23) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.TK.0002 | DVKT | Hút dẫn lưu khoang màng phổi bằng máy hút áp lực âm liên tục | có nêu căn cứ |  | `DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY` (0.54) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.TK.0003 | DVKT | Thở máy, Oxy vượt quá số ngày điều trị | có nêu căn cứ |  | `LAB_PAIR_OXYGEN_WITH_VENTILATOR` (0.59) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.TK.0004 | Dữ liệu | Dịch vụ kỹ thuật sai mã nhóm | có nêu căn cứ |  | `REF_DRUG_GRADE_CONDITION` (0.57) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.TK.0005 | DVKT | Hút huyết khối ĐMV đồng thời với Chụp, nong và đặt Stent ĐMV | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING` (0.40) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.TK.0007 | DVKT | Siêu âm thực hiện đồng thời với DVKT điện quang can thiệp | có nêu căn cứ | TTĐT tạm không chạy chung | `REF_LAB_METFORMIN_LOW_EGFR` (0.38) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0035 | Thuốc | Thuốc Cao toàn phần không xà phòng hóa quả bơ, dầu đậu nành | có nêu căn cứ |  | `DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA` (0.44) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0036 | Thuốc | Thuốc Ngưu nhĩ phong, La liễu | có nêu căn cứ |  | `DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.SC.0005 | CĐHA | Chụp cắt lớp vi tính động mạch vành | có nêu căn cứ |  | `CDHA_CT64_MULTI_PER_DAY` (0.26) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.KC.0002 | DVKT | HDF-online thống kê thừa | có nêu căn cứ |  | `DVKT_HDF_ONLINE_FREQUENCY` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.SC.0006 | CĐHA | Chụp cắt lớp vi tính sọ não không tiêm thuốc cản quang | có nêu căn cứ |  | `LAB_PAIR_MRI_CONTRAST_IN_PRICE` (0.39) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0037 | Thuốc | Thuốc Aminoleban sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.62) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0038 | Thuốc | Thuốc Magnesi hydroxyd+ nhôm hydroxyd+ simethicon uống | có nêu căn cứ | TTĐT tạm không chạy chung | `DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TK.SQ.0001 | Tiền khám | Tiền công khám của BN cấp cứu | có nêu căn cứ | TTĐT tạm không chạy chung | `REF_DRUG_GRADE_CONDITION` (0.43) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.TK.0008 | DVKT | DVKT làm nhiều lần trong cùng ngày YL | có nêu căn cứ |  | `NOT_CONCURRENT` (0.50) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.SQ.0001 | Xét nghiệm | Xét nghiệm Covid sai quy định | có nêu căn cứ |  | `XML_PP_DIEU_TRI_BLANK` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| CD.TK.0002 | CĐHA | Chụp XQ ngực 2 tư thế thống kê thanh toán sai quy định | có nêu căn cứ |  | `DVKT_PAIR_XRAY_CHEST_TWO_VIEWS` (0.77) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.TK.0003 | Xét nghiệm | Xét nghiệm Dengue virus NS1Ag test nhanh và IgM/IgG thực hiện đồng thời | có nêu căn cứ |  | `DENGUE_NS1_AND_ANTIBODY` (0.86) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DL.SQ.0002 | Dữ liệu | Chi phí BN COVID-19 thanh toán sai quy định | có nêu căn cứ |  | `XML_PP_DIEU_TRI_BLANK` (0.19) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.SQ.0005 | DVKT | Dịch vụ kỹ thuật Hút đờm qua ống NKQ/canuyn mở khí quản bằng ống thông kín ở BN không đặt  | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.SQ.0006 | Tiền khám | Tách lượt KCB ngtru ở BN thực hiện DVKT cùng nhóm (Thay băng, cắt chỉ; YHCT, PHCN, Khí dun | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.25) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.SQ.0007 | Tiền khám | Tách lượt KCB ngtru ở BN chạy Thận nhân tạo chu kỳ | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.38) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0039 | Thuốc | Thuốc Silymarin sai chỉ định | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.62) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.TK.0009 | DVKT | Dịch vụ kỹ thuật Hút đờm qua ống NKQ/canuyn mở khí quản bằng ống thông kín thống kê thừa | có nêu căn cứ |  | `DVKT_CLOSED_SUCTION_OVER_BED_DAYS` (0.59) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0015 | Xét nghiệm | Đo hoạt độ AST (GOT), ALT (GPT), GGT | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.15) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.TK.0010 | DVKT | Truyền hóa chất tĩnh mạch thống kê thanh toán nhiều hơn ngày sử dụng hóa chất | có nêu căn cứ |  | `VTYT_IV_CATHETER_OVER_DAYS` (0.60) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| VT.SQ.0002 | VTYT | Vật tư y tế của BN ngoại trú | có nêu căn cứ |  | `VTYT_TOTAL_OVER_45_SALARY` (0.66) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TK.SQ.0002 | Tiền khám | Tiền công khám của BN giường ban ngày | có nêu căn cứ |  | `EXAM_IN_INPATIENT_WARD` (0.69) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.KH.0010 | Tiền giường | Tiền giường sơ sinh thanh toán bất hợp lý | có nêu căn cứ |  | `ADMIN_OUTPATIENT_EXAM_ONLY` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.TK.0001 | Dữ liệu | Thẻ mã hóa sai giới tính | có nêu căn cứ |  | `XML_COPAY_OVER_6TLCS` (0.33) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.TK.0011 | DVKT | DVKT không phù hợp giới tính | có nêu căn cứ |  | `DVKT_SEX_MISMATCH` (0.48) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.TK.0002 | Dữ liệu | Thanh toán sai mức hưởng đối với trường hợp KCB BHYT tại PKĐK và TYT | có nêu căn cứ |  | `XML_DOITUONG_KCB_REDUCED_BENEFIT` (0.21) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.SQ.0003 | Dữ liệu | Thanh toán sai quy định đối với BN trái tuyến, thông tuyến tuyến tỉnh, trung ương | có nêu căn cứ |  | `DQ_ZERO_TREAT_DAYS` (0.29) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.SQ.0004 | Dữ liệu | Thanh toán sai quy định đối với các trường hợp người đến khám sức khỏe tại cơ sở KCB | có nêu căn cứ |  | `ICD_Z_PAID_BY_BHYT` (0.35) | Có thể đúng một phần/trùng một phần (cần rà) |
| DV.TK.0012 | DVKT | Dịch vụ kỹ thuật PHCN đề nghị thanh toán BHYT vượt định mức | có nêu căn cứ | TTĐT tạm không chạy chung | `XML_COPAY_OVER_6TLCS` (0.29) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.SQ.0005 | Dữ liệu | Điều trị ngoại trú chỉ phát sinh tiền khám bệnh | có nêu căn cứ |  | `ADMIN_OUTPATIENT_EXAM_ONLY` (0.91) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DL.SQ.0006 | Dữ liệu | Điều trị ngoại trú có số ngày điều trị bằng 0 | có nêu căn cứ |  | `DQ_TREAT_DAYS_MISMATCH` (0.48) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.SQ.0007 | Dữ liệu | Điều trị nội trú có thời gian nằm viện >=4h nhưng thống kê số ngày điều trị =0 | có nêu căn cứ |  | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` (0.52) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.TK.0005 | Xét nghiệm | Thống kê thanh toán XN Hồng cầu lưới cùng ngày y lệnh với Huyết đồ, Tủy đồ | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_PAIR_RETICULOCYTE_WITH_HEMATOGRAM_MARROW` (0.83) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0040 | Thuốc | Thuốc Tadimax | có nêu căn cứ |  | `DRUG_INDIC_ALFUZOSIN_NOT_BPH` (0.81) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.TK.0013 | DVKT | DVKT trong quy trình của DVKT khác | có nêu căn cứ |  | `DVKT_PAIR_LYMPH_DISSECTION_WITH_OTHER_SURGERY` (0.74) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| CD.TK.0003 | CĐHA | Chụp XQ khớp gối 2 tư thế thống kê thanh toán sai quy định | có nêu căn cứ |  | `DVKT_PAIR_XRAY_KNEE_TWO_VIEWS` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| CD.TK.0004 | CĐHA | Chụp XQ khớp vai 2 tư thế thống kê thanh toán sai quy định | có nêu căn cứ |  | `DVKT_PAIR_XRAY_SHOULDER_TWO_VIEWS` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| PT.CN.0010 | PTTT | Phẫu thuật Mở bụng thăm dò, lau rửa ổ bụng, đặt dẫn lưu đồng thời với PT Khâu lỗ thủng dạ  | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_LAPAROTOMY_WITH_ULCER_REPAIR` (0.87) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DL.SQ.0008 | Dữ liệu | Nhân viên y tế thực hiện KCB sai phạm vi hành nghề | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.59) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.TK.0014 | DVKT | Dịch vụ Monitoring sản khoa thanh toán nhiều hơn 01 lần/ngày | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_OBSTETRIC_MONITOR_REPEAT` (0.72) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0041 | Thuốc | Thuốc Gelactive Fort sử dụng ở BN có chống chỉ định | chưa đủ căn cứ pháp lý |  | `ICD_CONTRAINDICATED` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SQ.0003 | Thuốc | Thuốc Lysin+ Vitamin+ Khoáng chất | có nêu căn cứ | TTĐT tạm không chạy chung | `LAB_INTERVAL_URIC_ACID_90D` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0042 | Thuốc | Thuốc Ivabradin | chưa đủ căn cứ pháp lý | TTĐT tạm không chạy chung | `DRUG_CONTRA_IVABRADINE_CONTRAINDICATED` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0043 | Thuốc | Thuốc Gliclazid+ Metformin | chưa đủ căn cứ pháp lý | TTĐT tạm không chạy chung | `DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED` (0.67) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0046 | Thuốc | Thuốc Phalintop | có nêu căn cứ |  | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` (0.75) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0011 | PTTT | Phẫu thuật mở sào bào thực hiện đồng thời với Phẫu thuật tạo hình tai giữa | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_MASTOID_WITH_TYMPANOPLASTY` (0.89) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0012 | PTTT | Phẫu thuật Mở khí quản thực hiện đồng thời với PT Mở sụn giáp dây thanh | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_TRACHEOSTOMY_WITH_THYROID_CARTILAGE_SURGERY` (0.67) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0013 | PTTT | Phẫu thuật Thoát vị bẹn làm đồng thời với Cắt nang thừng tinh | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_PAIR_INGUINAL_HERNIA_WITH_SPERMATIC_CYST` (0.90) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| PT.CN.0014 | PTTT | Dẫn lưu cùng đồ Douglas đồng thời với PT ổ bụng | có nêu căn cứ |  | `DVKT_PAIR_DOUGLAS_DRAIN_WITH_ABDOMINAL_SURGERY` (0.56) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.CN.0008 | DVKT | Nội soi đại trực tràng làm đồng thời với can thiệp ống tiêu hóa | có nêu căn cứ |  | `DVKT_PAIR_COLON_ENDOSCOPY_WITH_GENERAL_ANESTHESIA` (0.38) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.TK.0003 | Dữ liệu | Nhân viên y tế KCB nhiều nơi trong cùng thời điểm | có nêu căn cứ |  | `REF_STAFF_OTHER_SITE` (0.17) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.TK.0004 | Dữ liệu | Biểu mẫu 19, 20, 21 | có nêu căn cứ |  | `BLOOD_PRICE_OVER_MAX` (0.44) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0047 | Thuốc | Thuốc Meclofenoxat | chưa đủ căn cứ pháp lý | TTĐT tạm không chạy chung | `ICD_CONTRAINDICATED` (0.57) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.CN.0009 | DVKT | Đặt sonde bàng quang trong phẫu thuật | có nêu căn cứ | TTĐT tạm không chạy chung | `DVKT_CATHETER_IN_SURGERY` (0.57) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| VT.AG.0001 | VTYT | Thủy tinh thể nhân tạo thanh toán vượt định mức | có nêu căn cứ |  | `VTYT_IOL_OVER_PRICE_CAP` (0.59) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DL.KH.0002 | Dữ liệu | Bệnh nhân KCB ngoại trú nhiều nơi trong cùng ngày | có nêu căn cứ |  | `DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE` (0.18) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.SQ.0009 | Dữ liệu | Bệnh nhân KCB đúng tuyến khác nơi đăng ký ban đầu nhưng không có thông tin nơi chuyển | có nêu căn cứ |  | `XML_TRANSFER_OUT_MISMATCH` (0.25) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.TK.0002 | Tiền Giường | Giường <=4h, <24h thanh toán sai quy định | có nêu căn cứ |  | `BED_STATISTICAL_EXCESS` (0.23) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SC.0048 | Thuốc | Thuốc Colistin thanh toán trong trường hợp chống chỉ định | chưa đủ căn cứ pháp lý |  | `ICD_CONTRAINDICATED` (0.33) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.KH.0011 | Tiền Giường | Giường của bệnh nhân ra viện trước 09h sáng | có nêu căn cứ |  | `DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0016 | Xét nghiệm | Xét nghiệm Bilirubin không phù hợp | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.TK.0005 | Dữ liệu | Bệnh nhân 1 tên 2 thẻ | có nêu căn cứ |  | `EXAM_SECOND_SPECIALTY_FULL_PRICE` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.SQ.0010 | Tiền khám | Nhân viên y tế KCB vượt công suất | có nêu căn cứ |  | `ADMIN_EXAM_OVER_65_PER_DESK` (0.44) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.TK.0007 | Xét nghiệm | Xét nghiệm Định nhóm máu ABO cho người bệnh tại khoa XN | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.29) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.AG.0006 | Tiền giường | Tiền Giường bệnh nhân YHCT | có nêu căn cứ |  | `REF_VTYT_PAY_SEPARATELY` (0.25) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.TK.0008 | Xét nghiệm | Xét nghiệm Phản ứng hòa hợp ở 22 độ trong môi trường nước muối | có nêu căn cứ |  | `LAB_CROSSMATCH_OVER_UNITS` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.KC.0002 | Thuốc | Thuốc Lucentis sử dụng tần suất cao | chưa đủ căn cứ pháp lý |  | `LAB_INTERVAL_RANIBIZUMAB_28D` (0.35) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.KC.0003 | Thuốc | Thuốc Zoledronic sử dụng tần suất cao | có nêu căn cứ |  | `DRUG_INDIC_ZOLEDRONIC_OUT_OF_SCOPE` (0.60) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SC.0049 | Thuốc | Thuốc Mycophenolate | chưa đủ căn cứ pháp lý |  | `DRUG_INDIC_MYCOPHENOLATE_NOT_TRANSPLANT` (0.75) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| VT.SQ.0005 | VTYT | Thanh toán VTYT ngoài cơ cấu giá PTTT khi không thực hiện PTTT có ghi chú "Chưa bao gồm... | có nêu căn cứ |  | `VTYT_IV_CATHETER_OVER_DAYS` (0.24) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| VT.SQ.0006 | VTYT | Thanh toán VTYT có ghi chú "Không thanh toán riêng" trong TT04 | có nêu căn cứ |  | `REF_VTYT_NO_PROCEDURE` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.TK.0006 | Dữ liệu | Nhân viên y tế khám bệnh, kê đơn trong thời gian phát sinh đợt KCB | có nêu căn cứ |  | `XML_CHRONIC_VISIT_TYPE_01` (0.23) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DL.KH.0003 | Dữ liệu | Bệnh nhân KCB sau ngày tử vong | có nêu căn cứ |  | `DQ_TREAT_DAYS_MISMATCH` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.AG.0002 | DVKT | Lọc máu cấp cứu ở người bệnh đã có cầu tay | có nêu căn cứ |  | `DVKT_PAIR_EMERGENCY_DIALYSIS_WITH_VENOUS_CATHETER` (0.15) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0017 | Xét nghiệm | Định lượng PIVKA (Proteins Induced by Vitamin K Antagonism or Absence) sai quy định TT35/2 | có nêu căn cứ |  | `LAB_NEED_HBSAG_HCV_RAPID_NO_LIVER_DISEASE` (0.22) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.KC.0010 | Xét nghiệm | Xét nghiệm Định lượng AFP tần suất cao | có nêu căn cứ |  | `LAB_INTERVAL_HBV_VIRAL_LOAD_90D` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.KC.0011 | Xét nghiệm | Xét nghiệm HCV đo tải lượng tần suất cao | có nêu căn cứ |  | `LAB_INTERVAL_HCV_VIRAL_LOAD_140D` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.CC.0001 | Xét nghiệm | Thanh toán chí phí Cartrige trong cơ cấu giá Xét nghiệm Mycobacterium tuberculosis định da | có nêu căn cứ |  | `BLOOD_PRICE_OVER_MAX` (0.17) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TK.SQ.0004 | Tiền khám | Tiền khám lao ở bệnh nhân tuyến dưới, lĩnh thuốc theo đơn của đơn vị tuyến trên. | có nêu căn cứ | TTĐT tạm không chạy chung | `XML_DOITUONG_KCB_REDUCED_BENEFIT` (0.35) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0050 | Thuốc | Thuốc Calci+ Vitamin D3 sử dụng trong các trường hợp chống chỉ định | chưa đủ căn cứ pháp lý | TTĐT tạm không chạy chung | `DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED` (0.57) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.CC.0004 | Thuốc | Thuốc cản quang trong cơ cấu giá Chụp MRI có thuốc | có nêu căn cứ |  | `LAB_PAIR_MRI_CONTRAST_IN_PRICE` (0.70) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.KH.0003 | DVKT | Lấy nút biểu bì ống tai ngoài | có nêu căn cứ |  | `ENT_ENDOSCOPY_WITH_EAR_WAX` (0.55) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.TK.0003 | Tiền Giường | Giường BN không nằm ghép | có nêu căn cứ |  | `XML_COPAY_OVER_6TLCS` (0.22) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.KH.0007 | Xét nghiệm | Xét nghiệm Tổng phân tích nước tiểu không hợp lý | có nêu căn cứ |  | `LAB_PAIR_CBC_WITH_MANUAL_PLATELET` (0.45) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.SC.0051 | Thuốc | Thuốc Rituximab thanh toán sai quy định TT20 | có nêu căn cứ |  | `LAB_INTERVAL_URIC_ACID_90D` (0.43) | Có thể đúng một phần/trùng một phần (cần rà) |
| XN.TK.0009 | Xét nghiệm | Xét nghiệm LDL nội suy | có nêu căn cứ |  | `LAB_LDL_WITH_LIPID_PANEL` (0.70) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SQ.0004 | Thuốc | Thuốc ngoài Danh mục BHYT | có nêu căn cứ |  | `XML_DOITUONG_KCB_REDUCED_BENEFIT` (0.53) | Có thể đúng một phần/trùng một phần (cần rà) |
| TH.CC.0005 | Thuốc | Thanh toán thuốc cản quang ở BN không thực hiện DVKT được thanh toán thuốc cản quang ngoài | có nêu căn cứ |  | `REF_VTYT_NO_PROCEDURE` (0.69) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| DV.SQ.0008 | DVKT | Thanh toán DVKT cận lâm sàng sai quy định về ký hợp đồng chuyền DVKT CLS | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| TG.TK.0004 | Tiền Giường | Thanh toán tiền giường ở CS KCB có số giường thực kê cao hơn phê duyệt sai quy định | có nêu căn cứ |  | `ADMIN_EXAM_OVER_65_PER_DESK` (0.19) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.TK.0015 | DVKT | Thở máy thống kê thừa so với thời gian ra, vào viện | có nêu căn cứ |  | `REF_VTYT_PAY_SEPARATELY` (0.15) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.AG.0003 | DVKT | Truyền hóa chất tĩnh mạch ở bệnh nhân nội trú áp sai giá ngoại trú | có nêu căn cứ |  | `LAB_LDL_WITH_LIPID_PANEL` (0.26) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| XN.SC.0018 | Xét nghiệm | Xét nghiệm Pro-BNP | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (0.34) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TH.SQ.0005 | Thuốc | Thuốc Trimetazidin | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.36) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.SQ.0011 | Dữ liệu | Nhân viên y tế KCB lao sai quy định | có nêu căn cứ |  | `REF_STAFF_OUT_OF_SCOPE` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TK.SQ.0005 | Tiền khám | Tiền công khám áp sai giá | có nêu căn cứ | TTĐT tạm không chạy chung | `ADMIN_EXAM_OVER_65_PER_DESK` (0.42) | Có thể đúng một phần/trùng một phần (cần rà) |
| DL.TK.0007 | Dữ liệu | NVYT thực hiện DVKT Đông y, PHCN vượt định mức thời gian | có nêu căn cứ |  | `DVKT_PLEURAL_SUCTION_OVER_ONCE_PER_DAY` (0.14) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| DV.AG.0004 | DVKT | DVKT sử dụng giá cũ cao hơn giá mới | có nêu căn cứ |  | `REF_STAFF_LICENSE_EXPIRED` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TK.KH.0002 | Tiền khám | Thống kê thanh toán tiền khám ở BN không thực hiện khám bệnh | có nêu căn cứ |  | `XML_COPAY_OVER_6TLCS` (0.34) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| TG.AG.0007 | Tiền Giường | Thanh toán ngày giường băng ca, giường gấp nguyên giá | có nêu căn cứ |  | `BED_FOLDING_FULL_PRICE` (0.68) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TH.SQ.0006 | Thuốc | Thuốc Covid thanh toán sai quy định | có nêu căn cứ |  | `DQ_ZERO_TREAT_DAYS` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TK.SQ.0006 | Tiền khám | Tiền khám ở BN lĩnh thuốc theo hẹn (không khám bệnh) | có nêu căn cứ |  | `EXAM_PICKUP_ONLY` (0.59) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| XN.SC.0019 | Xét nghiệm | Xét nghiệm Troponin không phù hợp | có nêu căn cứ |  | `LAB_NEED_TROPONIN_NO_CARDIAC` (1.08) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| TG.KH.0012 | Tiền giường | Giường YHCT ban ngày có thời gian thực hiện thủ thuật <04h | có nêu căn cứ |  | `EXAM_REPEATED_SPECIALTY` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |

## 2. Chuyên đề tinh78 (thống kê từ chối quý 3-2026: 58 chuyên đề phân biệt), xếp theo số tiền bị từ chối

Tổng hợp: Đã có quy tắc tương ứng (cần rà điều kiện): **20**; Có thể đúng một phần/trùng một phần (cần rà): **12**; Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS): **26**

| Số tiền từ chối (đ) | Số hồ sơ | Mã TTĐT | Chuyên đề | Quy tắc gần nhất (điểm) | Phân loại gợi ý |
|---:|---:|---|---|---|---|
| 3,125,082,551 | 10570 |  | Thực hiện thủ thuật YHCT_PHCN, DVKT không đủ thời gian theo quy định | `EXAM_REPEATED_SPECIALTY` (0.73) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 1,976,303,973 | 14512 |  | Thanh toán  vượt giường phê duyệt trong giấy phép hoạt động | `PRICE_ABOVE_NQ` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| 551,604,632 | 4044 |  | Thời gian bắt đầu thực hiện DVKT Kết quả có trước Thời gian bắt đầu thực hiện DVKT | `DQ_RESULT_BEFORE_ORDER` (0.58) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 438,931,780 | 4853 |  | Thời gian của chi phí KCB không hợp lý Thời gian bắt đầu thực hiện DVKT sau Ngày ra viện | `ADMIN_STAFF_SAME_TIME_MULTI_PATIENT` (0.38) | Có thể đúng một phần/trùng một phần (cần rà) |
| 271,811,172 | 11771 | TH72 | Thanh toán các thuốc chứa hoạt chất Omeprazol; Esomeprazol; Pantoprazol; Rabeprazol không đúng các t | `REF_STAFF_OUT_OF_SCOPE` (0.24) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 191,183,870 | 232 |  | Chỉ định điều trị nội trú đối với bệnh nhẹ không hợp lý như Rối loạn chức năng tiền đình; Viêm họng  | `DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE` (0.26) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 175,592,215 | 456 | KT243 | Thanh toán thực hiện định lượng Pro-BNP trên bệnh nhân  không có các trường hợp chẩn đoán, theo dõi  | `ICD_CONTRAINDICATED` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 94,443,302 | 729 | AL001 | Người hành nghề KCB trong thời gian nằm điều trị nội trú, nghỉ ốm,nghỉ phép,nghỉ hưởng BHXH vẫn khám | `REF_STAFF_OUT_OF_SCOPE` (0.42) | Có thể đúng một phần/trùng một phần (cần rà) |
| 88,509,314 | 2368 | KT223 | Thanh toán tiền khám bệnh đối với người bệnh ⏎ khám bệnh và vào điều trị nội trú tại khoa cấp cứu kh | `EXAM_IN_INPATIENT_WARD` (0.72) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 66,615,104 | 262 |  | Bệnh nhân thực hiện nhiều DVKT cùng 1 thời điểm | `DVKT_PAIR_PACEMAKER_PROGRAMMING_WITH_ECG` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 58,030,725 | 330 | KT64 | Thanh toán DV Nội soi có sinh thiết (Nội soi thực quản dạ dày tá tràng, nội soi ổ bụng,...) nhưng kh | `DVKT_BIOPSY_WITHOUT_PATHOLOGY` (0.60) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 56,120,925 | 610 | KT02_P1 | Xét nghiệm HbA1C chỉ định không đúng quy định của Bộ Y tế | `LAB_INTERVAL_HBA1C_90D` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 46,764,300 | 508 | KT02_P2 | Xét nghiệm HbA1C chỉ định không đúng khoảng cách quy định của Bộ Y tế | `LAB_INTERVAL_RANIBIZUMAB_28D` (0.61) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 45,260,302 | 1340 | TH20 | Thanh toán thuốc hoạt chất Glucosamin không đúng các trường hợp quy định Phụ lục ⏎ I Thông tư số 20/ | `REF_STAFF_OUT_OF_SCOPE` (0.33) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 35,134,078 | 1090 |  | Nhân viên y tế thực hiện nhiều DVKT cho nhiều bệnh nhân cùng 1 thời điểm | `DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE` (0.83) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 33,180,500 | 91 | KT63 | Thanh toán thuốc có chứa hoạt chất Acid amin + glucose + lipid, Acid amin + glucose ⏎ + lipid + điện | `LAB_INTERVAL_DIALYSIS_6M` (0.27) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 32,398,023 | 798 | TH60 | Thanh toán thuốc có hoạt chất Magnesi hydroxyd + nhôm hydroxyd + simethicon không đúng với tờ hướng  | `ICD_MISMATCH` (0.18) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 23,664,750 | 39 | KT04 | Không thanh toán dịch vụ Điều trị tủy răng khi không chụp Xquang xác định hệ thống ống tủy | `PTTT_ENDODONTIC_NO_XRAY` (0.65) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 22,413,504 | 630 | TH107 | Thuốc có hoạt chất Tenofovir alafenamide, không thuộc danh mục thanh toán BHYT tại ⏎ Thông tư số 20/ | `REF_DRUG_GRADE_CONDITION` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 21,068,108 | 281 | KT240 | Thanh toán đối với các trường hợp người đến khám sức khỏe tại cơ sở khám chữa bệnh | `ICD_Z_PAID_BY_BHYT` (0.49) | Có thể đúng một phần/trùng một phần (cần rà) |
| 19,383,700 | 48 | TH08 | Thanh toán thuốc hoạt chất Galantamin (uống) không đúng các trường hợp quy định Phụ lục I Thông tư s | `REF_STAFF_OUT_OF_SCOPE` (0.29) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 19,044,943 | 614 | TH45 | Thanh toán thuốc hoạt chất Metformin không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đ | `REF_LAB_METFORMIN_LOW_EGFR` (0.32) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 17,141,580 | 134 | KT147 | Dịch vụ kỹ thuật vật lý trị liệu vượt quá số lượng quy định trong ngày điều trị | `VTYT_TOTAL_OVER_45_SALARY` (0.75) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 16,092,290 | 172 | TH04 | Thanh toán thuốc Xatral (số đăng ký VN-14355-11, VN-5617-10) không đúng với tờ hướng dẫn sử dụng tro | `REF_STAFF_OUT_OF_SCOPE` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 14,832,246 | 600 | KT95 | Không thanh toán thêm dịch vụ Siêu âm khi đã thanh toán dịch vụ Chọc sinh thiết u, hạch dưới hướng d | `THYROID_US_WITH_NECK_US` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| 14,529,870 | 561 | KT217 | Không thanh toán siêu âm ổ bụng khi đã thanh toán siêu âm hệ tiết niệu hoặc siêu âm tử cung phần phụ | `DVKT_PAIR_US_ABDOMEN_WITH_URO_GYN` (0.90) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 12,907,254 | 1298 |  | Thanh toán sai quy định các cặp thuốc có tương tác chống chỉ định | `DRUG_SAFETY_PAIR` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 7,604,560 | 48 | TH77 | Thanh toán thuốc Melanov-M, số đăng ký VN-20575-17 không đúng với tờ hướng dẫn sử dụng trong hồ sơ đ | `REF_STAFF_OUT_OF_SCOPE` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 6,341,650 | 95 | KT08 | Thanh toán sai tỷ lệ đối với phẫu thuật thứ 2 trở đi trong cùng một lần phẫu thuật | `PTTT_MULTI_PROCEDURE_RATIO` (0.87) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 6,253,728 | 115 | TH19 | Thanh toán thuốc ginkgo biloba chỉ định không đúng các trường hợp quy định Phụ lục I Thông tư số 20/ | `DRUG_INDIC_GINKGO_OUT_OF_SCOPE` (0.63) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 6,218,100 | 1 | KT121 | Không thanh toán thêm dịch vụ "Chụp Động mạch vành" khi đã thanh toán dịch vụ "Nong và đặt stent độn | `DVKT_PAIR_THROMBUS_ASPIRATION_WITH_STENTING` (0.63) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 5,871,604 | 56 | TH90 | Thanh toán chi phí thuốc Tioga (VD-29197-18) không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký | `ICD_Z_PAID_BY_BHYT` (0.34) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 4,627,323 | 188 | TH21 | Thanh toán thuốc Diacerein cho bệnh nhân từ 65 tuổi trở lên hoặc không có thoái hóa khớp gối/khớp hô | `DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 4,162,467 | 44 | KT102 | Thanh dịch vụ chạy thận nhân tạo, không thanh toán thêm thuốc chống đông hoạt chất ⏎ Enoxaparin (nat | `LAB_PAIR_ANTICOAGULANT_IN_DIALYSIS` (0.17) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 4,156,431 | 228 | TH98 | Thanh toán thuốc Caldihasan, Calcidvn, Abricotis… (mã chi phí 40.1033) không đúng với tờ hướng dẫn s | `ICD_Z_PAID_BY_BHYT` (0.22) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 4,143,766 | 877 | TH32 | Thanh toán thuốc Alphachymotrypsin chỉ định sử dụng không đúng các trường hợp quy định Phụ lục I Thô | `REF_STAFF_OUT_OF_SCOPE` (0.51) | Có thể đúng một phần/trùng một phần (cần rà) |
| 4,016,765 | 38 | TH65 | Thanh toán thuốc có hoạt chất Sylimarin (mã thuốc 40.751): thuốc Silygamma, Carsil 90mg, Fynkhepar k | `REF_STAFF_OUT_OF_SCOPE` (0.11) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 3,355,973 | 409 | TH81 | Thanh toán thuốc Neutrivit (VD-20671-14) và thuốc Savi 3b (VD-30494-18)  không đúng với tờ hướng dẫn | `REF_STAFF_OUT_OF_SCOPE` (0.23) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 3,079,300 | 88 | KT01_4 | Không thanh toán thêm xét nghiệm Vi khuẩn nhuộm soi khi đã thanh toán xét nghiệm Vi khuẩn nuôi cấy đ | `LAB_PAIR_BACTERIAL_CULTURE_WITH_GRAM_STAIN` (0.77) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 2,724,080 | 9 | KT37 | Thanh toán dịch vụ “Định lượng BNP” đối với bệnh nhân chẩn đoán, theo dõi suy tim trên người bệnh su | `DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| 2,283,987 | 21 | TH28 | Thanh toán hoạt chất Moxifloxacin không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đã đ | `REF_STAFF_OUT_OF_SCOPE` (0.19) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 2,160,000 | 2 | TH73 | Thanh toán thuốc Bidilucil không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc ⏎ đã được B | `REF_STAFF_OUT_OF_SCOPE` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 1,595,680 | 36 | KT144 | Không thanh toán DVKT tiêm bắp, tiêm tĩnh mạch, truyền tĩnh mạch, tháo bột, cắt chỉ, thay băng trong | `VTYT_IV_CATHETER_OVER_DAYS` (0.40) | Có thể đúng một phần/trùng một phần (cần rà) |
| 1,183,357 | 35 | TH34 | Thanh toán hoạt chất Famotidine không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ký thuốc đã đượ | `REF_STAFF_OUT_OF_SCOPE` (0.19) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 964,800 | 47 | TH51 | Thanh toán Cao toàn phần không xà phòng hóa quả bơ, Cao toàn phần không xà phòng hóa dầu đậu nành ch | `DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE` (0.28) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 915,140 | 2 | KT84 | Chỉ định dịch vụ Nội soi thực quản, dạ dày, tá tràng đối với bệnh nhân chẩn đoán suy tim | `DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED` (0.47) | Có thể đúng một phần/trùng một phần (cần rà) |
| 693,000 | 15 | TH01 | Thanh toán thuốc chứa hoạt chất Peptid không đúng các trường hợp quy định Phụ lục I Thông tư số 20/2 | `REF_STAFF_OUT_OF_SCOPE` (0.37) | Có thể đúng một phần/trùng một phần (cần rà) |
| 644,800 | 6 | TH62 | Thanh toán thuốc Aminoleban không đúng với tờ hướng dẫn sử dụng trong hồ sơ đăng ⏎ ký thuốc đã được  | `REF_STAFF_OUT_OF_SCOPE` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 566,500 | 6 | KT183 | Thanh toán theo mức giá “Chụp cắt lớp vi tính có thuốc cản quang” khi không sử dụng thuốc cản quang  | `CDHA_CT64_MULTI_PER_DAY` (0.68) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 442,400 | 2 | KT01_18 | Không thanh toán thêm nội soi thực quản - dạ dày - tá tràng khi đã thanh toán dịch vụ nội soi can th | `ENDOSCOPY_DIAG_WITH_INTERVENTION` (0.62) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 431,045 | 8 | KT166 | Thanh toán dịch vụ “Hút đờm qua ống nội khí quản/canuyn mở khí quản bằng ống thông kín (có thở máy)” | `DVKT_CLOSED_SUCTION_NO_AIRWAY_DEVICE` (0.70) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 374,248 | 38 | KT219 | Thanh toán Oxy khi thanh toán đồng thời với ⏎ kỹ thuật thở máy | `LAB_PAIR_OXYGEN_WITH_VENTILATOR` (1.00) | Đã có quy tắc tương ứng (cần rà điều kiện) |
| 315,000 | 7 | TH84 | Thanh toán thuốc chứa hoạt chất Lysin+Vitamin+ Khoáng chất không đúng các trường hợp quy định Phụ lụ | `REF_STAFF_OUT_OF_SCOPE` (0.30) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 276,700 | 3 | KT25 | Thanh toán dịch vụ “Bơm thông lệ đạo” đối với người bệnh không có bệnh chít hẹp điểm lệ, tắc lệ quản | `DVKT_PAIR_SUCTION_WITH_AIRWAY_PROCEDURE` (0.19) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 261,781 | 3 | TH42 | Thanh toán thuốc hoạt chất Levofloxacin không đúng tờ hướng dẫn sử dụng về chống chỉ định trong hồ s | `REF_LAB_METFORMIN_LOW_EGFR` (0.24) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 251,440 | 3 | KT79 | Thanh toán các DVKT phục hồi chức năng đối với các trường hợp chống chỉ định cho người bệnh có khối  | `DENGUE_NS1_AND_ANTIBODY` (0.31) | Chưa thấy quy tắc tương ứng (còn thiếu hoặc cần dữ liệu ngoài file HIS) |
| 210,000 | 5 | TH14 | Thanh toán thuốc chứa hoạt chất Vinpocetin (đường uống, tiêm) không đúng các trường hợp quy định Phụ | `REF_STAFF_OUT_OF_SCOPE` (0.35) | Có thể đúng một phần/trùng một phần (cần rà) |
| 159,000 | 6 | TH48 | Thanh toán thuốc chứa hoạt chất Piracetam không đúng các trường hợp quy định Phụ lục ⏎ I Thông tư số | `REF_STAFF_OUT_OF_SCOPE` (0.39) | Có thể đúng một phần/trùng một phần (cần rà) |

## 3. Nguồn thuoc2024 (các sheet)

| Sheet | Số dòng có nội dung | Nội dung | Đối chiếu với Rule Master |
|---|---:|---|---|
| TÂN_DƯỢC | 532 | Danh mục thuốc tân dược của MỘT bệnh viện (mã HSMT, giá trúng thầu, cột ICD chẩn đoán/ICD chống chỉ định) | Dữ liệu cấu hình của cơ sở, KHÔNG phải quy tắc chung: không nạp cứng vào mã nguồn; nên nạp qua danh mục thuốc/ICD theo tổ chức. Cột ICD của bệnh viện không phải điều kiện thanh toán pháp lý. |
| Sheet2 | 1244 | Phụ lục 01 TT 20/2022 (danh mục thuốc, đường dùng, hạng bệnh viện) | Là nguồn cho quy tắc theo hạng bệnh viện (`REF_DRUG_WRONG_GRADE`, `REF_DRUG_GRADE_CONDITION`); cần nạp thành danh mục tham chiếu, chưa có trong mã nguồn → các quy tắc này trả REFERENCE_MISSING khi chưa nạp. |
| TTT_tuyệt_đối | 54 | Cặp tương tác thuốc chống chỉ định tuyệt đối (QĐ 5948) | Đã có `bhyt-drug-interaction-data.ts` / `DRUG_SAFETY_PAIR`; cần đối chiếu từng cặp khi cập nhật. |
| TTT_tương_đối | 12 | Cặp tương tác chống chỉ định tương đối | Xử lý ở mức MEDIUM (`DRUG_SAFETY_PAIR`, cần đối chiếu). |
| TPĐD | 68 | Phụ lục phân bổ thuốc dược liệu/cổ truyền gói thầu của một Sở Y tế | Dữ liệu thầu của cơ sở, không phải quy tắc. |
| CĐ_Thuốc | 32 | Mã quy tắc TH_TP* (liều tối đa/ngày, liều nạp) theo HDSD/dược thư | Nhóm quy tắc liều dùng (vd Amlodipin ≤ 10 mg/ngày, Amoxicillin–clavulanic liều nạp acid clavulanic ≤ 200 mg) CHƯA có trong Rule Master: cần cột liều/hàm lượng trong file HIS; ghi nhận là còn thiếu. |
| Kangatang | 0 | Sheet rỗng | — |
