# Đối chiếu tài liệu nguồn Drive với bộ quy tắc runtime

Chỉ ghi nội dung chuyên môn/văn bản; không ghi dữ liệu người bệnh hay nhân sự. Trạng thái: **ĐÃ CÓ** (quy tắc runtime sẵn), **MỚI** (bổ sung ở PR kèm tài liệu này), **KHÔNG TRIỂN KHAI** (lý do ghi rõ), **THIẾU NGUỒN**.

## 1. "Tổng hợp chuyên đề xuất toán BHYT — Lớp T10.2024" (xlsx, 6 sheet)
| Sheet | Nội dung | Xử lý |
|---|---|---|
| CĐ thuốc (51 dòng) | Điều kiện thanh toán + mã ICD của ~40 thuốc/nhóm | ĐÃ CÓ: citicolin, ginkgo, piracetam, ornithin, diacerein, glucosamin, alfuzosin, flunarizin, vinpocetin, PPI, galantamin (uống/tiêm), trimetazidin, alpha chymotrypsin, acid thioctic, alendronat, oseltamivir, amoxi-sulbactam, immune globulin, glutathion, rituximab, albumin (REF), palonosetron (khoảng cách), fentanyl. **MỚI**: tolperison/Mydocalm, erlotinib, trastuzumab, sorafenib. KHÔNG TRIỂN KHAI: Anaferon, nimodipin, đạm thận, đạm 3 ngăn, nhũ dịch lipid, Reamberin, hydroxyethyl starch, gadoteric (điều kiện không biểu diễn được bằng ICD/giá trị trong dòng chi phí — cần hồ sơ). Boganic/Bình can/Chorlatcyn/Lilonton/3B-Medi/Trimpol: thuốc nội địa dạng ghi chú nội bộ, nhiều mã ICD "rộng rãi" — chưa đủ căn cứ pháp lý. |
| Xét nghiệm-CLS (14 mục) | Danh sách ICD *ví dụ* cho can thiệp thường quy (bộ mỡ máu, CK, đông máu, siêu âm tim/ổ bụng, điện tim, men gan, tổng phân tích máu/nước tiểu, ure-creatinin) | ĐÃ CÓ: bộ mỡ máu, CK-MB, đông máu cơ bản, khí máu+điện giải. KHÔNG TRIỂN KHAI loại trừ: điện tim, siêu âm tim/ổ bụng, men gan, tổng phân tích — nguồn chỉ liệt kê ví dụ ("chỉ định rộng"), biến thành quy tắc loại trừ sẽ bắt sai hàng loạt. |
| DVKT có điều kiện | ~100 DVKT | Xem `dvkt-103-audit.md` (70/103 có quy tắc). |
| Thuốc có ĐK (3.000 dòng) | Bảng thuốc có điều kiện theo hạng/chuyên khoa | Đã nạp qua P0 (`bhyt-p0-source.generated.ts`). |
| VTYT hưởng BH (432 dòng) | Danh mục VTYT dự thầu, tỷ lệ thanh toán, đơn giá BHYT | Đã có logic VTYT (#867); không dùng giá bệnh viện thay giá BHYT. |
| Tổng hợp | Chuyên đề tổng hợp | Đối chiếu qua thư viện chuyên đề (1.062) khi chương trình rà soát toàn diện được mở. |

Lưu ý nguồn: bảng "CĐ thuốc" ghi mã **R29.1** cho Tolperison (R29.1 vốn là hội chứng màng não, không phải co cứng cơ) — rule dùng I60–I69 (suy từ điều kiện "sau đột quỵ") và giữ R29.1 theo nguồn, đề nghị khoa Dược xác nhận.

## 2. "Thông báo lỗi sau mỗi kỳ giám định" (PDF scan, BV Phụ sản Hà Nội, 10/03/2022, kỳ Q4/2021) — 15 mục
OCR kém, đọc ý chính. ĐÃ CÓ: albumin ≤2,5 g/dl (REF_LAB_ALBUMIN_ABOVE_THRESHOLD), HbA1c ≤1 lần/tháng–90 ngày (LAB_INTERVAL_HBA1C_90D), khí máu + điện giải (LAB_PAIR_BLOOD_GAS_WITH_ELECTROLYTE_LACTATE), Coombs (LAB_NEED_COOMBS_NO_HEMOLYSIS), đông máu (LAB_NEED_COAGULATION_*), sinh thiết cắt lạnh (LAB_NEED_FROZEN_SECTION_NO_SURGERY), oxytocin/vit K trong đẻ (LAB_PAIR_*), hút đờm (DVKT_PAIR_SUCTION_*), mã Z (DQ/Notice). THIẾU CĂN CỨ pháp lý rõ trong văn bản (nguồn nội bộ BV): số ngày giường sau sinh/"ra viện + đơn về" (giữ REVIEW_REQUIRED theo quyết định trước đó), ngày nghỉ phép, đạm 3 ngăn 50%, thay băng thiếu chỉ định, mổ lấy thai thiếu ICD kèm theo (O42, O60), "sinh thiết cắt lạnh 80%" — chưa đủ căn cứ để tự động xuất toán.

## 3. "DANH MỤC THUỐC GIÁM ĐỊNH 2024" (khoa Dược)
115/529 thuốc có ICD; 34 dòng chống chỉ định bổ sung ở #875 (DRUG_SAFETY_ICD, nguồn KD). Rà soát lại ở PR này: bỏ mã **I78.3** (captopril, không phải mã ICD-10 có thật), đã loại **B14** (atorvastatin) từ #875; thông điệp rule nêu rõ đây là chống chỉ định chuyên môn, không đồng nghĩa điều kiện từ chối thanh toán BHYT. Chưa kiểm tra: hiệu lực theo ngày ban hành danh mục (danh mục không ghi hiệu lực), đường dùng (chưa lọc theo đường dùng với 34 dòng này — nguồn có thể áp cho một đường dùng).

## 4. Dữ liệu nhân sự (Quản lý người hành nghề)
- "Quản lý người hành nghề (1).xlsx": 12 hồ sơ **giả định** (ghi rõ "ĐƠN VỊ MÔ PHỎNG") → không nạp.
- "Danh mục hành nghề của Bác sỹ (1).xlsx": danh mục kỹ thuật theo chức danh/chuyên khoa (TT 32/2023) — đã tương ứng bảng `practice_scope_items` (25.432 dòng).
- Hai PDF danh sách nhân sự: ảnh scan, OCR không đạt kiểm tra định dạng → không nạp.
- Supabase: `bhyt_kcb_staff_registrations` = 0, `physician_license_registrations` = 0; `profiles` = 43 tài khoản hệ thống (không có số CCHN, mã BHXH). **BLOCKED**: cần file gốc dạng Excel/CSV của phòng Tổ chức cán bộ; không có nguồn nào khác để tự đồng bộ.
