import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { ruleAssurance } from "./bhyt-rule-assurance";
import { RULE_LEGAL } from "./bhyt-rule-legal";
import { CROSS_PATIENT_RULES, RESULT_STATUSES, type ResultStatus } from "./bhyt-coverage";

/** Báo cáo phạm vi kiểm tra của MỘT lô: mỗi quy tắc ở đúng một trong sáu trạng thái (mức quy tắc), kèm lý do. Lưu cùng lô để xem lại, không tính lại từ danh mục hiện hành. */
export type RuleRun = { code: string; status: ResultStatus; findings: number; reason?: string; legal: "VERIFIED" | "PARTIAL" | "UNVERIFIED" };
export type RunReport = {
  version: 1; generated_at: string; rules_total: number;
  statuses: Record<ResultStatus, number>;
  legal: { verified: number; partial: number; unverified: number };
  rules: RuleRun[];
  insufficient_data: { key: string; count: number; reason: string }[];
  reference_missing: { rule_codes: string[]; reason: string }[];
  disabled: string[];
  /** Đối soát các phần của lần nhập; complete=false → mọi quy tắc không có phát hiện hiển thị INSUFFICIENT_DATA, không PASS. */
  integrity?: { complete: boolean; reason?: string };
};

/** Khóa thiếu dữ liệu → mã quy tắc bị ảnh hưởng (chỉ những ánh xạ đã biết chắc; khóa khác chỉ hiển thị ở mức lô). */
const KEY_RULES = (key: string): string[] => {
  if (key === "staff_same_time") return ["ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"];
  if (key.startsWith("staff_reg_")) return key === "staff_reg_no_data" ? [] : ["REF_STAFF_NOT_BHYT_REGISTERED", "REF_STAFF_REG_DEPT_MISMATCH", "REF_STAFF_REG_TIME_OUTSIDE"];
  if (key === "cross_family_skipped") return [...CROSS_PATIENT_RULES];
  if (key.startsWith("bed:")) return ["BED_SHARED_UNDERPAID_RATIO", "BED_DAILY_TURNOVER_OVER_6"];
  if (key.startsWith("staff_scope:")) return ["REF_STAFF_OUT_OF_SCOPE"];
  return [];
};

export function buildRunReport(i: {
  byRule: Record<string, number>;
  coverage: { reference_missing: { rule_codes: string[]; reason: string }[]; insufficient_data: { key: string; count: number; reason: string }[] } | null | undefined;
  disabledRules?: string[];
  integrity?: { complete: boolean; reason?: string };
  now?: Date;
}): RunReport {
  const cat = buildRuleCatalog();
  const disabled = new Set(i.disabledRules ?? []);
  const missing = new Map<string, string>();
  for (const g of i.coverage?.reference_missing ?? []) for (const c of g.rule_codes) if (!missing.has(c)) missing.set(c, g.reason);
  const insuff = new Map<string, string>();
  for (const d of i.coverage?.insufficient_data ?? []) for (const c of KEY_RULES(d.key)) if (!insuff.has(c)) insuff.set(c, `${d.reason} (${d.count} dòng/mục)`);
  const statuses = Object.fromEntries(RESULT_STATUSES.map((s) => [s, 0])) as Record<ResultStatus, number>;
  const legal = { verified: 0, partial: 0, unverified: 0 };
  const rules: RuleRun[] = cat.map((r) => {
    const n = i.byRule[r.code] ?? 0;
    const lb = RULE_LEGAL[r.code] ?? [];
    const lg: RuleRun["legal"] = lb.some((x) => x.verification === "ORIGINAL_READ") ? "VERIFIED" : lb.length ? "PARTIAL" : "UNVERIFIED";
    let status: ResultStatus; let reason: string | undefined;
    if (disabled.has(r.code)) { status = "NOT_APPLICABLE"; reason = "Quy tắc đã tắt trong cấu hình của tổ chức."; }
    else if (n > 0) { status = ruleAssurance(r.code).outcome; reason = insuff.get(r.code) ? `Có phát hiện; một phần dòng không đánh giá được: ${insuff.get(r.code)}` : undefined; }
    else if (missing.has(r.code)) { status = "REFERENCE_MISSING"; reason = missing.get(r.code); }
    else if (insuff.has(r.code)) { status = "INSUFFICIENT_DATA"; reason = insuff.get(r.code); }
    else if (i.integrity && !i.integrity.complete) { status = "INSUFFICIENT_DATA"; reason = i.integrity.reason ?? "Lần nhập chưa xử lý đủ dữ liệu."; }
    else { status = "PASS"; }
    statuses[status]++; legal[lg === "VERIFIED" ? "verified" : lg === "PARTIAL" ? "partial" : "unverified"]++;
    return { code: r.code, status, findings: n, ...(reason ? { reason } : {}), legal: lg };
  });
  return { version: 1, generated_at: (i.now ?? new Date()).toISOString(), rules_total: cat.length, statuses, legal, rules, insufficient_data: i.coverage?.insufficient_data ?? [], reference_missing: i.coverage?.reference_missing ?? [], disabled: [...disabled], ...(i.integrity ? { integrity: i.integrity } : {}) };
}
