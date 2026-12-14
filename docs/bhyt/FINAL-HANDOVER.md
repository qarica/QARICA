# BHYT — bàn giao phiên (checkpoint)

Branch `chatgpt/bhyt-v2-core-fixes` (PR #839, base `main`). Nhánh làm việc cục bộ `bhyt-v2`; đẩy bằng `git push origin bhyt-v2:chatgpt/bhyt-v2-core-fixes`. Commit mới nhất: xem `git log -1` (checkpoint ghi ở cuối file này).

## Đã hoàn thành (có test)
- P0: `REF_VTYT_PAY_SEPARATELY` chỉ kết luận khi CÓ ngày ra viện < 01/09/2025 (không thay bằng ngày y lệnh); `VTYT_TOTAL_OVER_45_SALARY` LOW, không quy tiền; closed-suction theo ngày lẻ/giờ thực tế, không quy tiền.
- SỬA LỖI KIỂM TOÁN NGUỒN ĐỘC LẬP: đã XÓA `ruleEvaluated`/`labDrugEvaluated` (suy bằng chứng từ số dòng theo tiền tố mã/`lines.length` — sai). Thay bằng `EvidenceRecorder` (`src/lib/bhyt-rule-evidence.ts`) ghi bằng chứng NGAY TẠI NƠI quy tắc chạy: ran/applicable/evaluated/passed/failed/insufficient/reference_missing/skipped + lý do. Đã gắn ở engine thuốc–xét nghiệm (`bhyt-lab-drug-rules`), DVKT (`bhyt-dvkt-rules`), thông báo giám định (`bhyt-notice-rules`) và nhóm XML/liên người bệnh (skip khi thiếu dữ liệu/phạm vi) trong route import. Các engine CHƯA gắn (giường/nội trú, khám, PTTT/CĐHA, tham chiếu REF_, DQ, hành chính, cross) luôn hiển thị INSUFFICIENT_DATA — chủ ý trung thực, KHÔNG phải PASS.
- `buildRunReport`: PASS chỉ khi applicable>0, evaluated==applicable, không thiếu dữ liệu/danh mục/bỏ qua; không phát hiện ≠ PASS; chưa có bằng chứng ≠ NOT_APPLICABLE; thiếu dữ liệu một phần → INSUFFICIENT_DATA "đã đánh giá X/Y"; thiếu danh mục tham chiếu → REFERENCE_MISSING.
- `ruleMasterVersion` (src/lib/bhyt-rule-version.ts): băm NỘI DUNG từng quy tắc (nhãn, nhóm, hướng dẫn, chủ đề, cấu hình, mức bảo đảm, căn cứ pháp lý `RULE_LEGAL`, tham số engine `labDrugRuleParams`, số hiệu sửa logic `RULE_LOGIC_REV`) → đổi công thức/điều kiện/ngoại lệ/tham số/căn cứ mà giữ mã vẫn đổi phiên bản. Báo cáo lưu thêm `commit` (VERCEL_GIT_COMMIT_SHA/GITHUB_SHA) và `config_version`. QUY ƯỚC: sửa logic trong mã mà không đổi nhãn/tham số → PHẢI tăng `RULE_LOGIC_REV[code]`.
- Test hồi quy: `src/lib/bhyt-rule-evidence.test.ts` (đánh giá một phần, thiếu danh mục, bỏ qua, không bằng chứng, dữ liệu rỗng, gộp chunk, đổi nội dung cùng mã, commit/config).
- P1 (một phần): +11 quy tắc thuốc TH_TP* (279 quy tắc), chỉ định Mycophenolat/Tacrolimus/Globulin miễn dịch theo TT 20/2022 PL I (OCR); 10 căn cứ PARTIAL trong `RULE_LEGAL`.
- P3: `splitStaffByDay` (src/lib/bhyt-file-read.ts) — người thực hiện quá 3,5 MB được cắt theo ngày (mang theo ngày liền trước) thay vì bỏ qua; test trong `bhyt-v2-pipeline.test.ts`. Họ capacity đã có cửa sổ ngày từ trước.
- P3: `src/lib/bhyt-large-data.test.ts` — dữ liệu GIẢ 10k/50k/100k dòng: kết quả chia lô (đảo thứ tự, gửi lại một lô) = chạy một lần. Đo thực: 10k ≈1,0 s; 50k ≈3,3 s; 100k ≈7,5 s (engine thuốc/xét nghiệm), heap +13/+54/+63 MB, payload JSON ≈2/10/21 MB.
- P4: migration `20261213000007_bhyt_replace_department_codes_rpc_v1.sql` (RPC nguyên tử, CHƯA áp production); route `department-codes` gọi RPC, dự phòng sao lưu–khôi phục nếu hàm chưa tồn tại. Đã áp thử toàn bộ 27 migration BHYT lên PostgreSQL 16 cục bộ (stub auth/profiles): chạy sạch và chạy lại idempotent. `scripts/bhyt-db/two-org-security.sql` (11 kiểm tra, 2 tổ chức giả): rollback, cách ly A/B, không ghi chéo, authenticated không gọi được RPC, mọi bảng bhyt_* bật RLS → 11/11 PASS. Test này đã bắt được lỗi thật của bản RPC đầu (id/kind NULL) và đã sửa.

## Chưa hoàn thành
- P0: `evaluated` cho DVKT ad-hoc và nhóm thông báo (chưa có bộ đếm → INSUFFICIENT_DATA); rà toàn bộ công thức tiền còn lại.
- P1: TH_TP2 (amoxi-clav liều nạp), Famotidin, Moxifloxacin, Levofloxacin trẻ em, TH_TP26 (SR/XR không nghiền), TH_TP28/29 (kháng sinh cúm/mắt), TH_TP30 (omeprazol–clopidogrel), gene/GPB/H. pylori, CT/MRI, thở máy/oxy, truyền hóa chất, PHCN, HSTC/HSCC theo hạng, Phaco, YHCT ban ngày.
- P2: 153 quy tắc không nêu căn cứ nào trong catalog (số liệu sinh bởi script, 279 quy tắc); theo `RULE_LEGAL`: 12 VERIFIED / 16 PARTIAL / 251 UNVERIFIED (4 quy tắc XML/DQ mới VERIFIED từ QĐ 3556 Bảng 1); chưa đọc TT 04/2017, TT 15/2023, QĐ 5948, TT 01/2017, TT 26/2013, TT 41/2021, TT 01/2025, TT 25/2026, QĐ 3176 full, CV 285/2019 (file id trong `legal-sources-read.md`/Drive thư mục BHYT). 
- P3 (đã làm thêm): nhóm bàn khám quá lớn được chia theo ngày; `evaluated` có khóa cho 14 quy tắc DVKT/thông báo đặc thù và XML_* chỉ tính khi file có cột XML. Giường vật lý quá lớn được chia theo ngày (giới hạn: chồng lấn qua nửa đêm giữa hai phân vùng ngày không được phát hiện). Còn: một ngày hạn mức `limit` > 3,5 MB và một giường-một-ngày > 3,5 MB vẫn skipped (có báo rõ) (báo rõ, không im lặng); chưa có staging DB; chưa test 10k–100k qua đường HTTP/trình duyệt.
- P4: chưa kiểm thử API/Storage/phân quyền tầng ứng dụng với 2 tổ chức (cần Supabase tương đương); chưa rà các migration chờ trên production thật.
- P5: dashboard BHYT có nút "Hiện tất cả" thay cho cắt cứng 30/20 dòng; chưa rà UI bằng trình duyệt (cần phiên đăng nhập); chưa chuyển PR sang Ready, chưa kiểm xung đột với main.

## Blocker
- Phụ lục 3 QĐ 5937 và các site pháp luật (vbpl.vn, thuvienphapluat.vn, luatvietnam.vn...) bị proxy chặn — không thử lại. Cần người dùng dán nội dung PL3 hoặc cho phép host.
- Danh sách nhân sự KCB BHYT (Excel) chưa được cung cấp.

## Chưa áp production (KHÔNG áp trong phiên dev) — đã XÁC MINH bằng truy vấn metadata chỉ đọc 13/12/2026 (xem `DEPLOY-ROLLBACK.md`)
`20261213000003..7` (findings line_id, staff registrations, run report, staff kind, replace_department_codes RPC) — xác minh trên Supabase sống bằng đọc `information_schema`/`pg_proc` trước khi kết luận.

## Lệnh tiếp tục
`cd /home/user/QARICA && git fetch origin chatgpt/bhyt-v2-core-fixes && git checkout -B bhyt-v2 FETCH_HEAD && npm ci && npx tsc --noEmit && npx vitest run`.
Postgres cục bộ: `initdb` + `pg_ctl` (xem `scripts/bhyt-db/`), áp stub + migration `*bhyt*` theo thứ tự rồi chạy `two-org-security.sql`.

## Cập nhật 14/12/2026 — bằng chứng toàn engine, phần ký, phiên bản, cửa sổ giường

**Đã làm (có test):**
- `EvidenceRecorder` ghi bằng chứng tại điểm thực thi cho MỌI engine (core, khám, dữ liệu, nội trú, tham chiếu, nhân sự, khoảng cách, XML, giường). Test `bhyt-evidence-engines.test.ts` xác nhận mọi mã quy tắc trong catalog đều `ran`.
- Bất biến: applicable = evaluated + insufficient + reference_missing; failed + passed = evaluated; failed đếm theo đối tượng duy nhất (không theo số phát hiện). Bằng chứng mâu thuẫn bị loại.
- Máy chủ ký từng phần bằng chứng (HMAC); `PATCH batches` không tin bằng chứng do client khai, chỉ cộng các phần đã xác minh; thiếu/giả/trùng/không đủ phần → hạ `integrity` → quy tắc chuyển INSUFFICIENT_DATA.
- `config_version` băm từ nội dung thật (danh mục, giá, định mức, cấu hình, tham chiếu); `logic_hash` tự sinh từ 21 file engine (`node scripts/gen-bhyt-logic-manifest.mjs` — BẮT BUỘC chạy lại sau khi sửa engine, test sẽ fail nếu cũ); lưu commit SHA + snapshot cấu hình.
- Giường quá lớn một lượt: chia theo cửa sổ SỞ HỮU theo ngày bắt đầu dòng; mỗi cửa sổ mang theo mọi dòng giao với khoảng ngày của dòng mình sở hữu → không mất chồng lấn qua nửa đêm; hợp các cửa sổ = chạy cả giường (test ngẫu nhiên 3 seed). Dòng không có ngày bắt đầu chỉ ghi nhận thiếu dữ liệu; không vừa giới hạn → báo skipped có lý do.
- Dòng neo của BED_DAILY_TURNOVER chọn xác định (không phụ thuộc thứ tự/phân vùng).

**Còn hạn chế (trung thực):** UI chưa test trên trình duyệt; test hai tổ chức mới ở tầng DB; hạn mức theo ngày >3,5 MB vẫn bị bỏ qua có báo; tổng bằng chứng cửa sổ cross có thể đếm trùng dòng chồng lấn (không ảnh hưởng trạng thái); 251/279 quy tắc chưa xác minh pháp lý; PL3 QĐ 5937 không đọc được; nghiệp vụ P1 (amoxi-clav, Famotidin, fluoroquinolone, gene/GPB/H. pylori, CT/MRI, thở máy/oxy, hóa chất, PHCN, HSTC/HSCC, Phaco, YHCT, ngày giường quanh PT) và rà soát công thức tiền rủi ro theo từng quy tắc CHƯA làm; migration 000003–000007 chưa áp lên production.
**Không merge**: chưa đủ cổng an toàn (xem trên); PR #839 giữ DRAFT.

## Đính chính 14/12/2026 (cuối lượt)
- Câu "nghiệp vụ P1 CHƯA làm" ở trên quá tuyệt đối: nhiều chuyên đề đã có logic từ các lượt trước (xem `p1-coverage-matrix.md`), nhưng CHƯA được rà soát ngữ nghĩa đối chiếu văn bản gốc nên chưa nghiệm thu.
- Mới: `bhyt-amount-guard.ts` (tiền nguy cơ không vượt thành tiền dòng, NaN/âm→null, có ghi chú); `finalize` không còn cắt `failed` bằng `min` — bằng chứng mâu thuẫn được giữ nguyên + có lý do và bị máy chủ từ chối; test bất biến bằng chứng theo cửa sổ giường (3 seed).
- Chưa làm trong lượt này: ma trận công thức tiền theo từng quy tắc, đọc các Excel chuyên đề còn lại, test hai tổ chức ở tầng API/RPC/Storage, kiểm UI trình duyệt, kiểm tra metadata production lần cuối, backup/restore.
