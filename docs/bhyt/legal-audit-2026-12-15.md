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
