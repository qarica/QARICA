# Đối chiếu điều khoản gốc — TT 39/2024/TT-BYT (Điều 4b, 4c, 4d)

Nguồn: `https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt.pdf` (12 trang, tải và đọc văn bản 17/12/2026). TT 39/2024 bổ sung Điều 4a–4d vào TT 35/2016 (khoản 4 Điều 1). Chỉ đối chiếu nội dung điều khoản với câu chữ trong quy tắc/chuyên đề; **không** coi là xác minh hiệu lực/thay thế văn bản (cần bước riêng).

| Điều khoản | Nội dung đã đọc | Đối chiếu engine/chuyên đề | Kết quả |
|---|---|---|---|
| 4b K1 | Chỉ không thanh toán tiền khám khi không đăng ký khám tại khoa khám bệnh mà vào thẳng khoa lâm sàng | KT223, TK.SQ.0001, `EXAM_EMERGENCY_ADMIT` | Đã sửa: chỉ "cần đối chiếu", không giảm trừ khi thiếu luồng đăng ký; công khám ghi tại khoa khám bệnh không gắn cờ |
| 4b K3 | Từ lần khám thứ 2 cùng lần đến: 30% giá, tối đa 2 lần giá | `EXAM_SECOND_SPECIALTY_FULL_PRICE` | Khớp |
| 4b K5 | Bàn khám > 65 lượt/8 giờ: 50% từ lượt 66 | `EXAM_OVER_CAPACITY` | Khớp (engine không tính tiền) |
| 4c K1 (a–d) | Cách tính số ngày; > 4 giờ đến < 24 giờ = 1 ngày; ≤ 4 giờ không tính giường; cấp cứu ≤ 4 giờ vẫn thanh toán tiền khám | `BED_SHORT_STAY`, `BED_STATISTICAL_EXCESS` | Khớp |
| 4c K2 | Cùng ngày 2 khoa: ½ ngày mỗi khoa; ≥ 3 khoa: trung bình cao nhất/thấp nhất (> 4 giờ) | `BED_MULTI_DEPT_DAY_OVER` | Khớp |
| 4c K3 | Giường ngoại khoa tối đa 10 ngày sau mổ; từ ngày 11 giường nội khoa; chuyển viện trừ số ngày đã dùng | `BED_SURGICAL_PRICE_OVER_10_DAYS`, `..._NO_PROCEDURE` | Khớp |
| 4c K4 b | Nằm ghép 2 người: ½; ≥ 3 người: ⅓ | `BED_SHARED_UNDERPAID_RATIO` | Khớp |
| 4c K7, K8 | Một phẫu thuật phân loại khác nhau (trừ nhi): theo loại thấp nhất; chưa phân loại: ngoại khoa loại 4 | Chuyên đề "giường ngoại khoa sau phẫu thuật không đúng phân loại" | Đã sửa ký hiệu QĐ→TT; giữ ngoại lệ nhi |
| 4c K12 | Liên chuyên khoa: giá nội khoa tương ứng; nhiều bệnh: theo khoa điều trị bệnh chính | KT230 | Đã sửa căn cứ (khoản 12, không phải 7,8) |
| 4c K13 | Băng ca, giường gấp: 50% | TG.AG.0007, `BED_FOLDING_FULL_PRICE` | Điều khoản khớp; mã "K" theo QĐ 4750 chưa đối chiếu → PARTIAL |
| 4c K14 | Chờ mổ phải điều trị trước: giá nội khoa | `BED_SURGICAL_PRICE_BEFORE_SURGERY` | Khớp |
| 4d K2 | Nhiều can thiệp cùng lần mổ: 50% (cùng kíp), 80% (khác kíp), thủ thuật 80% | `PTTT_MULTI_PROCEDURE_RATIO` | Khớp |
| 4d K4 (d) | Thay băng vết mổ 15–30 cm sau mổ lấy thai: tối đa 3 lần | `DVKT_CESAREAN_DRESSING_OVER_3` | Khớp |
| 4d K11 | Gây mê: giá phẫu thuật đã gồm gây mê/tê (trừ mắt); thủ thuật chưa gồm gây mê | `ENTROPION_WITH_ANESTHESIA`, cặp DVKT có gây mê | Khớp (rule giữ LOW, đối chiếu hồ sơ) |

Chưa đọc: Điều 4a, 4d K1/K3/K5–K10/K12 và các văn bản VBHN 17/15/14, TT 24/2025, NĐ 188/2025 trong đợt này.
