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
  /**
   * Gộp với phát hiện: failed = số ĐỐI TƯỢNG duy nhất bị phát hiện (dòng theo line_id, hoặc ca|mã mục|ngày) — KHÔNG phải số bản ghi phát hiện;
   * KHÔNG bị cắt (vượt evaluated = bằng chứng mâu thuẫn, bị validateEvidence từ chối). passed = evaluated − failed.
   */
  finalize(findings: FindingKey[]): Record<string, RuleEvidence> {
    const objs = new Map<string, Set<string>>();
    for (const f of findings) { const set = objs.get(f.rule_code) ?? new Set<string>(); set.add(objectKey(f)); objs.set(f.rule_code, set); }
    const out: Record<string, RuleEvidence> = {};
    for (const [code, e] of this.m) { const failed = objs.get(code)?.size ?? 0;
      // KHÔNG cắt failed xuống evaluated: nếu số đối tượng vi phạm vượt số đối tượng đã đánh giá thì bằng chứng MÂU THUẪN (lỗi ghi bằng chứng ở engine).
      // Giữ nguyên số liệu mâu thuẫn + lý do rõ ràng để validateEvidence/máy chủ từ chối (không thể báo PASS) thay vì che bằng min().
      const bad = failed > e.evaluated;
      const reasons = [...e.reasons]; if (bad && reasons.length < 4) reasons.push(`MÂU THUẪN BẰNG CHỨNG: ${failed} đối tượng vi phạm > ${e.evaluated} đối tượng đã đánh giá`);
      out[code] = { ...e, failed, passed: e.evaluated - failed, reasons }; }
    return out;
  }
}

export type FindingKey = { review_day?: string; rule_code: string; line_id?: string | null; case_ref?: string; item_code?: string; order_date?: string | null };
export const objectKey = (f: FindingKey) => f.review_day
  ? `D:${(f.case_ref ?? "").toLowerCase()}|${f.review_day}`
  : (f.line_id ? `L:${f.line_id}` : `C:${(f.case_ref ?? "").toLowerCase()}|${(f.item_code ?? "").toLowerCase()}|${f.order_date ?? ""}`);

/**
 * Bất biến của một bản ghi bằng chứng; trả về mô tả lỗi hoặc null nếu hợp lệ. Bộ đếm mâu thuẫn bị TỪ CHỐI (không được dùng để kết luận PASS):
 *  applicable = evaluated + insufficient + reference_missing; failed + passed = evaluated; có đối tượng/phát hiện thì quy tắc phải đã chạy.
 */
export function validateEvidence(e: RuleEvidence): string | null {
  const nums = [e.applicable, e.evaluated, e.insufficient, e.reference_missing, e.skipped, e.failed, e.passed];
  if (nums.some((n) => !Number.isInteger(n) || n < 0)) return "bộ đếm không phải số nguyên không âm";
  if (e.applicable !== e.evaluated + e.insufficient + e.reference_missing) return "applicable ≠ evaluated + insufficient + reference_missing";
  if (e.failed + e.passed !== e.evaluated) return "failed + passed ≠ evaluated";
  if (!e.ran && (e.applicable > 0 || e.evaluated > 0)) return "có đối tượng nhưng ran=false";
  return null;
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
  // Kiểm tra NGHIÊM NGẶT trên dữ liệu gốc: số âm, NaN, Infinity, số thập phân, kiểu sai, thiếu trường, quá lớn → bản ghi bị LOẠI (không đổi thành 0,
  // không làm tròn/giới hạn để biến bằng chứng sai thành hợp lệ). Bản ghi bị loại được coi là CHƯA có bằng chứng; nơi gọi phải so số lượng để phát hiện.
  const out: Record<string, RuleEvidence> = {};
  if (!raw || typeof raw !== "object") return out;
  const MAX = 1e9;
  const strict = (v: unknown): number | null => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= MAX ? v : null);
  for (const [code, v] of Object.entries(raw as Record<string, unknown>).slice(0, 600)) {
    if (!/^[A-Z0-9_]{3,80}$/.test(code) || !v || typeof v !== "object") continue;
    const o = v as Record<string, unknown>;
    const f = ["applicable", "evaluated", "insufficient", "reference_missing", "skipped", "failed", "passed"].map((k) => strict(o[k]));
    if (typeof o.ran !== "boolean" || f.some((x) => x === null)) continue;
    const [applicable, evaluated, insufficient, reference_missing, skipped, failed, passed] = f as number[];
    const reasons = Array.isArray(o.reasons) ? o.reasons.filter((r): r is string => typeof r === "string").slice(0, 4).map((r) => r.slice(0, 200)) : [];
    const cand: RuleEvidence = { ran: o.ran, applicable, evaluated, insufficient, reference_missing, skipped, failed, passed, reasons };
    if (validateEvidence(cand) === null) out[code] = cand;
  }
  return out;
}

/** Dạng gọn để gửi lại máy chủ: [ran, applicable, evaluated, insufficient, reference_missing, skipped, failed, passed]. */
export type CompactEvidence = Record<string, number[]>;
export function compactEvidence(ev: Record<string, RuleEvidence> | undefined): CompactEvidence {
  const out: CompactEvidence = {};
  for (const [c, e] of Object.entries(ev ?? {})) out[c] = [e.ran ? 1 : 0, e.applicable, e.evaluated, e.insufficient, e.reference_missing, e.skipped, e.failed, e.passed];
  return out;
}
export function expandEvidence(c: unknown, reasons?: unknown): Record<string, RuleEvidence> {
  const raw: Record<string, unknown> = {};
  if (c && typeof c === "object") for (const [code, v] of Object.entries(c as Record<string, unknown>).slice(0, 600)) {
    if (!Array.isArray(v) || v.length !== 8) continue;
    const r = reasons && typeof reasons === "object" ? (reasons as Record<string, unknown>)[code] : undefined;
    raw[code] = { ran: v[0] === 1 ? true : v[0] === 0 ? false : null, applicable: v[1], evaluated: v[2], insufficient: v[3], reference_missing: v[4], skipped: v[5], failed: v[6], passed: v[7], reasons: r };
  }
  return sanitizeEvidence(raw);
}
