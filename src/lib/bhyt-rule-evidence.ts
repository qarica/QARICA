/**
 * Bằng chứng THỰC THI quy tắc, ghi ngay tại nơi quy tắc chạy (không đếm dòng theo tiền tố mã).
 *  - applicable        : số đối tượng (dòng/ca/ngày…) thuộc phạm vi quy tắc.
 *  - evaluated         : số đối tượng quy tắc đã ra KẾT LUẬN (đạt hoặc không đạt).
 *  - insufficient      : đối tượng thuộc phạm vi nhưng thiếu dữ liệu đầu vào nên KHÔNG kết luận.
 *  - reference_missing : đối tượng thuộc phạm vi nhưng thiếu danh mục/cấu hình tham chiếu.
 *  - skipped           : đối tượng/nhóm bị bỏ qua (quá giới hạn, phạm vi lượt không chạy…).
 *  - ran               : quy tắc đã thực sự được gọi trong lần chạy (kể cả khi 0 đối tượng).
 *  - failed / passed   : tính khi tổng hợp với số phát hiện (passed = evaluated − failed).
 * Bất biến: applicable = evaluated + insufficient + reference_missing (+ skipped nếu đối tượng bị bỏ qua có đếm).
 */
export type RuleEvidence = { ran: boolean; applicable: number; evaluated: number; insufficient: number; reference_missing: number; skipped: number; failed: number; passed: number; reasons: string[] };
export const emptyEvidence = (): RuleEvidence => ({ ran: false, applicable: 0, evaluated: 0, insufficient: 0, reference_missing: 0, skipped: 0, failed: 0, passed: 0, reasons: [] });

export class EvidenceRecorder {
  private m = new Map<string, RuleEvidence>();
  private get(code: string) { let e = this.m.get(code); if (!e) { e = emptyEvidence(); this.m.set(code, e); } return e; }
  private reason(e: RuleEvidence, r?: string) { if (r && !e.reasons.includes(r) && e.reasons.length < 3) e.reasons.push(r); }
  /** Quy tắc được gọi trong lần chạy này (có thể không có đối tượng nào). */
  ran(...codes: string[]) { for (const c of codes) this.get(c).ran = true; }
  /** Một đối tượng thuộc phạm vi và quy tắc đã kết luận được. */
  ok(code: string, n = 1) { const e = this.get(code); e.ran = true; e.applicable += n; e.evaluated += n; }
  /** Thuộc phạm vi nhưng thiếu dữ liệu đầu vào → không kết luận. */
  noData(code: string, reason: string, n = 1) { const e = this.get(code); e.ran = true; e.applicable += n; e.insufficient += n; this.reason(e, reason); }
  /** Thuộc phạm vi nhưng thiếu danh mục/cấu hình tham chiếu → không kết luận. */
  noRef(code: string, reason: string, n = 1) { const e = this.get(code); e.ran = true; e.applicable += n; e.reference_missing += n; this.reason(e, reason); }
  /** Quy tắc/nhóm bị bỏ qua (không chạy hoặc vượt giới hạn). */
  skip(code: string, reason: string, n = 1) { const e = this.get(code); e.skipped += n; this.reason(e, reason); }
  codes() { return [...this.m.keys()]; }
  /** Gộp với số phát hiện: failed = số phát hiện của quy tắc (tối đa = evaluated), passed = evaluated − failed. */
  finalize(findings: { rule_code: string }[]): Record<string, RuleEvidence> {
    const byRule = new Map<string, number>(); for (const f of findings) byRule.set(f.rule_code, (byRule.get(f.rule_code) ?? 0) + 1);
    const out: Record<string, RuleEvidence> = {};
    for (const [code, e] of this.m) { const failed = Math.min(byRule.get(code) ?? 0, e.evaluated); out[code] = { ...e, failed, passed: e.evaluated - failed, reasons: [...e.reasons] }; }
    return out;
  }
}

/** Gộp bằng chứng của nhiều phần (lô) — cộng từng trường; `ran` là OR. */
export function mergeEvidence(into: Record<string, RuleEvidence>, add: Record<string, RuleEvidence> | undefined): Record<string, RuleEvidence> {
  for (const [code, e] of Object.entries(add ?? {})) {
    const c = into[code] ?? emptyEvidence();
    into[code] = { ran: c.ran || e.ran, applicable: c.applicable + e.applicable, evaluated: c.evaluated + e.evaluated, insufficient: c.insufficient + e.insufficient, reference_missing: c.reference_missing + e.reference_missing, skipped: c.skipped + e.skipped, failed: c.failed + e.failed, passed: c.passed + e.passed, reasons: [...new Set([...c.reasons, ...e.reasons])].slice(0, 3) };
  }
  return into;
}

/** Làm sạch dữ liệu bằng chứng nhận từ trình duyệt (số hữu hạn, không âm, tối đa 600 quy tắc). */
export function sanitizeEvidence(raw: unknown): Record<string, RuleEvidence> {
  const out: Record<string, RuleEvidence> = {};
  if (!raw || typeof raw !== "object") return out;
  const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), 1e9) : 0; };
  for (const [code, v] of Object.entries(raw as Record<string, unknown>).slice(0, 600)) {
    if (!/^[A-Z0-9_]{3,80}$/.test(code) || !v || typeof v !== "object") continue;
    const o = v as Record<string, unknown>;
    out[code] = { ran: o.ran === true, applicable: num(o.applicable), evaluated: num(o.evaluated), insufficient: num(o.insufficient), reference_missing: num(o.reference_missing), skipped: num(o.skipped), failed: num(o.failed), passed: num(o.passed), reasons: Array.isArray(o.reasons) ? o.reasons.filter((x): x is string => typeof x === "string").slice(0, 3).map((x) => x.slice(0, 200)) : [] };
  }
  return out;
}
