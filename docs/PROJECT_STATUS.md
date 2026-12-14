# PROJECT STATUS — QARICA (kiểm toán ngày 14/12/2026, số liệu đã kiểm chứng bằng công cụ)

## Mốc đã kiểm tra lại (không dùng số cũ)
| Hạng mục | Giá trị thực tế | Cách kiểm |
|---|---|---|
| `main` / Production | `ed80d8c2` (PR #838), deployment READY, target production (Vercel `dpl_BZ6Mj6uAUvhvsgM6FpVCyL6Q5ASL`) | `git fetch`, Vercel `list_deployments` target=production |
| PR #839 | OPEN, **DRAFT**, mergeable_state=unstable, head `a6342ba1` (nhánh `chatgpt/bhyt-v2-core-fixes`) | GitHub REST |
| Nhánh so với main | 111 commit ahead, 0 behind | `git rev-list --left-right --count` |
| CI tại `a6342ba1` | Vercel Preview Comments = success; `validate` = in_progress tại thời điểm kiểm (chưa có kết luận) | check-runs |
| Test cục bộ (working dir) sau merge | tsc sạch; Vitest 481 file / 3400 test pass (14/12, sau test hiệu năng + RPC); lint 0 error / 16 warning | chạy lệnh |
| Clean clone độc lập | gần nhất SHA `57281af2` PASS (ci/tsc/lint/vitest/build); `a6342ba1` CHƯA | vclone102 |
| Quy tắc BHYT trong catalog | 305 | `bhyt-v2-regression.test.ts` |
| PR mở khác | #465–#498 (các tính năng ngoài BHYT, không thuộc phiên này) | GitHub REST |
| Tài liệu bàn giao có sẵn | CLAUDE.md, README.md, docs/bhyt/* (FINAL-HANDOVER, topic-semantic-matrix, rule-audit-238, security-migration-audit…). KHÔNG tồn tại: AGENTS.md, QARICA_CLAUDE_HANDOVER.md, BHYT_238_rules_audit.md (tên tương ứng: `docs/bhyt/rule-audit-238.md`) | `ls` |

## Trạng thái theo chuỗi CODED→…→PRODUCTION VERIFIED (cho công việc BHYT V2 trên PR #839)
CODED ✔ → TESTED ✔ (cục bộ) → PUSHED ✔ → CI PASSED ◐ (`validate` đang chạy ở a6342ba1) → MERGED ✘ → DEPLOYED ✘ (chỉ Preview) → PRODUCTION VERIFIED ✘.

## Rào cản merge (thực tế)
1. Migration chưa áp production: 20261213000003–000007, 20261214000001 (bảo mật), 20261214000002–000005 (từ commit remote; đã đọc: 000002 `bhyt_api_only` thu hồi MỌI quyền anon/authenticated + policy RESTRICTIVE deny → nghiêm hơn và chạy SAU 000001, nên đọc trực tiếp PostgREST bị chặn hoàn toàn, 000001 trở thành lớp dự phòng; 000003–000005 là RPC `bhyt_replace_limits/rules/bulk_apply` SECURITY INVOKER chỉ cấp EXECUTE cho service_role, có advisory lock/giới hạn kích thước. Chưa chạy thử các RPC này trên DB cục bộ). Chỉ được áp sau khi người quản trị duyệt; theo CLAUDE.md phải xác nhận lại bằng đọc schema sống.
2. Merge vào `main` kích hoạt Vercel Production tự động → cần xác nhận rõ ràng của người dùng (chưa có trong phiên này).
3. Cần clean clone + CI xanh trên SHA cuối.
