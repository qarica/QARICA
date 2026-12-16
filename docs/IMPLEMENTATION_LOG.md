# IMPLEMENTATION LOG — QARICA BHYT V2 (PR #839, DRAFT)

Mục đích: lưu trạng thái để phiên sau tiếp tục ngay. Không chứa dữ liệu bệnh nhân/nhân sự.

## Trạng thái kiểm thử (14/12/2026)
- Clone độc lập tại `fb918991` : `npm ci`, `tsc` 0 lỗi, lint 0 lỗi/16 cảnh báo, vitest 480 file/3396 test pass, `npm run build` OK.
- CI GitHub `validate` + Vercel Preview Comments: success tại `fb918991`.
- 305 quy tắc trong catalog; 238/238 ID audit có trong Rule Master.

## Đã làm trong phiên này
- `EXAM_VISIT_RATIO_SCALE` (QĐ 3556: lần khám 2–4 = 30%, 5 = 10%, ≥6 = 0%); tiền null khi thiếu giờ/tỷ lệ.
- `DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE` (DV.AG.0003, TT 22/2023 PL3 STT 1181/1182); tiền null (thiếu bảng giá).
- Migration `20261214000001_bhyt_rls_view_permission_v1.sql` + test 2 tổ chức giả lập (60 PASS) — CHƯA áp production; bị thay bằng nghiêm hơn bởi `20261214000002_bhyt_api_only.sql`.
- Tài liệu: PROJECT_STATUS, DEPLOYMENT_STATUS, MASTER_BACKLOG, NEXT_ACTIONS, SESSION_HANDOVER, `bhyt/audit-238-triage.md`, cập nhật `bhyt/T01-T18-status.md` (T15/T16/T17).

## Kiểm thử migration cục bộ (14/12, Postgres 16 tạm, KHÔNG production)
- Áp 20261214000001→000005 lên bản sao DB `t2`: không lỗi; chạy lại lần 2 (idempotent) không lỗi.
- Quyền: `anon`/`authenticated` KHÔNG có SELECT trên `bhyt_review_findings` và KHÔNG có EXECUTE trên `bhyt_replace_limits`; chỉ `service_role` có.
- GIỚI HẠN: bảng trong DB tạm là bản rút gọn (id, organization_id, v) nên CHƯA kiểm được hành vi RPC (rollback nguyên tử khi lô lỗi, khóa advisory, giới hạn kích thước) với cột thật. Cần staging có schema thật (hoặc supabase branch — tốn phí, chưa được duyệt). Không có migration "down": rollback = khôi phục từ `supabase db dump` trước khi áp.

## Cụm 2 (14/12): hiệu năng, dữ liệu bẩn, RPC/DB
- `src/lib/bhyt-full-engine-perf.test.ts`: chạy 11 engine trên dữ liệu giả lập 10k/50k/100k dòng: bằng chứng hợp lệ (`validateEvidence`), tiền hữu hạn ≥0, ĐẢO THỨ TỨ cho cùng kết quả. Đo: 10k≈2s, 50k≈8s, 100k≈16s, heap ≈184MB; chậm nhất `dvkt` (≈7s/100k) rồi `labdrug` (≈5s) — tuyến tính, chưa cần tối ưu. Engine `interval` chưa được kích hoạt trong benchmark (0ms; cần danh sách chuyên đề) → chưa đo.
- Test dữ liệu bẩn (NaN/±Infinity/âm/1e15/ngày hỏng/thiếu mã) phát hiện 2 lỗi thật, ĐÃ SỬA: `EXAM_VISIT_RATIO_SCALE` sinh tiền không hữu hạn (nay tỷ lệ phải hữu hạn 0–100, thành tiền NaN/âm → null); `EXAM_WITH_ENT_ENDOSCOPY` vừa có phát hiện vừa ghi thiếu dữ liệu (failed>evaluated → bằng chứng mâu thuẫn).
- `scripts/bhyt-rpc-local-test.sh` + `supabase/tests/bhyt_rpc_scratch_test.sql`: schema dựng từ 33 migration thật trên Postgres cục bộ (stub bảng ngoài BHYT); 17/17 PASS: thay thế nguyên tử, rollback khi lỗi giữa chừng (dữ liệu cũ còn), từ chối >500/>5000 dòng, org null, payload sai, lô lệch phiên bản bị hủy toàn bộ, không đụng tổ chức khác, quyền anon/authenticated bị chặn, concurrent 2×60 phiên cùng tổ chức → còn đúng 1 bộ (không xen kẽ, không trùng), pg_dump/pg_restore giữ nguyên số dòng và quyền.
- Giới hạn còn lại: `bhyt_replace_rules` chưa có ca test riêng (chỉ kiểm quyền); stub bảng ngoài BHYT không phản ánh hết production; chưa kiểm bằng staging Supabase thật.
- PHCN 3.101 (≤6 DVKT/ngày; vận động ≤3, hoạt động ≤2, ngôn ngữ ≤2, vật lý ≤4): KHÔNG viết quy tắc mới vì thiếu bảng mã nhóm kỹ thuật; tổ chức có thể cấu hình `LIMIT_EXCEEDED` (CASE_DAY, PREFIX) theo mã. Không bịa mã chương PHCN.
- VT.SQ.0003/0004 nguồn ghi "chạy lại từ Q2/2024" / "tạm không chạy theo BB 01/02/2023": 0004 đã có `LAB_PAIR_INJECTION_SUPPLIES_WITH_INJECTION_SERVICE`; 0003 (VTYT khi không có thuốc tiêm cùng ngày/khoa) chưa viết — cần phân loại thuốc tiêm theo đường dùng.

## Cụm 3 (14/12): nghiệp vụ chuyên đề + công thức tiền
- Quy tắc mới (+4 → 309): `DVKT_BURN_BATH_OVER_CASE_CAP` (3.74, ≤1/đợt), `DVKT_WHIRLPOOL_OVER_CASE_CAP` (3.79, ≤5/lượt), `DVKT_JOINT_INJECTION_OVER_CASE_CAP` (3.91, ≤3/đợt) — bảng `CASE_CAP_RULES` trong `bhyt-dvkt-rules.ts`, thêm chuyên đề cùng dạng = thêm một dòng; tiền = null (văn bản gốc chưa xác minh); `LAB_PAIR_XPERT_CARTRIDGE_IN_PRICE` (6.68). Cộng `DVKT_CHEMO_INPATIENT_OUTPATIENT_PRICE` (3.44) ở cụm trước.
- Công thức tiền: 7 engine (admin, data-quality, dvkt, lab-drug, notice, pttt-cdha, reference, vtyt-tender) từng dùng `amount ?? unit_price*quantity ?? unit_price` — tức MẶC ĐỊNH SỐ LƯỢNG = 1 và không kiểm NaN/âm. Nay dùng chung `lineAmount` (`bhyt-excess.ts`): thành tiền hợp lệ ≥0, hỏng → null, thiếu thì đơn giá × số lượng hợp lệ, thiếu số lượng → null. Test hồi quy trong `bhyt-lab-drug-rules.test.ts`. Trước đó đã sửa riêng `bhyt-exam-fee-rules.ts` (tỷ lệ 0–100).
- `src/lib/bhyt-topic-rule-map.ts` (+test): 49 chuyên đề MISSING_RULE → IMPLEMENTED 5 · PARTIAL 7 · CONFIG_ICD 20 · CONFIG_EXCLUSION 1 · CONFIG_LIMIT 2 · NEEDS_REFERENCE 14 (mỗi dòng NEEDS_REFERENCE nêu chính xác dữ liệu cần). CONFIG_ICD: khi tổ chức chưa nạp danh mục dịch vụ–ICD thì ICD_* trả REFERENCE_MISSING (đã có test). Chưa tính là "đã giải quyết" các dòng NEEDS_REFERENCE/CONFIG_* về mặt nghiệp vụ — chỉ có cơ chế.
- Ma trận cũ `chuyen-de-matrix.md`: gỡ 98 ánh xạ từ khóa sai (mã chung gán cho nhiều chuyên đề); quét heuristic 194 dòng IMPLEMENTED_UNVERIFIED cho thấy 0 mã quy tắc không tồn tại và chỉ 15 dòng độ trùng từ khóa thấp (đa số là khác ngôn ngữ, chưa kết luận sai).
- Test: `bhyt_replace_rules` 8 ca (SQL, tổng 25/25 PASS); interval benchmark kích hoạt thật (100k dòng, 1.650 phát hiện, ~30ms, đảo thứ tự giống nhau); `bhyt-six-status-ui.test.tsx` render panel và xác nhận sáu nhãn, thiếu dữ liệu/danh mục không hiện "Đạt"; vitest.config thêm alias `@` + JSX automatic.
- INSURER vs V2: nhập BHXH_* đã tách theo tiền tố mã; ca BHXH nêu mà V2 đã cảnh báo được đếm `pre_warned_cases` (không nhân đôi tiền: báo cáo tách `insurer` và `warned` trong `bhyt-report.ts`). Chưa có test E2E trộn hai nguồn trên cùng lô.
- P0 (đợt hoàn thiện cuối): `lineAmount` nay nhận biết cơ sở giá (`amount_basis`/`unit_price_basis` BH|BV|UNKNOWN; giá BV → null; không mặc định số lượng; hệ số pay/bh_ratio hợp lệ (0,100]; kết quả hữu hạn ≥0); `bhyt-full-engine-perf.test.ts` sửa kiểm tra aggregateRisk (sum_all, lower_bound, đảo thứ tự), phân loại dòng đúng nhóm, đo RSS/heap lấy mẫu (không gọi chênh heap là "peak"); `scripts/bhyt-rpc-local-test.sh` + `bhyt_rpc_scratch_test.sql` dựng schema tự thân, ON_ERROR_STOP, từ chối PGHOST không phải local, 120/120 RPC đồng thời, so nội dung sau restore (33/33 PASS, negative control exit 1).
- P1: ánh xạ 4.33/4.35 → `DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING` đã đọc regex `a` (cầm máu/thắt mạch…bỏng; rạch hoại tử bỏng): đúng logic. Chưa nâng chuyên đề nào lên VERIFIED (chưa đối chiếu văn bản gốc).

## Quyết định
- Giữ nhánh `kind=INSURER` (BHXH_*): đang được UI/báo cáo/dữ liệu cũ dùng.
- Không suy diễn tiền khi thiếu căn cứ: cảnh báo ≠ xuất toán.

## Blocker (cần nguồn, không tự bịa)
- 3.101 PHCN vượt định mức, 7.70/TH.CC.0004-0005 cản quang: cần danh mục phân loại DVKT/cờ "chưa bao gồm".
- 6.68 cartridge Xpert (nguồn viện trợ), 3.58 (QĐ 5643), 7.72 (danh mục TT20/2022), PL3 QĐ 5937 bản gốc (mã MA_NHOM 5,6,9,11).
- Ngưỡng giường 4h/50%/33% theo CV 644/KT251 bản gốc; ngưỡng INTERVAL 92 ngày; T_TRANTT theo ngày và trần theo hạng BV.
- Subagent bị giới hạn tới 16/12 07:00 UTC.

## Việc tiếp theo
1. Áp migration 20261213000003–000007, 20261214000001–000005 lên STAGING/branch DB rồi kiểm rollback + RLS (chưa có staging; production CẤM tới khi được duyệt phát hành).
2. Rà 51 chuyên đề MISSING_RULE còn lại khi có nguồn; sửa ánh xạ chuyên đề→quy tắc sai (chuyen-de-matrix.md).
3. Test dữ liệu lớn 10k/50k/100k, UI/E2E, backup/restore.
4. Cập nhật số liệu SHA/test ở đây sau mỗi commit; clone độc lập `/tmp/vclone104`.

## Điều kiện phát hành (chưa đạt)
Không merge main / deploy / áp migration production khi chưa có duyệt phát hành riêng của người dùng. CI xanh ≠ hoàn thành.

## 2026-12-16 — P2 nhóm A (PHCN/chỉnh hình) đợt 1
- Thêm 3 quy tắc cảnh báo giới hạn số lần trong ca (DM2 mục 25, 28–29, 30–34): `DVKT_WHEELCHAIR_TRAINING_OVER_CAP`, `DVKT_ORTHOSIS_MULTI_JOINT_OVER_CAP`, `DVKT_ORTHOSIS_SINGLE_USE_OVER_CAP`. Mức LOW, tiền null, thiếu số lượng → thiếu dữ liệu.
- Căn cứ: bảng tổng hợp DVKT có điều kiện (TT 39/2024, TT 35/2016) trong tài liệu của đơn vị; chưa đối chiếu bản ký gốc → verification PARTIAL, chưa LEGAL_VERIFIED.
- Chưa làm (cần dữ liệu tuổi/đợt/lịch sử): mục 19–24, 26 (tuổi), 27 (đợt điều trị), 39.
- Catalog 326 quy tắc.

## 2026-12-16 — P3 báo cáo + P4 sửa độ chính xác `VTYT_OVER_DON_GIA_BH`
- P3: thêm `docs/bhyt/p3-bed-audit-report.md` (4 mã "Chưa rõ căn cứ", giữ REVIEW_REQUIRED; CV 4262 và bản tham khảo CV 8216 chưa kiểm tra xác thực/hiệu lực).
- P4: `VTYT_OVER_DON_GIA_BH` không còn so đơn giá bệnh viện (`unit_price_basis=BV`) với DON_GIA_BH — ghi thiếu dữ liệu thay vì cảnh báo, vì giá bệnh viện cao hơn mức BHYT không phải sai sót.

## 2026-12-16 — P6 kiểm toán nhất quán catalog
- Thêm `docs/bhyt/p6-data-audit.md` (326 quy tắc, 0 trường rỗng, 14/326 có ORIGINAL_READ) và tổng hợp blocker pháp lý.

## 2026-12-16 — P2 đối chiếu ánh xạ DM2 105–108
- Quy tắc đã có trong main nhưng ma trận ghi "—": `DVKT_PAIR_BURN_SURGERY_WITH_BURN_DRESSING` (DM2 105, 106, 107: ghép da, rạch hoại tử, cầm máu/thắt mạch bỏng + thay băng bỏng) và `DVKT_PAIR_DELIVERY_WITH_PERINEAL_REPAIR` (DM2 108). Sửa ánh xạ trong `acceptance-matrix.md`; không đổi logic. Còn 64/103 chuyên đề chưa có mã ứng viên (đếm trực tiếp từ ma trận).

## 2026-12-16 — Số liệu thật trên Supabase sống + lần chạy dữ liệu thật đầu tiên
Đọc trực tiếp schema/dữ liệu sống (CLAUDE.md mục 6), chỉ đọc:
- **Đính chính:** các ghi chú trước đó "11 migration BHYT chưa áp" đã LỖI THỜI. Trên production hiện có: cột `bhyt_review_findings.line_id`, `bhyt_import_batches.run_report`, `bhyt_kcb_staff_registrations.reg_kind/list_completeness`, và 4 RPC `bhyt_replace_limits/rules/bulk_apply/replace_department_codes`; `supabase_migrations.schema_migrations` có 8 phiên bản mới từ 13–16/12/2026 (áp bởi phiên/công cụ khác). Còn thiếu ít nhất `effective_from/effective_to` trên `technique_source_records` (migration 20261213000002). Chưa rà đủ 11 file từng cái.
- Số dòng: `bhyt_review_rules` 3.404; `bhyt_reference_items` 5.145; `bhyt_vtyt_catalog` 171; `bhyt_department_codes` 39; `practice_scope_items` 25.432; `department_practice_scopes` 2; `bhyt_review_rule_settings` 0; `bhyt_review_limits` 0; `bhyt_review_findings` 0; `bhyt_kcb_staff_registrations` 0; `physician_license_registrations` 0.
- **Vì sao `bhyt_kcb_staff_registrations` trống:** chưa có ai nạp. Nguồn trên Drive về nhân sự KBCB BHYT/hành nghề là PDF (không phải bảng tính importer đọc được) và chứa dữ liệu cá nhân nhân viên; engine coi danh sách rỗng là UNKNOWN nên không phát cảnh báo giả.
- **Chạy engine trên file XML3 thật (Drive, "Giường xử lý.xlsx", xử lý cục bộ, không đưa định danh vào repo/log):** 1.271 dòng, 488 ca, parse không thiếu cột. Chỉ 16/261 quy tắc có dữ liệu áp dụng (file chỉ gồm dòng giường). Kết quả: `BED_SHARED_UNDERPAID_RATIO` 1.025 dòng, `BED_STATISTICAL_EXCESS` 259, `BED_SHORT_STAY` 24, `DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE` 53, `DQ_RESULT_AFTER_DISCHARGE` 25, `DQ_TREAT_DAYS_MISMATCH` 21. Tiền nguy cơ của mọi cảnh báo giường là null vì file chỉ có `DON_GIA_BV` (giá bệnh viện), không có giá BHYT — đúng nguyên tắc không đoán giá.
- **Đối chiếu với chú thích của chính file** (cột `THONG_TIN_TRUNG`, `TYLE_TT_DC`=50, `NGAY_TK`, `TU_NGAY/DEN_NGAY`): engine trùng 1.025/1.271 dòng (80,6%). 245 dòng còn lại engine không báo vì theo `NGAY_YL→NGAY_KQ` hai dòng không chồng lấn ≥ 4 giờ, trong khi file chú thích chồng lấn theo kỳ `TU_NGAY→DEN_NGAY` / `NGAY_TK`. Số lượng (`SO_LUONG_BV`) không khớp thống nhất với kỳ nào, nên file này là bản đã xử lý, không phải XML3 thô; CHƯA kết luận engine sai hay file sai và CHƯA đổi cách xác định kỳ giường. Cần xác nhận ý nghĩa `TU_NGAY/DEN_NGAY/NGAY_TK` với người lập file.
