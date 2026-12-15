# MASTER BACKLOG — BHYT V2 (nguồn theo dõi duy nhất; cập nhật 14/12/2026)

Cập nhật 15/12/2026. Xem [đối chiếu 51 chuyên đề](bhyt/topic-51-review.md). Các số liệu phía dưới là mốc cũ.
Trạng thái: CODED / TESTED / PUSHED / CI / MERGED / DEPLOYED / PROD-VERIFIED. Tỷ lệ tính theo tiêu chí nghiệm thu đã đạt (xem cuối).

| ID | Module | Mô tả | Ưu tiên | Tiêu chí nghiệm thu | Trạng thái | Commit | Blocker / Việc tiếp |
|---|---|---|---|---|---|---|---|
| B-01 | Bảo mật | Siết SELECT/GRANT `bhyt_*` (view + org) | P0 | Test 2 tổ chức giả lập pass + đối chứng âm | TESTED(cục bộ), PUSHED | b2e8101c | Chờ duyệt áp production; kiểm trên Supabase thử nghiệm thật |
| B-02 | Quy tắc | `EXAM_VISIT_RATIO_SCALE` (100/30/10/0) | P1 | Test vi phạm/hợp lệ/thiếu dữ liệu/đảo thứ tự | TESTED, PUSHED | (merge a6342ba1) | Xác nhận định nghĩa "lần khám" với hồ sơ thật |
| B-03 | Quy tắc | 51 mục trong ảnh chụp | P1 | Kiểm thử và xác minh từng văn bản | PARTIAL | PR #848 | 12 mục có mã liên quan, 13 mục có mã mới, 26 mục lọc hồ sơ. Chưa xác minh đủ điều kiện pháp lý. |
| B-04 | Quy tắc | 55 PARTIAL | P1 | Bổ sung điều kiện/ngoại lệ | NOT_DONE | – | – |
| B-05 | Quy tắc | 198 IMPLEMENTED_UNVERIFIED → đối chiếu văn bản gốc | P1 | Căn cứ ORIGINAL_READ | NOT_DONE | – | Có thể sai ánh xạ (vd Glucosamin→VTYT_STENT_MULTI_PAYMENT) |
| B-06 | Dữ liệu | 140 trường Data Master chưa parse + 115 MISSING_DATA | P2 | Parser + alias + test | NOT_DONE | – | – |
| B-07 | Pháp lý | PL3 QĐ 5937; Alendronat/Peginterferon/Cetirizin/Loratadin | P2 | Có nguyên văn | BLOCKED | – | Nguồn bị chặn / thiếu trường dữ liệu |
| B-08 | Tiền | T_TRANTT theo hiệu lực, trần giá theo hạng BV | P2 | Bảng tham chiếu + test | BLOCKED | – | Thiếu dữ liệu tham chiếu |
| B-09 | Dữ liệu lớn | 10k/50k/100k qua đường nhập thật; mở rộng bất biến chunk | P2 | Test + đo | PARTIAL | – | – |
| B-10 | UI/E2E | Cảnh báo "không có phát hiện ≠ đúng" (xong); E2E đầy đủ | P2 | Playwright | PARTIAL | 382fee61 | – |
| B-11 | Hạ tầng | Clean clone + CI cho SHA cuối; Ready for review; merge | P0 | CI xanh, migration áp, được duyệt | NOT_DONE | – | Cần duyệt người dùng |
| B-12 | Tài liệu | PROJECT_STATUS/DEPLOYMENT_STATUS/BACKLOG/NEXT_ACTIONS/SESSION_HANDOVER | P2 | Tồn tại, khớp số liệu | PUSHED | (commit này) | – |

## Tiến độ (tính lại, không dùng tỷ lệ cũ)
- Chuyên đề (ma trận 444 duy nhất sau gộp, `topic-semantic-matrix.md`): COVERED 5 (≈1%), IMPLEMENTED_UNVERIFIED 198, PARTIAL 55, MISSING_RULE 51, MISSING_DATA 115, NO_LEGAL_BASIS 9, OUT_OF_SCOPE 11 (số dòng 796 gồm 352 DUPLICATE). Chỉ "có test + căn cứ gốc đọc xong" mới tính hoàn thành → hiện 5/444.
- Backlog phiên này: 12 hạng mục, 3 đạt nghiệm thu mức TESTED/PUSHED (B-01, B-02, B-12), 0 đạt MERGED/DEPLOYED.
- Merge: 0; Production: không thay đổi.
