import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { ruleAssurance } from "./bhyt-rule-assurance";
import { RULE_LEGAL, legalStatusOfBases } from "./bhyt-rule-legal";
import { hash32, logicHash, ruleMasterVersion as computeRuleMasterVersion } from "./bhyt-rule-version";
import type { RuleEvidence } from "./bhyt-rule-evidence";
import type { XmlFieldSummary } from "./bhyt-xml-field-summary";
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
  /** Phiên bản bộ quy tắc đã chạy (băm danh sách mã) — để đối chiếu báo cáo cũ với Rule Master hiện hành. */
  rule_master: { version: string; rules_total: number; rules_with_evaluation: number; commit: string; config_version: string; logic_hash: string; /** ảnh chụp cấu hình đã dùng (băm nội dung + dấu vết danh mục) để truy vết */ config_snapshot: { hashes: string[]; catalog: Record<string, string | number>; disabled_rules: number; reference_missing_rules: number } };
  /** Đối soát các phần của lần nhập; complete=false → mọi quy tắc không có phát hiện hiển thị INSUFFICIENT_DATA, không PASS. */
  integrity?: { complete: boolean; reason?: string };
  /** Kết quả kiểm tra 128 trường XML của lô (chỉ số đếm theo bảng/trường; kiểm tra chạy ở trình duyệt). Không có = lô không kèm bảng XML. */
  xml_fields?: XmlFieldSummary;
  /** Tên các sheet có dữ liệu của file đã nạp, theo đúng thứ tự dùng trong line_id (`R<sheet>.<dòng>`) — để sổ ghi "tên sheet – dòng". */
  sheets?: string[];
};

/** Khóa thiếu dữ liệu → mã quy tắc bị ảnh hưởng (chỉ những ánh xạ đã biết chắc; khóa khác chỉ hiển thị ở mức lô). */
const KEY_RULES = (key: string): string[] => {
  if (key === "drug_route_unknown") return ["DRUG_INDIC_GALANTAMINE_INJ_OUT_OF_SCOPE", "DRUG_INDIC_GALANTAMINE_ORAL_NOT_ALZHEIMER"];
  if (key === "age") return ["DRUG_SAFETY_AGE", "DRUG_AGE_MAX_DIACEREIN", "DRUG_AGE_MAX_METHYLPHENIDATE", "DRUG_AGE_COLISTIN_UNDER_2_MONTHS"];
  if (key === "death") return ["DQ_EXAM_AFTER_DEATH"];
  if (key === "interval") return buildRuleCatalog().map((r) => r.code).filter((c) => c.startsWith("LAB_INTERVAL_") || c.startsWith("CDHA_INTERVAL_"));
  if (key.startsWith("tech_")) return ["TECHNIQUE_NOT_APPROVED_FOR_DEPT"];
  if (key.startsWith("price_")) return ["PRICE_ABOVE_NQ"];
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
  xmlFields?: XmlFieldSummary | null;
  /** Bằng chứng thực thi ghi tại nơi quy tắc chạy (applicable/evaluated/passed/failed/insufficient/reference_missing/skipped). Thiếu khóa = chưa có bằng chứng → không PASS. */
  evaluated?: Record<string, RuleEvidence>;
  /** Quy tắc có bộ đếm bằng chứng mâu thuẫn (lỗi phần mềm) — không hiển thị "Đạt". */
  inconsistentRules?: string[];
  /** SHA commit của mã đã chạy (do máy chủ truyền vào; không có → "unknown"). */
  commit?: string;
  /** Cấu hình thực tế đã áp dụng: băm nội dung cấu hình (từ các phần đã ký) + dấu vết danh mục giá/kỹ thuật/thầu tại thời điểm lưu. */
  config?: { hashes: string[]; catalog: Record<string, string | number> };
  now?: Date;
}): RunReport {
  const cat = buildRuleCatalog();
  const disabled = new Set(i.disabledRules ?? []);
  const missing = new Map<string, string>();
  for (const g of i.coverage?.reference_missing ?? []) for (const c of g.rule_codes) if (!missing.has(c)) missing.set(c, g.reason);
  const inconsistent = new Set(i.inconsistentRules ?? []);
  const insuff = new Map<string, string>();
  for (const d of i.coverage?.insufficient_data ?? []) for (const c of KEY_RULES(d.key)) if (!insuff.has(c)) insuff.set(c, `${d.reason} (${d.count} dòng/mục)`);
  const statuses = Object.fromEntries(RESULT_STATUSES.map((s) => [s, 0])) as Record<ResultStatus, number>;
  const legal = { verified: 0, partial: 0, unverified: 0 };
  const rules: RuleRun[] = cat.map((r) => {
    const n = i.byRule[r.code] ?? 0;
    const ev = i.evaluated?.[r.code];
    const lb = RULE_LEGAL[r.code] ?? [];
    const lg: RuleRun["legal"] = legalStatusOfBases(lb);
    let status: ResultStatus; let reason: string | undefined;
    if (disabled.has(r.code)) { status = "NOT_APPLICABLE"; reason = "Quy tắc đã tắt trong cấu hình của tổ chức."; }
    else if (n > 0) { status = ruleAssurance(r.code).outcome; reason = ev && ev.insufficient > 0 ? `Có phát hiện; ${ev.insufficient}/${ev.applicable} đối tượng không đánh giá được: ${ev.reasons.join("; ")}` : insuff.get(r.code) ? `Có phát hiện; một phần dòng không đánh giá được: ${insuff.get(r.code)}` : undefined; }
    else if (missing.has(r.code) || (ev && ev.reference_missing > 0)) { status = "REFERENCE_MISSING"; reason = missing.get(r.code) ?? ev!.reasons.join("; "); }
    else if (ev && (ev.skipped > 0 || ev.insufficient > 0)) { status = "INSUFFICIENT_DATA"; reason = `Đã đánh giá ${ev.evaluated}/${ev.applicable} đối tượng thuộc phạm vi; ${ev.insufficient} thiếu dữ liệu, ${ev.skipped} bị bỏ qua${ev.reasons.length ? ` — ${ev.reasons.join("; ")}` : ""}. Không hiển thị PASS.`; }
    else if (insuff.has(r.code)) { status = "INSUFFICIENT_DATA"; reason = `${insuff.get(r.code)}${ev ? ` — đã đánh giá ${ev.evaluated}/${ev.applicable}, phần còn lại chưa đánh giá được nên không hiển thị PASS` : ""}`; }
    else if (inconsistent.has(r.code)) { status = "INSUFFICIENT_DATA"; reason = "Bộ đếm bằng chứng của quy tắc này mâu thuẫn (lỗi ghi bằng chứng của phần mềm, không phải do dữ liệu); không hiển thị Đạt. Các quy tắc khác không bị ảnh hưởng."; }
    else if (i.integrity && !i.integrity.complete) { status = "INSUFFICIENT_DATA"; reason = i.integrity.reason ?? "Lần nhập chưa xử lý đủ dữ liệu."; }
    else if (!ev || !ev.ran) { status = "INSUFFICIENT_DATA"; reason = "Chưa có bằng chứng thực thi tại điểm chạy của quy tắc; không có phát hiện KHÔNG được hiểu là đạt."; }
    else if (ev.applicable <= 0) { status = "NOT_APPLICABLE"; reason = "Quy tắc đã chạy nhưng không có đối tượng nào thuộc phạm vi trong dữ liệu đã nhập."; }
    else if (ev.evaluated < ev.applicable) { status = "INSUFFICIENT_DATA"; reason = `Mới đánh giá ${ev.evaluated}/${ev.applicable} đối tượng thuộc phạm vi.`; }
    else { status = "PASS"; reason = `Đã đánh giá đủ ${ev.evaluated}/${ev.applicable} đối tượng thuộc phạm vi, không có phát hiện.`; }
    statuses[status]++; legal[lg === "VERIFIED" ? "verified" : lg === "PARTIAL" ? "partial" : "unverified"]++;
    return { code: r.code, status, findings: n, ...(reason ? { reason } : {}), legal: lg };
  });
  const withEval = i.evaluated ? cat.filter((c) => i.evaluated![c.code]?.ran).length : 0;
  const refMissingCodes = [...new Set((i.coverage?.reference_missing ?? []).flatMap((g) => g.rule_codes))].sort();
  const cfg = { hashes: [...(i.config?.hashes ?? [])].sort(), catalog: i.config?.catalog ?? {} };
  const configVersion = hash32(JSON.stringify([[...disabled].sort(), refMissingCodes, cfg.hashes, Object.entries(cfg.catalog).sort()]));
  return { version: 1, rule_master: { version: computeRuleMasterVersion(cat), rules_total: cat.length, rules_with_evaluation: withEval, commit: i.commit || "unknown", config_version: configVersion, logic_hash: logicHash(), config_snapshot: { hashes: cfg.hashes, catalog: cfg.catalog, disabled_rules: disabled.size, reference_missing_rules: refMissingCodes.length } }, generated_at: (i.now ?? new Date()).toISOString(), rules_total: cat.length, statuses, legal, rules, insufficient_data: i.coverage?.insufficient_data ?? [], reference_missing: i.coverage?.reference_missing ?? [], disabled: [...disabled], ...(i.integrity ? { integrity: i.integrity } : {}), ...(i.xmlFields ? { xml_fields: i.xmlFields } : {}) };
}
