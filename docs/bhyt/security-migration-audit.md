# BHYT — kiểm toán bảo mật ứng dụng + đối soát migration (14/12/2026)

Phạm vi: `src/app/api/bhyt-review/**` (19 route), `src/lib/bhyt-review-server.ts`, `supabase/migrations/*bhyt*`, và Supabase sống (project `lqohehsggcdcpdlgdlgz`).
Phương pháp: đọc tĩnh mã nguồn + truy vấn CHỈ ĐỌC (`pg_class`, `pg_policies`, `pg_proc`, `information_schema`, `storage.buckets`, `list_migrations`, `get_advisors`, và vài phép ĐẾM dòng). Không đọc dữ liệu bệnh nhân/cá nhân, không ghi, không áp migration.
Test bảo vệ mới: `src/lib/bhyt-security-routes.test.ts` (30 test, đọc mã nguồn route).
Nguyên tắc CLAUDE.md số 6: kết luận "live" dưới đây dựa trên schema sống, không suy từ file repo hay `schema_migrations`.

## 1. Kết quả theo hạng mục

| # | Hạng mục | Kết quả | Ghi chú ngắn |
|---|----------|---------|--------------|
| A1 | Mọi route xác thực | PASS | 19/19 route gọi `bhytApiContext(...)` ở câu lệnh đầu handler, trước mọi truy cập DB/đọc body (test khẳng định). `import` bọc trong `handlePost`, quyền kiểm ngay đầu hàm này. |
| A2 | view cho đọc / manage cho ghi | PASS (có ghi chú) | GET = `bhyt_review.view`; POST/PUT/PATCH/DELETE = `bhyt_review.manage`. Ngoại lệ có chủ đích: `[id]/respond` PATCH dùng `bhyt_review.respond` (khoa tự trả lời), bổ sung kiểm phạm vi khoa + `sent_at` + 404 nếu không thấy. Ghi chú: `bhyt_review.manage` KHÔNG ngầm gồm `view` — không route nào đòi cả hai (việc gán quyền do vai trò). |
| A3 | Mọi DB/RPC/Storage khoá theo org của người gọi | PASS | Org lấy từ `profiles.organization_id` của `auth.user` (`callerOrganizationId`), không từ request. Không route nào đọc `organization_id`/`org` từ body/query/form. Mọi truy vấn bảng `bhyt_*` (và `technique_*`, `departments`, `practitioner_credentials` được join) có `.eq("organization_id", ctx.organizationId)` hoặc đi qua `applyFindingFilters`; mọi `update/delete` đều có eq org; mọi insert đóng dấu org từ ctx. Không route nào gọi RPC hay Storage. |
| A3b | Ngoại lệ cần lưu ý | PASS (thông tin) | (1) `technique_shared_codes` đọc không lọc org — bảng danh mục dùng chung, không có cột `organization_id` (xác nhận trên live). (2) Thăm dò cột `select(...).limit(1)` ở `import` (line_id, effective_from) và `staff-registrations` (reg_kind...) không lọc org nhưng chỉ đọc `error`, không dùng dữ liệu. |
| A4 | Không đọc/xoá được lô/phát hiện/file của org khác | PASS | PATCH/DELETE theo `id` luôn kèm `.eq("organization_id")`; DELETE lô cần `scope.all` + gõ đúng tên lô, xoá 1 câu lệnh (FK CASCADE xác nhận trên live: `bhyt_review_findings_batch_id_fkey ... ON DELETE CASCADE`). `import` chỉ nhận `batch_id` thuộc org người gọi. Không có file/Storage nào do route BHYT quản lý. |
| A5 | Phạm vi theo khoa (người không có quyền toàn viện) | PASS | `applyFindingFilters` chỉ trả ca đã gửi về khoa của người dùng; lỗi xác định phạm vi → phạm vi hẹp nhất (không thấy ca nào). Thao tác `PATCH [id]` (manage) không lọc theo khoa — chấp nhận được vì `manage` là quyền phòng QLCL/BHYT (xem khuyến nghị R6). |
| A6 | Audit ghi cho thao tác ghi | PASS | Mọi handler ghi gọi `bhytAudit` (trừ `import` — dấu vết ở dòng lô/`created_by`, và `batches PATCH` chỉ cập nhật số dòng/báo cáo do máy chủ dựng). |
| B1 | RLS bật trên mọi bảng `bhyt_*` | PASS | 10/10 bảng `bhyt_*` có `relrowsecurity = true` (cũng `technique_source_records`, `technique_shared_codes`). |
| B2 | Policy cô lập theo org | PASS (có hạn chế R1) | Mỗi bảng đúng 1 policy `qlcl_authenticated_select` (SELECT, role `authenticated`) với `organization_id = (select organization_id from profiles where user_id = auth.uid())`. Không có policy INSERT/UPDATE/DELETE → ghi trực tiếp từ client bị từ chối; ghi chỉ qua service role (route). Không có policy cho `anon`. |
| B2b | Policy KHÔNG kiểm quyền `bhyt_review.view`/phạm vi khoa | FAIL (mức trung bình) | Bất kỳ người đăng nhập cùng org đều SELECT trực tiếp qua PostgREST (JWT + anon key) được toàn bộ `bhyt_review_findings` (gồm cột `patient_code`, số tiền) — vượt qua kiểm quyền `view` và phạm vi khoa của lớp API. Không lộ chéo org. Xem R1. |
| B2c | Đặc quyền bảng (GRANT) rộng hơn cần thiết | FAIL (mức thấp, phòng thủ chiều sâu) | `anon` có `SELECT`, `authenticated` có `INSERT/UPDATE/DELETE` trên các bảng `bhyt_*` ở tầng GRANT; hiện chỉ RLS chặn. Nếu ai đó thêm policy sai/tắt RLS sẽ lộ ngay. Xem R2. |
| B3 | RPC BHYT cô lập org | PASS | `qlcl_bhyt_review_summary_v1(p_organization_id)` và `qlcl_bhyt_review_by_staff_v1(p_organization_id, p_limit)` đều `SECURITY INVOKER`, `search_path=public`, lọc `organization_id = p_organization_id`; `EXECUTE` của `anon`/`authenticated` = false (chỉ service role gọi). Route BHYT hiện không gọi RPC nào. Các RPC `qlcl_technique_*` cũng nhận `p_organization_id` và lọc, không cấp EXECUTE cho client. |
| B4 | Storage bucket cho file BHYT | PASS (N/A) | Chỉ có bucket `qlcl-evidence` (private, giới hạn 50 MB) — không phải của BHYT. Không có bucket BHYT; không có policy nào trên `storage.objects` (client bị chặn hoàn toàn, chỉ service role). Route BHYT không dùng Storage; file nhập (xlsx/csv) được đọc trong bộ nhớ, không lưu. |
| B5 | Cô lập chéo org bằng dữ liệu thực | BLOCKED | Live hiện chỉ có 1 tổ chức (`count(organizations)=1`) nên không thể kiểm bằng dữ liệu hai org; kết luận dựa trên policy + mã. Đề xuất kiểm bằng project/branch thử nghiệm có 2 org. |
| B6 | Advisor bảo mật (live) | PASS cho BHYT / WARN chung | Không có cảnh báo nào về bảng/hàm BHYT. Cảnh báo chung: `qlcl_skip_leveled_parent_scope_v1` (SECURITY DEFINER, anon + authenticated gọi được), 4 hàm SECURITY DEFINER khác authenticated gọi được (`can_create_record_type`, `has_permission`, `mark_own_notifications_read`, `qlcl_is_kho_only` — có thể cố ý), `qlcl_probe_test_v1` search_path chưa cố định, 2 bảng RLS không policy (`indicator_auto_bindings`, `notification_deliveries` — deny-all, có chủ đích), bảo vệ mật khẩu bị lộ đang tắt. Không thuộc BHYT nhưng nên xử lý (R5). |
| C1 | Đồng bộ migration repo ↔ live | FAIL (lệch) | 3 migration BHYT mới chưa có trên live, 3 cái đã áp ngoài `schema_migrations`. Chi tiết mục 2. |

Sửa mã route: KHÔNG cần — không phát hiện lỗ hổng cô lập org ở lớp ứng dụng. Chỉ thêm test.

## 2. Ma trận tương thích migration (repo ↔ live)

Cột "Live (đối tượng)" là kết quả kiểm trực tiếp schema sống (cột/bảng/ràng buộc/thân hàm), không chỉ `schema_migrations`.
Ghi chú: tên phiên bản trong `schema_migrations` live dùng dấu thời gian lúc áp (vd `20261206044727`) nên khác số hiệu file trong repo; so khớp theo TÊN.

| Migration trong repo | Trong `schema_migrations` live | Live (đối tượng) | Kết luận | App khi thiếu |
|---|---|---|---|---|
| 20261206000018_bhyt_review_v1 | có (`bhyt_review_v1`) | bảng findings, RLS + policy, 2 RPC, 3 quyền | ĐÃ ÁP | — |
| 20261206000019 rules_by_name | có | `bhyt_review_rules` có | ĐÃ ÁP | — |
| 20261206000020 exclusions | có | `bhyt_review_exclusions` có | ĐÃ ÁP | — |
| 20261206000021 accountability | có | cột `ordering_staff_code`, `ordering_practitioner_id`, FK practitioner có | ĐÃ ÁP | — |
| 20261206000022 limits | có | `bhyt_review_limits` có | ĐÃ ÁP | — |
| 20261209000011 topics_library | có | `bhyt_review_topics` có | ĐÃ ÁP | — |
| 20261210000001 dispatch | có | `sent_at`, `due_date`, `sent_by` có | ĐÃ ÁP | — |
| 20261210000002 outcome_status | có | `outcome_status` + check có | ĐÃ ÁP | — |
| 20261210000003 source_file | có | `source_file` + check có | ĐÃ ÁP | — |
| 20261210000004 respond | có | `responded_at`, `responded_by`, quyền `bhyt_review.respond` có | ĐÃ ÁP | — |
| 20261210000005 import_batches | có | `bhyt_import_batches` + FK CASCADE có | ĐÃ ÁP | — |
| 20261210000006 department_codes | có | `bhyt_department_codes` có | ĐÃ ÁP | — |
| 20261210000007 department_codes_catalog | có | cột `kind`, `beds_*`, `exam_tables`, `facility_code`, `effective_from` có | ĐÃ ÁP | — |
| 20261211000001 reference_data | có | `bhyt_reference_items` có | ĐÃ ÁP | — |
| 20261211000002 reference_no_anesthesia | có | kind `NO_ANESTHESIA_PRICE` trong check | ĐÃ ÁP | — |
| 20261211000003 rule_settings | có | `bhyt_review_rule_settings` có | ĐÃ ÁP | — |
| 20261211000004 batch_kind_inspection | có | `INSPECTION` trong `kind_check` | ĐÃ ÁP | — |
| 20261211000005 reference_anesthesia_gt | có | kind `ANESTHESIA_GT_TWIN` | ĐÃ ÁP | — |
| 20261212000001 batch_kind_pre_notice | KHÔNG | `PRE_NOTICE` có trong `kind_check` | ĐÃ ÁP NGOÀI `schema_migrations` | — (cần ghi nhận để `migration list` đúng) |
| 20261212000002 summary_exclude_noncounting_batches | KHÔNG | thân `qlcl_bhyt_review_summary_v1` đã loại SELF_CHECK/PRE_NOTICE khỏi tiền (`counts_money`) | ĐÃ ÁP NGOÀI `schema_migrations` | — |
| 20261212000003 vtyt_tender_cost_type | có | `cost_type` + check có | ĐÃ ÁP | — |
| 20261212000004 vtyt_catalog | có | `bhyt_vtyt_catalog` đủ cột, RLS + policy có | ĐÃ ÁP | — |
| 20261213000001 equip_required_kind | có | kind `EQUIP_REQUIRED` trong check | ĐÃ ÁP | — |
| 20261213000003 findings_line_id | KHÔNG | cột `bhyt_review_findings.line_id` KHÔNG tồn tại | CHƯA ÁP | `import` có thăm dò `hasLineId` → vẫn chạy, nhưng không chống trùng theo dòng (hành vi suy giảm) |
| 20261213000004 kcb_staff_registrations | KHÔNG | bảng `bhyt_kcb_staff_registrations` KHÔNG tồn tại | CHƯA ÁP | `staff-registrations` GET/PUT lỗi; tính năng phạm vi hành nghề KCB không dùng được |
| 20261213000005 batch_run_report | KHÔNG | cột `bhyt_import_batches.run_report` KHÔNG tồn tại | CHƯA ÁP | `batches` GET có fallback (không chọn cột); PATCH lưu báo cáo trả `run_report_saved:false` — không lỗi nhưng mất báo cáo phạm vi kiểm tra |
| 20261213000006 staff_registration_kind | KHÔNG | (phụ thuộc bảng ở trên, không có) | CHƯA ÁP | như dòng 000004 |
| 20261213000007 replace_department_codes_rpc | KHÔNG | không có hàm `replace_department_codes*` | CHƯA ÁP | Route `department-codes` PUT không gọi RPC (xoá + chèn có sao lưu và khôi phục thủ công, không nguyên tử tuyệt đối) |

Bản live có thêm migration không thuộc nhóm BHYT-file (vd `technique_scope_gt_possible_v1`, `technique_*`) — nằm ngoài phạm vi.
Thứ tự áp đề xuất khi áp (sau khi được duyệt): 000003 → 000004 → 000006 → 000005 → 000007 (000006 cần 000004). Mỗi file phải đọc lại trước khi áp; riêng 000004 cần kèm RLS cùng mẫu `qlcl_authenticated_select`.

## 3. Sao lưu / khôi phục / rollback trên gói MIỄN PHÍ Supabase (không dùng tính năng trả phí)

Gói Free KHÔNG có sao lưu tự động hằng ngày có thể tải về qua bảng điều khiển, KHÔNG có PITR (Point-in-Time Recovery), KHÔNG có database branching (đều là tính năng trả phí/Pro trở lên). Dự án free không gia hạn hoạt động có thể bị tạm dừng sau thời gian không dùng. Do đó phải tự sao lưu ngoài.

Trước khi áp bất kỳ migration nào (thực hiện thủ công, ngoài phiên này):

1. Sao lưu logic bằng `pg_dump` qua chuỗi kết nối Postgres (Dashboard → Project Settings → Database → Connection string; dùng kết nối Session pooler nếu máy không có IPv6):
   - `pg_dump "<connection-string>" --schema=public --no-owner --no-privileges -Fc -f qarica_public_YYYYMMDD.dump` (toàn bộ schema `public`: bảng, hàm, policy, dữ liệu).
   - Hoặc Supabase CLI: `supabase db dump --db-url "<connection-string>" -f schema.sql` và `... --data-only -f data.sql` (thêm `--use-copy` nếu cần).
   - Lưu bản sao ở nơi tách biệt (đĩa mã hoá/kho nội bộ). Các bảng BHYT chứa mã người bệnh → xử lý như dữ liệu nhạy cảm, mã hoá khi lưu.
2. Sao lưu riêng tập `bhyt_*` nếu muốn nhỏ gọn: `pg_dump ... -t 'public.bhyt_*' -Fc -f bhyt_YYYYMMDD.dump`.
3. Xuất ảnh chụp schema trước/sau: truy vấn `information_schema.columns`, `pg_policies`, `pg_proc.prosrc` của đối tượng sẽ thay đổi, lưu vào repo/nơi an toàn để so sánh.
4. Storage: bucket `qlcl-evidence` không thuộc BHYT; nếu cần, tải thủ công qua API/CLI (`supabase storage cp`), vì không có sao lưu tự động.

Rollback cho từng migration (viết SQL ngược trước khi áp, chạy trong một giao dịch, thử trên project Free thứ hai/máy cục bộ khôi phục từ dump):
- Chỉ-thêm (cột/bảng/hàm mới như 000003/000005): rollback = `ALTER TABLE ... DROP COLUMN` / `DROP TABLE` / `DROP FUNCTION`; code hiện đã có fallback khi thiếu, nên rollback an toàn cho app.
- 000004/000006 (bảng mới): `DROP TABLE public.bhyt_kcb_staff_registrations` (bảng mới nên không mất dữ liệu cũ).
- Thay đổi ràng buộc/hàm hiện có: ghi lại `pg_get_constraintdef`/`pg_get_functiondef` hiện tại trước khi đổi để tạo lại.
- Nếu hỏng nặng: tạo project Free mới, `pg_restore` từ dump, kiểm tra, rồi đổi biến môi trường (URL/khoá) trên Vercel. Lưu ý free tier giới hạn 2 project hoạt động.
- Mọi thay đổi áp ngoài `supabase/migrations/` (như PRE_NOTICE, summary RPC) phải được ghi lại bằng file migration "đã áp" để repo phản ánh live (CLAUDE.md số 6) — chỉ thêm bản ghi, không áp lại.
Sau áp: xác minh lại bằng truy vấn đối tượng (cột/bảng/hàm tồn tại, RLS bật, advisors) và chạy lại `npx vitest run src/lib/bhyt-security-routes.test.ts`.

## 4. Khuyến nghị sửa (theo mức ưu tiên)

- R1 (Trung bình, B2b): thay policy `qlcl_authenticated_select` của các bảng chứa dữ liệu ca (`bhyt_review_findings`, `bhyt_import_batches`, ...) bằng điều kiện có kiểm quyền (vd `organization_id = ... AND public.has_permission('bhyt_review.view')`, và với findings thêm phạm vi khoa/`sent_at`), hoặc đơn giản hơn: vì app chỉ đọc qua service role, thu hồi SELECT của `authenticated` trên các bảng BHYT (xem R2). Cần kiểm không client nào đọc trực tiếp bằng JWT trước khi thu hồi.
- R2 (Thấp–Trung bình, B2c): `REVOKE ALL ON public.bhyt_* FROM anon;` và `REVOKE INSERT, UPDATE, DELETE ON public.bhyt_* FROM authenticated;` (giữ nguyên RLS). Viết thành migration mới; không sửa migration cũ.
- R3 (Vận hành, C1): áp có kiểm soát 000003/000004/000006/000005 (và 000007 nếu muốn đổi sang RPC nguyên tử) sau khi sao lưu theo mục 3; ghi nhận 000001/000002 (ngày 12/12) vào lịch sử migration mà không áp lại. Sau khi áp 000004 phải có RLS + policy theo mẫu trên, rồi cập nhật test nếu thêm route.
- R4 (Kiểm thử): thêm môi trường có 2 tổ chức (project Free thứ hai hoặc local) để kiểm cô lập bằng dữ liệu thật (B5) — chỉ dữ liệu giả.
- R5 (Chung, ngoài BHYT): thu hồi EXECUTE của `anon` trên `qlcl_skip_leveled_parent_scope_v1`; cân nhắc thu hồi cho `authenticated` nếu không cần; cố định `search_path` cho `qlcl_probe_test_v1` (hoặc xoá nếu là hàm thử); bật Leaked Password Protection (Auth → Providers → Email/Password) — lưu ý tính năng này có thể chỉ có ở gói trả phí.
- R6 (Thông tin): cân nhắc `PATCH /api/bhyt-review/[id]` (manage) kiểm thêm `ctx.scope.all` hoặc lọc khoa nếu sau này cấp `manage` theo khoa; hiện `bulk` đã áp phạm vi, riêng `[id]` thì chưa.

## 5. Bằng chứng (truy vấn chỉ đọc, không dữ liệu cá nhân)

- RLS/GRANT: `select relname, relrowsecurity, relforcerowsecurity, (count pg_policies), exists organization_id, has_table_privilege(anon/authenticated,...) from pg_class ... where relname like 'bhyt%'` → 10 bảng RLS bật, mỗi bảng 1 policy, `has_org=true`; `anon_sel=true`, `auth_w=true` (cơ sở của B2c).
- Policy: `select ... from pg_policies where tablename like 'bhyt%'` → tất cả `qlcl_authenticated_select`, `cmd=SELECT`, `roles={authenticated}`, điều kiện theo `profiles.organization_id` (cơ sở của B2/B2b).
- RPC: `select proname, prosecdef, proconfig, has_function_privilege(...), prosrc from pg_proc ... prosrc ilike '%bhyt_%'` → `prosecdef=false`, `anon_x=false`, `auth_x=false`, lọc `p_organization_id`.
- Storage: `select ... from storage.buckets` → 1 bucket `qlcl-evidence` (private); `select ... from pg_policies where schemaname='storage'` → 0 dòng.
- Đối tượng migration: truy vấn `information_schema.columns/tables` + `pg_constraint` → thiếu `line_id`, `run_report`, bảng `bhyt_kcb_staff_registrations`, hàm replace_department_codes; có `PRE_NOTICE`, `EQUIP_REQUIRED`, FK CASCADE.
- Số đếm (không đọc nội dung): organizations = 1; bhyt_review_findings = 83 dòng; bhyt_import_batches = 1 dòng.
- `list_migrations` (so sánh theo tên) và `get_advisors security` như mục 1 (B6, C1).

## R. Khắc phục B2b/B2c (14/12/2026) — migration `20261214000001_bhyt_rls_view_permission_v1.sql` (CHƯA áp production)

- Policy SELECT mọi bảng `bhyt_*` (11 bảng, gồm `bhyt_kcb_staff_registrations`): `organization_id = private.current_organization_id() AND has_permission('bhyt_review.view')`.
- GRANT: `anon` bị thu hồi toàn bộ; `authenticated` chỉ còn SELECT (INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER bị thu hồi). Mọi route dùng service role nên không có luồng hợp lệ nào mất quyền.
- Kiểm thử cục bộ trên Postgres 16 tạm với 2 tổ chức giả lập (`scripts/bhyt-rls-local-test.sh`, `supabase/tests/bhyt_rls_two_org_scratch_test.sql`, fixture `supabase/tests/fixtures/bhyt_rls_scratch_setup.sql`): 60 kiểm chứng PASS — người xem tổ chức A chỉ thấy A, tổ chức B chỉ thấy B, cùng tổ chức không có `view` thấy 0, override từ chối = 0, override cho phép = thấy, anon bị DENIED (select/insert), authenticated không INSERT/UPDATE/DELETE, service role thấy cả hai, người không có profile thấy 0. Đối chứng âm: chạy cùng test với policy cũ → FAIL ("cùng tổ chức không có view thấy 1").
- Test tĩnh: `src/lib/bhyt-rls-migration.test.ts` (migration phủ mọi bảng `bhyt_*` trong repo).
- Chưa áp production; áp theo DEPLOY-ROLLBACK (backup `supabase db dump` trước, xác nhận lại bằng đọc `pg_policies`/`information_schema.role_table_grants` sau khi áp). Hạn chế: fixture là mô phỏng `auth.uid()`/`has_permission`, không thay thế kiểm tra trên project Supabase thử nghiệm thật.
- B5 (hai tổ chức): nay có bằng chứng cô lập trên môi trường giả lập; vẫn chưa có kiểm trên project Supabase thật có 2 tổ chức → ghi nhận "PASS trên môi trường mô phỏng".
