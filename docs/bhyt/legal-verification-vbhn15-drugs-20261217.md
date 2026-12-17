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
