# Rà thư viện chuyên đề và bàn giao cấu hình Claude — 17/12/2026

## Phạm vi đã thực hiện
Ảnh chụp chỉ đọc 1.062 chuyên đề đang hoạt động trên Supabase; 1.062 khóa duy nhất, lần cập nhật gần nhất 2026-12-17 03:44:29 UTC. Không sửa dữ liệu production. Không chứa dữ liệu người bệnh, nhân sự hay định danh tổ chức. Đây là kiểm toán metadata toàn bộ, không phải 1.062 kết luận pháp lý.
- Kế hoạch loại trùng đã merge PR #894: `topic-dedup-plan-20261217.json`, `topic-dedup-plan-20261217.md`.
- `topic-legal-triage-20261217.json`: đủ 1.062 khóa, trạng thái và cờ dữ liệu, ứng viên số hiệu; sổ nguồn có URL đã biết kể cả URL chưa truy cập được. Không ghi đè trạng thái pháp lý có bằng chứng đang tồn tại.
- Số có trường legal_basis: 502; payment_basis: 585; audit_rule: 363. 401 dòng không có cả ba trường (định nghĩa chính xác là sau trim); 2 dòng tiêu đề được tách riêng.

| Trạng thái phân loại (loại trừ lẫn nhau) | Số |
|---|---:|
| NO_BASIS_FIELDS | 401 |
| SOURCE_INDEX_MATCH_CONDITION_PENDING | 185 |
| NO_NUMBERED_SOURCE_EXTRACTED | 191 |
| SOURCE_REFERENCE_UNVERIFIED | 235 |
| HISTORICAL_REFERENCE_REVIEW | 48 |
| HEADER_NOT_TOPIC | 2 |
| Tổng | 1062 |

181 ứng viên số hiệu khác nhau được trích bằng regex; có số hiệu viết thiếu/sai kiểu, hậu tố nhiễu; không đồng nghĩa 181 văn bản. Các dòng không trích ra số hiệu có thể vẫn chứa dẫn chiếu bằng chữ. Match chỉ mục không chứng minh tài liệu đọc được. Không nâng mức LEGAL_VERIFIED từ bước này.

## Các phát hiện có đọc điều khoản
Nguồn TT39/2024: https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/11/39-byt.pdf (Điều 1, phần bổ sung 4b và 4c).
- KT223, bản dẫn TT39/2024: khoản 1 Điều 4b phân biệt có/không đăng ký khám tại khoa khám bệnh. Chỉ lý do cấp cứu hoặc trùng ngày không đủ để kết luận không thanh toán. Cần trường xác định luồng đăng ký khám; cho REVIEW_REQUIRED khi thiếu.
- KT230: Điều 4c khoản 12 mới đúng với khoa liên chuyên khoa và điều trị nhiều bệnh; payment_basis đang ghi khoản 7,8 và ghi sai loại văn bản QĐ. Không tự chọn giường rẻ hơn; bệnh chính/khoa liên chuyên khoa phải có dữ liệu.
- TG.AG.0007: khoản 13 Điều 4c xác nhận giới hạn 50% đối với băng ca/giường gấp. Mã K, trường dữ liệu và phiên bản QĐ4750 vẫn cần đối chiếu.
- Chuyên đề “Thanh toán tiền giường ngoại khoa sau phẫu thuật không đúng phân loại phẫu thuật”: 4c khoản 7,8 phân loại thấp nhất, trừ chuyên khoa nhi; chưa phân loại dùng giường ngoại khoa loại 4. Sửa ký hiệu văn bản QĐ thành TT, giữ ngoại lệ; không suy từ mã dịch vụ.
- CV4262/BHXH-CSYT ngày 28/10/2016: bản đăng lại trên cổng Hội LHPN TP.HCM: https://phunu.hochiminhcity.gov.vn/cong-van-so-4262-bhxh-csyt-ve-viec-giai-quyet-mot-so-vuong-mac-trong-thanh-toan-chi-phi-kcb-bhyt-post565.html . Chưa có bản ký, chưa xác minh phạm vi còn áp dụng; không nâng 4 rule giường đang REVIEW_REQUIRED. CV8216 chưa xác minh.
- Cần đặc biệt rà văn bản lịch sử: 52/2017/TT-BYT hết hiệu lực 01/07/2025 (https://vbpl.moj.gov.vn/boyte/Pages/vbpq-toanvan.aspx?ItemID=132226), đối chiếu TT26/2025 (https://vanban.chinhphu.vn/?docid=214386&pageid=27160). TT39/2018 và TT13/2019: điều khoản bãi bỏ trong TT22/2023 (https://vbpl.moj.gov.vn/boyte/Pages/vbpq-toanvan.aspx?ItemID=166551); không coi TT22 luôn áp dụng kỳ mới. TT30/2018: danh mục hết hiệu lực tại https://syt.daknong.gov.vn/upload/2005704/20240130/PHU_LUC_QUYET_DINH_CONG_BO_HET_HIEU_LUC_PHAT_HANH_202401261455596350548_335e2.pdf ; rà TT20/2022 và VBHN15. QĐ4210: đối chiếu chuẩn XML mới, không suy ngày thay thế. Giữ nguồn lịch sử, không xóa căn cứ theo kỳ.
- Đường dẫn theo nhóm từ sổ nguồn: VBHN17 DVKT: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/17-vbhn-byt.pdf ; VBHN15 thuốc: https://datafiles.chinhphu.vn/cpp/files/vbpq/2024/12/15-vbhn-byt.pdf ; VBHN14 VTYT: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/8/14-vbhn-byt.pdf ; TT24/2025: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/24-byt.pdf ; NĐ188/2025: https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/188-ndcp.signed.pdf . Có bản PDF không có nghĩa là tất cả điều khoản đã đọc.

## Lệnh thực hiện cho Claude Code
1. Đồng bộ main, kiểm tra PR hiện có và catalog thật, đọc hai file dedup, JSON triage và sổ nguồn. So khớp tổ chức đang cấu hình, 1.062 key và snapshot. Nếu drift, xuất diff mới trước mọi thao tác. Backup xác minh được, dry-run có thể phục hồi; tuyệt đối không hard-delete, không tác động tổ chức khác.
2. 108 cụm, 221 dòng: 27 cụm/29 alias ứng viên (chỉ hợp nhất khi so đủ điều kiện, mã, căn cứ, phạm vi, khoa, kỳ hiệu lực và liên kết); 39 cụm chỉ nhóm, 42 cụm có khác biệt phải giữ riêng đến khi có bằng chứng. Giữ truy vết khóa cũ, liên kết rule, lịch sử báo cáo, tính idempotent. Hai dòng tiêu đề chỉ soft-disable sau khi kiểm tra không được runtime tham chiếu. 280 chưa phân nhóm: gợi ý có căn cứ, không tự gán mơ hồ. Cấu hình staging trước production, chứng minh snapshot + rollback. Không áp dụng khoảng 29 alias một cách mù quáng.
3. Từng chuyên đề: bổ sung nguồn theo URL trên, chỉ nâng LEGAL_VERIFIED sau khi có bản chính thức và số hiệu, điều/khoản/STT, phiên bản, ngày hiệu lực, phạm vi, điều kiện, ngoại lệ, bằng chứng. Nhật ký URL lỗi và thử cơ quan ban hành/CSDL VBPL/Công báo. Không tự tạo ICD/HIS, không xem thông báo giám định hoặc hướng dẫn chuyên môn là căn cứ thanh toán. 401 không có 3 trường, 191 chưa trích số, 235 số chưa đối chiếu chỉ mục, 48 có văn bản lịch sử, 185 match chỉ mục: xử lý theo từng khóa. Bốn phát hiện về TT39 ở trên là yêu cầu sửa, chưa phải nghiệm thu.
4. Giữ một đầu vào, một nút chạy và một khu cấu hình. Chuyên đề là nghiệp vụ, rule là logic thi hành, liên kết nhiều-nhiều. Một lỗi/chi phí không cộng trùng; thiếu dữ liệu = không đánh giá được. Chưa có rule hoặc chưa đủ căn cứ => chỉ REVIEW_REQUIRED hoặc NOT_EVALUABLE, không tính xuất toán. Không coi tên giống nhau là trùng logic. Không mở thêm màn chạy độc lập.
5. Báo cáo trước/sau đầy đủ: raw/active/canonical/alias/variants/header; số còn thiếu nguồn, mismatch, đã xác minh từng điều, mapping rule, mã HIS; giữ 103 DVKT riêng làm checklist chứ không tạo thư viện thứ ba. Đối chiếu 126 chuyên đề DVKT có điều kiện và 72 mã đã gắn; không tự gắn 54 mã thiếu. Đọc migration/schema và kiểm toàn trình bằng dữ liệu tổng hợp rồi XML thật đã ẩn danh. TSC, lint, test, build trong clean clone, CI validate xanh rồi merge và deploy; kiểm production qua tài khoản test nếu có. Không gọi READY chỉ vì CI xanh. Báo riêng các blocker không thể tự khắc phục.
6. Sau bước cấu hình, kiểm toán toàn bộ rule runtime theo authoritative catalog mới nhất: mỗi rule có source/condition/data/test và true/false/missing/boundary; đối chứng dữ liệu thật, có false positive/negative và coverage; ưu tiên giường, công khám rồi thuốc, VTYT, DVKT, nhân sự/thiết bị. Không tạo thêm rule để tăng số lượng khi chuyên đề trùng.
