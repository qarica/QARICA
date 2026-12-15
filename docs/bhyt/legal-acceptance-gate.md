# Cổng nghiệm thu pháp lý và nghiệp vụ BHYT V2

Baseline: df2a5c809b434bd5b80ac499635b43cac22fe5c2. Không phải biên bản nghiệm thu hoàn thành.

| Cổng | Bằng chứng bắt buộc | Trạng thái ban đầu |
|---|---|---|
| G1 | Danh mục 309 mã được duyệt đối chiếu inventory runtime 321; giải trình từng mã chênh lệch | PENDING |
| G2 | 103 chuyên đề: bản gốc, STT, hiệu lực, chuyển tiếp, ngoại lệ | PARTIAL — ánh xạ ứng viên không phải xác minh |
| G3 | Mỗi mã: dữ liệu đầu vào, phạm vi người bệnh/lượt/thời điểm, điều kiện đủ, thiếu dữ liệu | PENDING |
| G4 | Mỗi mã có tiền: căn cứ thanh toán, số tiền quỹ đề nghị, công thức, chống trùng giảm trừ | PENDING |
| G5 | Test dương, âm, biên, thiếu dữ liệu, ngoại lệ, trước/sau hiệu lực | PENDING |
| G6 | Rule Master, metadata, manifest, CI và build tại cùng SHA | PENDING |
| G7 | Dữ liệu thực tế đã khử định danh, đối chiếu thủ công, nghiệm thu nghiệp vụ | PENDING |

## Quy tắc quyết định
- VERIFIED chỉ khi có bằng chứng đầy đủ theo từng mã, không suy rộng từ nhóm.
- Thiếu điều kiện lâm sàng hoặc căn cứ tiền: cảnh báo rà soát, không tự xác định giảm trừ.
- Không tự phê duyệt 12 mã chênh lệch hoặc tạo mã mới.
- Không merge/deploy khi các cổng bắt buộc chưa đạt; không ghi dữ liệu production.
- Tài liệu PR #850 là đầu vào kiểm toán, không phải phê duyệt pháp lý.

## Mẫu dòng nghiệm thu
Mã | Chuyên đề | Nguồn gốc + điều/STT/trang | Hiệu lực/chuyển tiếp | Điều kiện/ngoại lệ | Trường dữ liệu | Logic | Tiền | Test + SHA | Trạng thái | Người duyệt
