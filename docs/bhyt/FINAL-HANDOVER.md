# BHYT — bàn giao phiên (trạng thái hiện hành duy nhất, cập nhật 14/12/2026)

Branch `chatgpt/bhyt-v2-core-fixes` (PR #839, DRAFT, base `main`). Nhánh làm việc cục bộ `bhyt-v2`; đẩy bằng `git push origin bhyt-v2:chatgpt/bhyt-v2-core-fixes`. SHA mới nhất: `git log -1`. Quy ước trạng thái: **PASS** (có test/bằng chứng chạy), **FAIL**, **BLOCKED** (kèm lý do), **NOT_DONE** (chưa làm).

## 1. Kỹ thuật — PASS (có test)
| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| Bằng chứng thực thi ghi tại engine (`EvidenceRecorder`) cho MỌI engine; mọi mã quy tắc trong catalog `ran` | PASS | `bhyt-evidence-engines.test.ts` |
| Bất biến bằng chứng; `failed` = số đối tượng vi phạm duy nhất, KHÔNG cắt bằng `min`; mâu thuẫn → giữ nguyên + lý do + bị từ chối | PASS | `bhyt-rule-evidence.test.ts`, `bhyt-evidence-engines.test.ts` |
| `sanitizeEvidence` nghiêm ngặt (âm/NaN/Infinity/thập phân/sai kiểu/thiếu trường/quá lớn → loại, không ép về 0) | PASS | `bhyt-rule-evidence.test.ts` |
| Bằng chứng ký HMAC từng phần; PATCH batches chỉ cộng phần đã xác minh; thiếu/giả/trùng/khác cấu hình → hạ integrity | PASS (cấp khối; số phần cross do client khai) | `bhyt-evidence-engines.test.ts`, `bhyt-chunk-ledger.test.ts` |
| `buildRunReport`: PASS chỉ khi applicable>0 & evaluated==applicable; không bằng chứng ≠ NOT_APPLICABLE | PASS | `bhyt-run-report.test.ts` |
| Phiên bản: `ruleMasterVersion`, `logic_hash` tự sinh (`node scripts/gen-bhyt-logic-manifest.mjs`, 23 file), `config_version`, commit SHA | PASS | `bhyt-logic-manifest.test.ts` |
| Giường quá lớn chia theo cửa sổ SỞ HỮU theo ngày bắt đầu; hợp cửa sổ = chạy cả giường (findings + bằng chứng) trên 3 seed; neo `BED_DAILY_TURNOVER` xác định | PASS cho họ **bedshared** | `bhyt-cross-partition.test.ts` |
| Rào chắn tiền `bhyt-amount-guard.ts`: NaN/âm → null; vượt thành tiền dòng hoặc không xác minh được dòng nguồn → null + lý do; không cắt về dòng neo; bỏ qua quy tắc liên người bệnh và cấp ca; thống kê trả về trong summary | PASS (rào chắn, KHÔNG phải nghiệm thu công thức) | `bhyt-amount-guard.test.ts` |
| Dữ liệu giả 10k/50k/100k (engine thuốc–xét nghiệm): chia lô = chạy một lần; 1,0/3,3/7,5 s | PASS (engine, không qua HTTP) | `bhyt-large-data.test.ts` |
| Migration: 27 migration BHYT áp sạch + idempotent trên PG16 cục bộ; 11/11 kiểm tra hai tổ chức ở tầng DB | PASS (tầng DB) | `scripts/bhyt-db/two-org-security.sql` |
| Kiểm tra độc lập clone sạch (tsc, lint 0 lỗi, Vitest 464 file/3211 test, build) + CI xanh | PASS cho `e3580ec2` (commit sau chỉ đổi tài liệu/guard — xem mục 6) | `/tmp/vclone96` |

## 2. Nghiệp vụ & pháp lý
- 279 quy tắc: **12 VERIFIED / 16 PARTIAL / 251 UNVERIFIED**, 153 quy tắc không nêu căn cứ trong catalog (số do script sinh, `docs/bhyt-rule-master.md`). Quy tắc chưa đủ căn cứ chỉ là cảnh báo cần đối chiếu, không kết luận xuất toán.
- Đã đọc toàn văn 3 nguồn Drive (nguồn 1, 2, 6) + nguồn 7 (bản trích) — xem `legal-sources-read.md`, `chuyen-de-matrix.md` (453 dòng; so khớp từ khóa, chưa chuyên đề nào xếp loại A), `topic-reconciliation.md` (278/281 mã nguồn 2).
- Quy tắc mới/sửa trong đợt này: Moxifloxacin <18 tuổi (HDSD, MEDIUM — cảnh báo chuyên môn); trước đó: +11 TH_TP*, Mycophenolat/Tacrolimus/Globulin theo TT 20/2022 PL I (OCR), P0 `REF_VTYT_PAY_SEPARATELY`, `VTYT_TOTAL_OVER_45_SALARY`, closed-suction.
- **NOT_DONE (nghiệp vụ):** ampicilin+sulbactam (hoạt chất riêng, KHÔNG dùng căn cứ amoxicilin+sulbactam), amoxi-clav liều nạp, Famotidin, SR/XR, kháng sinh cúm/mắt, omeprazol–clopidogrel, gene/GPB/H. pylori (chưa đối chiếu điều kiện), CT/MRI, thở máy/oxy, truyền hóa chất, PHCN, HSTC/HSCC theo hạng, Phaco, YHCT ban ngày, ngày giường quanh phẫu thuật — mã nguồn có logic liên quan ở một số mục (xem `p1-coverage-matrix.md`) nhưng CHƯA rà ngữ nghĩa với văn bản gốc.
- 8 trường XML của nguồn 6 không xuất hiện trong mã (DON_GIA_TT, MA_DUONG_DUNG, MA_LYDO_VVIEN, MA_NOI_CHUYEN, MIEN_CUNG_CT, TEN_BENH, TINH_TRANG_RV, T_NGOAIDS); 224 trường còn lại chỉ được xác nhận có TÊN trong mã, chưa xác nhận đúng kiểm tra.
- Chưa đọc: nguồn 3 (9,8 MB), nguồn 4/5 (đã dùng lượt trước, chưa đọc lại), PL9 của nguồn 1 (tách chưa tin cậy); TT 04/2017, TT 15/2023, QĐ 5948, TT 01/2017, TT 26/2013, TT 41/2021, TT 01/2025, TT 25/2026, QĐ 3176 đầy đủ, CV 285/2019.

## 3. NOT_DONE / BLOCKED (kỹ thuật & vận hành)
- Ma trận công thức tiền theo từng quy tắc + test kỳ vọng độc lập: NOT_DONE.
- `objectKey` theo ngữ nghĩa từng quy tắc (giường-ngày, cặp chồng lấn, ca); `mergeEvidence` bất biến cho các họ Exam/Staff/Limit/Capacity/Local: chưa chứng minh (chỉ bedshared). NOT_DONE.
- Nhánh còn `skipped`: hạn mức `limit` một ngày >3,5 MB; giường-một-ngày >3,5 MB; staging DB chưa có; chưa test 10k–100k qua HTTP. NOT_DONE.
- Hai tổ chức ở tầng API/RPC/Storage/ứng dụng: NOT_DONE (cần Supabase tương đương). Giao diện trình duyệt: NOT_DONE/BLOCKED (cần phiên đăng nhập an toàn).
- Backup/restore thực tế gói miễn phí: NOT_DONE (không giả định PITR).
- **BLOCKED:** PL3 QĐ 5937 và các site pháp luật bị proxy chặn (không thử lại); danh sách nhân sự KCB chưa được cung cấp.

## 4. Chưa áp production (KHÔNG áp khi chưa được duyệt)
`20261213000003..7` (xác minh bằng metadata chỉ đọc 13/12/2026 — `DEPLOY-ROLLBACK.md`). Merge vào `main` kích hoạt Vercel tự triển khai + cần migration → **phải xin xác nhận người dùng**.

## 5. Trạng thái PR
DRAFT, không merge. Cổng merge chưa đạt: nghiệp vụ P1 chưa nghiệm thu, công thức tiền chưa nghiệm thu, hai tổ chức tầng ứng dụng chưa test, UI chưa test, migration production chưa áp.

## 6. Lệnh tiếp tục
```
cd /home/user/QARICA && git fetch origin chatgpt/bhyt-v2-core-fixes && git checkout -B bhyt-v2 FETCH_HEAD && npm ci && npx tsc --noEmit && npx vitest run
node scripts/gen-bhyt-logic-manifest.mjs   # sau MỌI thay đổi engine
node scripts/gen-bhyt-rule-master.mjs      # sinh lại docs/bhyt-rule-master.md
```
Postgres cục bộ: xem `scripts/bhyt-db/` (initdb + pg_ctl, stub auth, áp migration `*bhyt*` rồi chạy `two-org-security.sql`). Trước khi báo xong: clone sạch đúng SHA cuối, chạy lại tsc/lint/Vitest/build, kiểm CI đúng SHA (`gh api repos/qarica/QARICA/commits/<sha>/check-runs`).

## Cập nhật sau 6e082444 (12/2026)
- Thêm 6 quy tắc thuốc PL7 (ampicilin+sulbactam, cefotaxim/Goldcefo, Phalintop, Tioga, Gelactive Fort, Esomeprazol điều kiện thanh toán) → 285 quy tắc; xem `p1-coverage-matrix.md` nhóm 1/1b.
- Sửa nguồn số tiền: `THANH_TIEN_BH` ưu tiên hơn `THANH_TIEN_BV`; `money-formula-matrix.md` — CHƯA nghiệm thu công thức.
- `data-master.md`: 256/482 dòng chỉ tiêu XML chưa có tham chiếu trong mã (tìm tên, chưa phải kiểm đúng).
- Vẫn NOT_DONE: phân loại A–I chuyên đề (semantic), nguồn 3/4/5/PL9 đọc có hệ thống, test độc lập cho công thức tiền, bất biến mergeEvidence mọi họ cross, big-data nhánh còn bỏ qua, test hai tổ chức tầng app, UI trình duyệt.

## Cập nhật 12/2026 (đợt 2, sau a4bceb1f)
- Tổng 297 quy tắc. Gỡ 1 quy tắc thiếu căn cứ (ceftazidim+avibactam – ICD COVID, BLOCKED). Thêm từ nguồn 3: men gan 90 ngày, SCC, sinh thiết cắt lạnh, điện não đồ, tuổi cetirizin/loratadin, kháng sinh ngoại trú nhiều đợt/quý (cảnh báo chuyên môn, không tiền).
- Nguồn 3, 4 (phần parse được), 5, Phụ lục 9 đã đọc; ma trận PL9: `pl9-matrix.md`. Nguồn 4 còn dòng chưa tách; nguồn 5 là hướng dẫn điều trị → không sinh quy tắc hàng loạt.
- Tiền: đọc MA_PTTT (≠1 → tiền null) và T_TRANTT; ưu tiên THANH_TIEN_BH; sửa công thức quá-số-lần theo từng dòng (`bhyt-excess.ts`) + test độc lập. Công thức giường/khám/giá trần vẫn NOT_DONE.
- Data Master: phân loại phạm vi bảng XML (G/B/N), 8 tên trường cũ của nguồn 6 giải thích.

## Cập nhật sau kiểm toán HEAD 4c0d47aa (12/2026)
- Giường nhiều khoa: công thức tổng (đề nghị − ½(cao+thấp), ≥3 khoa chỉ khoa > 4 giờ) là số duy nhất có căn cứ; phân bổ về dòng bằng `allocateIntegral` (tổng đúng, ≤ thành tiền dòng, độc lập thứ tự). Công thức "thành tiền − ½ đơn giá" từng dòng đã bỏ (xem money-formula-matrix §8).
- `?? 1` ở quy tắc đếm: chuyển sang cận dưới (§7). `cross-partition span` và `BED_OVER_CAPACITY` giữ (lý do ghi trong §7).
- Khái niệm tiền BV/BH/quỹ/cùng chi trả/tự trả: `bhyt-money.ts` (§9); `TYLE_TT_BH` không còn bị nhận nhầm là `TYLE_TT_DV`.
- PL9: COVERED còn 3/48 theo tiêu chí chặt, 20 IMPLEMENTED_UNVERIFIED (xem pl9-matrix.md).
- `ADMIN_STAFF_SAME_TIME_MULTI_PATIENT` dùng giờ thực hiện NGAY_TH_YL.
- CHƯA làm (NOT_DONE): đối chiếu ngữ nghĩa 453 chuyên đề, đọc hết nguồn 4, Data Master từng trường, tinh chỉnh quy tắc thuốc Oxycodon/Peginterferon/Alendronat/Cetirizin/Loratadin, evidence xuyên lô mở rộng, kiểm thử bảo mật hai tổ chức/API/RPC/Storage, UI, backup/restore, tương thích migration, đồng bộ T01-T18-status.md/rule-master-changelog.md/DEPLOY-ROLLBACK.md.
