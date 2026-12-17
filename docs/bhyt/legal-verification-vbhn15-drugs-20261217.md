# Đối chiếu VBHN 15/VBHN-BYT (thuốc) — các mục đã đọc, 17/12/2026

Nguồn: https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/12/15-vbhn-byt.pdf (tải trực tiếp, tầng chữ OCR nhiễu; STT và nội dung điều kiện đọc được, ký tự đầu dòng bị mất). Chỉ ghi các mục đọc được rõ. HDSD/Dược thư KHÔNG phải căn cứ thanh toán.

| STT | Hoạt chất | Điều kiện thanh toán đọc được | Quy tắc runtime | Điều kiện chưa kiểm |
|---|---|---|---|---|
| 79 | Diacerein | thoái hóa khớp háng hoặc gối | `DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE` | — (đối chiếu thêm) |
| 80 | Glucosamin | thoái hóa khớp gối mức độ nhẹ và trung bình | `DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA` | mức độ nhẹ/trung bình |
| 82, 83 | Alendronat; Alendronat + cholecalciferol | loãng xương, chỉ tại Bệnh viện Lão khoa TW và khoa cơ xương khớp của BV hạng đặc biệt, hạng I | `DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS` | hạng bệnh viện/khoa sử dụng |
| 344 | Flunarizin | dự phòng cơn đau nửa đầu khi biện pháp khác không hiệu quả | `DRUG_INDIC_FLUNARIZINE_NOT_MIGRAINE` | "biện pháp khác không hiệu quả" |
| 945 | Galantamin | sa sút trí tuệ nhẹ–trung bình trong bệnh Alzheimer | `DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER` | mức độ nhẹ–trung bình |
| 950 | Vinpocetin (tiêm) | triệu chứng thần kinh của sa sút trí tuệ do nguyên nhân mạch | `DRUG_INDIC_VINPOCETINE_NOT_VASCULAR_DEMENTIA` | chỉ dạng tiêm xác nhận; dạng uống chưa đối chiếu |

Hệ quả: các liên kết chuyên đề tương ứng giữ PARTIAL, ghi rõ điều kiện chưa kiểm. Chưa nâng LEGAL_VERIFIED vì chưa đối chiếu hiệu lực/chuyển tiếp và chưa đọc hết văn bản (~khoảng 5.750 dòng OCR).

## Bổ sung đợt 2 (cùng nguồn, đọc rõ)

| STT | Hoạt chất | Điều kiện thanh toán đọc được | Quy tắc runtime |
|---|---|---|---|
| 593 | Nimodipin (tiêm, uống) | điều trị xuất huyết màng não do hình thành mạch não hoặc do chấn thương (đoạn sau về tăng áp động mạch phổi/sau phẫu thuật bị cắt — chưa đọc đủ) | `DRUG_INDIC_NIMODIPINE_NOT_SAH` |
| 949 | Piracetam (tiêm) | điều trị giật rung cơ có nguồn gốc vỏ não | `DRUG_INDIC_PIRACETAM_INJ_NOT_MYOCLONUS` |
| 463 | Albumin (tiêm truyền) | albumin máu ≤ 2,5 g/dl hoặc sốc hoặc hội chứng suy hô hấp tiến triển; thanh toán 70% | `DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS`, `REF_LAB_ALBUMIN_ABOVE_THRESHOLD`, `DRUG_PAY_RATIO_OVER_CAP` |
| 940–942 | Peptid (Cerebrolysin), Cholin alfoscerat, Citicolin (tiêm) | thanh toán 50% trong: đột quỵ cấp tính; sau chấn thương sọ não; sau phẫu thuật chấn thương sọ não; sau phẫu thuật thần kinh sọ não | `DRUG_INDIC_PEPTIDE_NEURO_OUT_OF_SCOPE`, `DRUG_PAY_RATIO_OVER_CAP` |
| 492 | Trimetazidin | điều trị triệu chứng ở người bệnh đau thắt ngực ổn định chưa được kiểm soát đầy đủ hoặc không dung nạp liệu pháp khác | `DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA` (chưa kiểm vế "chưa kiểm soát/không dung nạp") |
| 907 | Acid thioctic | rối loạn cảm giác do viêm đa dây thần kinh đái tháo đường | `DRUG_INDIC_THIOCTIC_NOT_DIABETIC_NEUROPATHY` |
| 283 | Oseltamivir | điều trị nhiễm vi rút cúm | `DRUG_INDIC_OSELTAMIVIR_NOT_INFLUENZA` |
| 401 | Sorafenib | 50% ung thư tế bào gan, tuyến giáp tiến triển (thất bại iod phóng xạ); 30% ung thư thận | `DRUG_INDIC_SORAFENIB_NOT_HCC_THYROID`, `DRUG_PAY_RATIO_OVER_CAP` |

Chưa đọc đủ: Alfuzosin (427, đoạn điều kiện bị cắt), Zoledronic (93), Trastuzumab (402), Rabeprazol/Omeprazol/Lansoprazol (682–685, 677), Rituximab (không tìm thấy bằng OCR). Các mục này giữ PARTIAL, chưa nâng LEGAL_VERIFIED.
