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
