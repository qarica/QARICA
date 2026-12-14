import type { RuleEvidence } from "./bhyt-rule-evidence";
/** Chỉ dùng trong test: dựng một bản ghi bằng chứng (mặc định đã chạy, 0 đối tượng). */
export const E = (o: Partial<RuleEvidence>): RuleEvidence => ({ ran: true, applicable: 0, evaluated: 0, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 0, reasons: [], ...o });
