# Trạng thái T01–T18 (PR #839) — trung thực theo bằng chứng

Ký hiệu: ✅ đã sửa + có test · 🟡 sửa một phần · ⛔ bị chặn bởi thiếu nguồn/quyết định · ❌ chưa làm.
Không mục nào được coi là "nghiệm thu"; không căn cứ pháp lý nào được đánh dấu đã xác minh bản gốc.

| Mã | Nội dung | Trạng thái | Ghi chú / bằng chứng |
|---|---|---|---|
| T01 | Ghép mã–tên theo loại chi phí, người thực hiện ưu tiên mã | ✅ | `bhyt-v2-pipeline.test.ts` |
| T02 | Một bảng MA_NHOM | 🟡 | `bhyt-ma-nhom.ts`: 15 mã (1,2,3,4,7,8,10,12,13,14,15,16,17,18,19) từ HL7 VN Core FHIR 0.10.0 (nguồn thứ cấp trích PL3 QĐ 5937; mã 19 theo QĐ 3176). Mã 5, 6, 9, 11 không có trong nguồn → UNKNOWN. **Cần PL3 QĐ 5937 bản gốc.** Test dùng cấu hình mặc định, không còn bảng giả định. |
| T03 | Chia lô không đổi kết quả | ✅ | Không tách ca; `line_id`; lượt "cross" toàn file cho quy tắc liên người bệnh (client gửi dòng liên quan 1 lần; quá lớn → báo rõ chưa đánh giá toàn file). Giới hạn: tập dòng liên quan > ~3,5MB. |
| T04 | Phân biệt trạng thái tham chiếu kỹ thuật | ✅ | `diag` + coverage: danh mục rỗng / không tìm thấy / thiếu khoa / thiếu ngày / thiếu ngày hiệu lực. "Chưa đẩy cổng BHYT" chưa có nguồn dữ liệu → ❌ riêng. |
| T05 | Giá BHYT theo kỳ hiệu lực | 🟡 | Logic + test xong; migration `20261213000002` (thêm check kỳ hợp lý) **kiểm trên Postgres cục bộ tạm, CHƯA áp production** → trên production vẫn dùng giá đơn cũ. |
| T06 | Kiểm tra nhân sự | 🟡 | Có: người thực hiện→chỉ định, GPHN hết hạn tại ngày dịch vụ, phạm vi hành nghề, phân quyền kỹ thuật (module sẵn có `technique_practitioner_privileges`) theo ngày. Chưa nối: đăng ký KCB BHYT (chưa có nguồn dữ liệu), chứng nhận đào tạo/chuyển giao (`procedure_training_*` chưa ánh xạ sang kỹ thuật). |
| T07/T08 | Giường | 🟡 | MA_BN, thiếu dữ liệu → không kết luận, không mặc định 100%, giường tuần tự vs đồng thời. Ngưỡng 4h/50%/33%, loại giường, hiệu lực giường: ⛔ cần CV 644/KT251 bản gốc. |
| T09/T10 | Nội soi/sinh thiết/XN theo ICD/thuốc | 🟡 | Nội soi cùng ngày+cùng cơ quan, DIACEREIN allow/deny độc lập. Liên kết cơ quan sinh thiết–giải phẫu bệnh: ❌. |
| T11 | Thiết bị/VTYT/PTTT | 🟡 | Hiệu lực thiết bị, danh mục thiếu → REFERENCE_MISSING. Danh mục PTTT/gây mê/gây tê: ❌. |
| T12/T13 | DQ/ADMIN/INTERVAL | 🟡 | Phân loại MA_LOAI_KCB một hàm; ngưỡng LAB_INTERVAL/CDHA_INTERVAL/DVKT_HDF 92 ngày: ⛔ chưa xác minh văn bản (giữ nguyên, gắn "cần đối chiếu"). |
| T14 | Tiền nguy cơ | ✅ | Giữ giá trị gốc từng phát hiện; tách tổng từng quy tắc, không trùng (cận dưới), độc lập, chồng lấn (max/sum), chưa xác định. `line_id` dòng nguồn ổn định; migration `20261213000003` bỏ ràng buộc gộp nhầm (**chưa áp production**; route dò cột nên chạy được cả khi chưa áp). |
| T15 | Rule Master 297 | ✅ (tài liệu) | `docs/bhyt-rule-master.md` sinh bằng `scripts/gen-bhyt-rule-master.mjs`: 297 quy tắc (cập nhật 12/2026; số 279 là mốc cũ); 153 quy tắc không nêu căn cứ nào trong catalog; theo `RULE_LEGAL`: **12 VERIFIED / 16 PARTIAL / 251 UNVERIFIED** (VERIFIED yêu cầu MỌI căn cứ của quy tắc đã đọc bản gốc). |
| T16 | Phân trang đầy đủ | ✅ | `fetchAllRows` cho rules/rule-settings/limits/batches; danh sách chuyên đề phân trang bằng `offset` + khóa sắp xếp duy nhất (`id`), giao diện có nút "Tải thêm chuyên đề" (không còn cắt im lặng ở 1.000 dòng). Nhánh INSURER (BHXH_*) còn được dùng nên giữ. |
| T17 | Sáu trạng thái | 🟡 | `buildRunReport` dùng bằng chứng ghi tại điểm chạy (`EvidenceRecorder`): PASS chỉ khi applicable>0 và evaluated==applicable, không thiếu dữ liệu/danh mục/bỏ qua; thiếu một phần → INSUFFICIENT_DATA (đã đánh giá X/Y); thiếu danh mục → REFERENCE_MISSING; chưa có bằng chứng → INSUFFICIENT_DATA (không PASS). Hiện CHỈ engine thuốc–xét nghiệm, DVKT, thông báo giám định và nhóm XML/cross ghi bằng chứng; các engine còn lại hiển thị INSUFFICIENT_DATA cho tới khi gắn `EvidenceRecorder`. Phiên bản Rule Master theo nội dung + commit + config_version. Sổ đối soát phần nhập (`chunk-ledger`): thiếu phần → không PASS. |
| T18 | Kiến trúc/bảo mật | 🟡 | Test tĩnh: mọi truy vấn API BHYT theo organization_id; không hardcode 79463/Hồng Đức; xóa lô (API + nút UI, nhập đúng tên lô, audit, chỉ xóa dữ liệu của lô). **Chưa có test RLS/cross-org trên DB thật** (cần môi trường thử riêng). |

## Cập nhật 12/2026 (HEAD sau 34a64b1e)
- T03 (chia lô): thêm `bhyt-order-invariance.test.ts` — đảo thứ tự dòng (4 hạt giống) và chia theo ca + mergeEvidence cho giường nhiều khoa, AFB, thay băng, 65 lượt/bàn; phát hiện và sửa lỗi 65 lượt/bàn phụ thuộc thứ tự dòng.
- T07/T08 (giường): `BED_MULTI_DEPT_DAY_OVER` thống nhất công thức tổng/phân bổ (money-formula-matrix §8); TYLE_TT_DV 50/33 chưa giảm mức tối đa (cận trên).
- T14 (tiền): thêm khái niệm BV/BH/quỹ/cùng chi trả/tự trả, `amount_basis`, MA_PTTT/T_TRANTT đã đối chiếu chuẩn gốc; công thức khám/giá trần/VTYT/mức hưởng còn NOT_DONE một phần (money-formula-matrix §9).
- T15: 297 quy tắc; PL9 rà lại chặt: COVERED 3/48 (pl9-matrix.md).
- T17: UI có lưu ý "không có phát hiện ≠ hồ sơ đúng" (test `bhyt-ui-disclaimer.test.ts`).
