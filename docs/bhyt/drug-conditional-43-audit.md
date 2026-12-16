# Sheet "Thuốc có ĐK" (Tổng hợp chuyên đề xuất toán BHYT — lớp T10.2024) — xử lý từng mục

**Phạm vi đọc:** đọc 100% phần sheet (≈21.500 ký tự). "3.000 dòng" là kích thước lưới Excel (phần lớn trống); nội dung thực là **43 mục thuốc** (đánh số 1–43, mục 12 nằm sau mục 19 trong file). Không có dòng trùng nội dung; trùng về hoạt chất giữa các mục: 36/37/38/40/41/42 (nhóm ức chế bơm proton/kháng H2) → gộp một quy tắc.
**Cách xử lý:** mọi điều kiện có dữ liệu kiểm tra được trong file chi phí (tên thuốc, ICD, tuổi, tỷ lệ thanh toán, ngày) đã có quy tắc; điều kiện cần kết quả xét nghiệm/hồ sơ lâm sàng ghi "dữ liệu cần bổ sung". ICD trong nguồn chỉ là ví dụ → ánh xạ do QARICA suy, ghi rõ "cần khoa Dược xác nhận", chưa DATA_VERIFIED.

| # | Thuốc / nội dung | Quy tắc runtime (mã) | Điều kiện chưa kiểm được → dữ liệu cần |
|---|---|---|---|
| 1 | Citicolin/Cerebrolysin/Cholin alfoscerat tiêm | DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE | mức 50% theo nguồn T10 chưa có trong TT 20/2022 → không dựng quy tắc tỷ lệ |
| 2 | Ginkgo biloba | DRUG_INDIC_GINKGO_OUT_OF_SCOPE | — |
| 3 | L-Ornithin L-Aspartat | DRUG_INDIC_ORNITHINE_ASPARTATE_NOT_HEPATIC_ENCEPHALOPATHY | giai đoạn West Haven ≥2 (hồ sơ) |
| 4 | Nimodipin | DRUG_INDIC_NIMODIPINE_NOT_SAH | — |
| 5 | Piracetam tiêm | DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS | — |
| 6, 7 | Galantamin tiêm / uống | DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE, …_ORAL_NOT_ALZHEIMER | — |
| 8 | Glucosamin | DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA | mức độ nhẹ–trung bình (hồ sơ) |
| 9 | Albumin | **mới** DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS + **mới** DRUG_PAY_RATIO_OVER_CAP (70%) | albumin máu ≤ 2,5 g/dl: cần kết quả XN (trường KET_QUA XML4) |
| 10 | Flunarizin | DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE | thất bại điều trị khác (hồ sơ) |
| 11 | Vinpocetin | DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA | — |
| 12 | Ursodeoxycholic | DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED | tuổi theo biệt dược, bệnh thận |
| 13 | Metformin | DRUG_CONTRA_METFORMIN_CONTRAINDICATED | creatinin <60 ml/ph (XN) |
| 14 | Trimetazidin | DRUG_INDIC/CONTRA_TRIMETAZIDINE_* (#875) | — |
| 15 | Meglumin natri succinat | DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS | — |
| 16 | Acid thioctic | DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY | — |
| 17 | Đạm 3 ngăn | **mới** DRUG_PAY_RATIO_OVER_CAP (50%) | bối cảnh hồi sức/cấp cứu/ung thư/tiêu hóa: khoa + ICD (chưa kiểm vì nguồn không liệt kê ICD) |
| 18 | Đạm thận uống | DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL | — |
| 19 | Glutathion | DRUG_INDIC_GLUTATHIONE_OUT_OF_SCOPE + **mới** DRUG_PAY_RATIO_OVER_CAP (50%) | tiền sử xạ trị/cisplatin–carboplatin trong lượt khác (liên ca) |
| 20 | Immune globulin | DRUG_INDIC_IMMUNE_GLOBULIN_OUT_OF_SCOPE | — |
| 21 | Moxifloxacin | tuổi <18 (DRUG_SAFETY_AGE), liều/ngày | suy tim/suy gan theo biệt dược (ICD đã có ở DRUG_SAFETY_ICD khi có trong danh mục khoa Dược) |
| 22 | Ampicilin+sulbactam | DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION | — |
| 23 | Levofloxacin | DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY…; tuổi <18 | thai/cho con bú (không có trường trong dòng chi phí) |
| 24 | Amoxicilin+sulbactam tiêm | DRUG_INDIC_AMOXICILLIN_SULBACTAM_INJ | — |
| 25 | Kháng sinh ngoại trú nhiều đợt | DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE | nguồn không nêu ngưỡng — giữ như đã có |
| 26 | Goldcefo (cefotaxim) | DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION | trừ từ lọ thứ 4 khi phẫu thuật: nguồn thiếu đơn giá giảm trừ → chưa dựng |
| 27 | Alpha chymotrypsin | LAB_NEED_ALPHA_CHYMOTRYPSIN_NO_EDEMA_CAUSE | — |
| 28 | Diacerein | DRUG_INDIC_DIACEREIN_OUT_OF_SCOPE, DRUG_AGE_MAX_DIACEREIN | tiêu chảy, bệnh gan (ICD có) |
| 29 | Thuốc tê/mê trong cơ cấu | DRUG_ANESTHETIC_IN_SURGERY_PRICE | — |
| 30 | Oxy + thở máy | DRUG_OXYGEN_WITH_VENTILATOR | — |
| 31 | Thuốc sai hạng bệnh viện | **chưa** | hạng bệnh viện của đơn vị + hạng được phép của từng thuốc trong danh mục (hiện danh mục thuốc nạp chưa có cột hạng) |
| 32 | Oxytocin trong cơ cấu đẻ | DRUG_OXYTOCIN_IN_DELIVERY | — |
| 33 | Palonosetron | DRUG_PALONOSETRON_7D | — |
| 34 | Thuốc sai tỷ lệ thanh toán | một phần: DRUG_PAY_RATIO_OVER_CAP (3 thuốc có tỷ lệ nêu rõ trong TT 20/2022) | bảng tỷ lệ của toàn danh mục thuốc (khoa Dược cập nhật trong phần mềm) |
| 35 | Alfuzosin | DRUG_INDIC_ALFUZOSIN_NOT_BPH | — |
| 36–42 | Pantoprazol/Esomeprazol/Famotidin/Rabeprazol/Omeprazol/Lansoprazol | DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX, DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION | nằm hồi sức tích cực, tuổi ≤12 (đã dùng khoa/tuổi khi có) |
| 43 | Tacrolimus | DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE | — |

Thống kê: 43 mục → 39 mục đã có quy tắc (4 mục bổ sung ở PR này: 9, 17 (tỷ lệ), 19 (tỷ lệ), 34 một phần); 1 mục chưa làm do thiếu dữ liệu tham chiếu (31); điều kiện cần kết quả xét nghiệm/hồ sơ: 3, 8, 9, 10, 13, 17, 19, 23, 26.
(Tên mã đầy đủ trong catalog có tiền tố `DRUG_INDIC_`/`DRUG_CONTRA_`/`DRUG_`; đã đối chiếu bằng `grep` trên `bhyt-lab-drug-rules.ts`, chưa kiểm bằng dữ liệu thật.)

## Bổ sung — "Thông báo sau kỳ giám định.docx" (batch 3)

Đã tích hợp (5 quy tắc mới, LOW, tiền null, ánh xạ ICD do QARICA suy — cần chuyên gia xác nhận):
Galanmer (`DRUG_INDIC_GALANMER_NOT_B12_ANEMIA`), Obikiton (`DRUG_INDIC_OBIKITON_NOT_MALNUTRITION`; điều kiện <6 tuổi chưa kiểm), thuốc calci (`DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX`), nội soi tiêu hóa ở suy tim (`LAB_NEED_EGD_WITH_HEART_FAILURE`, ngoại lệ K92), vận động trị liệu hô hấp (`LAB_NEED_RESPIRATORY_KINESITHERAPY_NO_CHRONIC_LUNG_DX`).
Không xây (tránh báo sai): ECG, AST/ALT, X-quang ngực, đường huyết (danh sách cảnh báo nội bộ HIS, không phải quy định); Aquima/Biviantac (mơ hồ); liều Evaldez/vitamin C/cetirizine/Neutrifore/BDF (thiếu danh mục liều); mục phụ thuộc chấm công.
