# BHYT V2 — FINAL HANDOVER (trạng thái hiện hành duy nhất; cập nhật sau b2e8101c + EXAM_VISIT_RATIO_SCALE)

Phiên bản này THAY THẾ mọi số liệu/nhiệm vụ cũ (279 quy tắc, các mục "cập nhật" rải rác). Số liệu quy tắc do script sinh: `docs/bhyt-rule-master.md`.

## 1. Kỹ thuật
- **305 quy tắc** (303 từ nhánh gồm commit ngoài phiên này, + `EXAM_VISIT_RATIO_SCALE`: tiền khám lần ≥3 vượt thang 100/30/10/0 theo QĐ 3556, cận dưới theo dòng có trong file, cảnh báo cần đối chiếu).
- Vitest: 481 file / 3400 test pass; `tsc` sạch (working directory). Gate sạch ở clone độc lập gần nhất: SHA 57281af2 (CI xanh). Commit sau đó (b2e8101c migration bảo mật, rule exam) CHƯA có clone sạch + CI → chạy lại trước khi merge.
- Tiền: tổng ngày giường nhiều khoa phân bổ nguyên (`allocateIntegral`), `amount_basis`/`fundEstimate`, số lượng thiếu → tiền null; bất biến đảo/chia lô có test (`bhyt-order-invariance.test.ts`).

## 2. Bảo mật / migration
- Migration MỚI `20261214000001_bhyt_rls_view_permission_v1.sql`: SELECT = cùng tổ chức + `bhyt_review.view`; thu hồi GRANT anon và quyền ghi của authenticated. Kiểm trên Postgres cục bộ 2 tổ chức giả lập: 60 kiểm chứng PASS, đối chứng âm FAIL với policy cũ (`scripts/bhyt-rls-local-test.sh`). **CHƯA áp production.**
- Chưa áp production: 20261213000003–000007 và 20261214000001. App suy giảm có kiểm soát khi thiếu 000003/000005; staff-registrations cần 000004/000006. Merge = Vercel auto-deploy → cần áp migration + xác nhận bằng đọc schema sống + bạn duyệt.
- Backup free-tier: `supabase db dump` trước khi áp; rollback xem `security-migration-audit.md`, `DEPLOY-ROLLBACK.md`.

## 3. Nghiệp vụ / pháp lý — trạng thái
- Ma trận chuyên đề: `topic-semantic-matrix.md` (796 dòng/444 duy nhất: COVERED 5, IMPLEMENTED_UNVERIFIED 198, PARTIAL 55, MISSING_RULE 51, MISSING_DATA 115, NO_LEGAL_BASIS 9, OUT_OF_SCOPE 11, DUPLICATE 352) — do agent phân loại, chưa kiểm chứng độc lập; cảnh báo: bảng gán rule trong `chuyen-de-matrix.md` có dòng ánh xạ sai rõ ràng (vd Glucosamin → VTYT_STENT_MULTI_PAYMENT) cần rà.
- BLOCKED: PL3 QĐ 5937 (`MA_NHOM` verified:false); Alendronat (cần hạng BV/khoa), Peginterferon (điều kiện DAA, 30%), Cetirizin/Loratadin (không có nguyên văn); T_TRANTT theo ngày hiệu lực và trần giá theo hạng BV (thiếu dữ liệu tham chiếu).
- NOT_DONE: 51 chuyên đề MISSING_RULE (2 agent soạn rule bị ngắt do hết hạn mức tuần; chưa có rule nào được thêm từ nhóm này — nhóm A: 7.72, 3.101, 3.97, 3.22, 3.44, 3.58, 6.68, 7.70, 8.1), 140 trường Data Master chưa parse, nguồn 4 (mới 76 dòng), mở rộng bất biến sang các họ quy tắc khác, pipeline 10k/50k/100k qua đường nhập thật, UI/E2E đầy đủ, P0–P5.

## 4. Trạng thái PR
PR #839 (draft, nhánh `chatgpt/bhyt-v2-core-fixes`). Không merge/deploy khi chưa có duyệt rõ ràng.

## 5. Lệnh tiếp tục
`git push origin bhyt-v2:chatgpt/bhyt-v2-core-fixes`; sau mỗi sửa engine: `node scripts/gen-bhyt-logic-manifest.mjs && node scripts/gen-bhyt-rule-master.mjs`; gate: tsc, lint, vitest, build trên clone độc lập.
