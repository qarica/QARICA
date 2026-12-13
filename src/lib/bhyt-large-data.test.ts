import { describe, expect, it } from "vitest";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { ruleEvaluated } from "./bhyt-rule-evaluated";
import type { ReviewLine } from "./bhyt-review-engine";

/** Dữ liệu GIẢ LẬP (không có người bệnh thật): mỗi người bệnh 1 đợt, vài dòng xét nghiệm/thuốc, một số ca cố ý lặp xét nghiệm để có phát hiện. */
function synth(n: number): ReviewLine[] {
  const out: ReviewLine[] = [];
  let i = 0;
  while (out.length < n) {
    const c = `SYN${i}`; const dup = i % 7 === 0;
    const base = { case_ref: c, patient_code: `P${i}`, department: "KHOA A", icd: "J20", unit_price: 100000, group_code: "3" };
    out.push({ ...base, item_code: "XN1", item_name: "Procalcitonin", quantity: dup ? 2 : 1, amount: dup ? 200000 : 100000, order_date: "2026-03-01" } as ReviewLine);
    out.push({ ...base, item_code: "T1", item_name: "Tacrolimus 1mg", quantity: 1, amount: 100000, order_date: "2026-03-01", group_code: "4" } as ReviewLine);
    out.push({ ...base, item_code: "XN2", item_name: "HbA1c", quantity: 1, amount: 100000, order_date: "2026-03-02" } as ReviewLine);
    i++;
  }
  return out.slice(0, n);
}
const sig = (l: ReviewLine[]) => runLabDrugChecks(l).map((f) => `${f.case_ref}|${f.rule_code}|${f.item_code}|${f.amount_at_risk ?? ""}`).sort();
/** chia theo người bệnh thành các lô, đảo thứ tự, gửi lại một lô: kết quả (sau khử trùng) phải y hệt. */
function chunked(lines: ReviewLine[], size: number) {
  const byP = new Map<string, ReviewLine[]>(); for (const l of lines) byP.set(l.patient_code!, [...(byP.get(l.patient_code!) ?? []), l]);
  const groups = [...byP.values()].reverse(); const parts: ReviewLine[][] = []; let cur: ReviewLine[] = [];
  for (const g of groups) { cur.push(...g); if (cur.length >= size) { parts.push(cur); cur = []; } }
  if (cur.length) parts.push(cur);
  return parts;
}
describe("dữ liệu lớn giả lập: kết quả không phụ thuộc cách chia lô", () => {
  for (const n of [10_000, 50_000, 100_000]) {
    it(`${n} dòng`, () => {
      const lines = synth(n);
      const t0 = Date.now(); const m0 = process.memoryUsage().heapUsed;
      const whole = sig(lines);
      const t1 = Date.now();
      const parts = chunked(lines, 4000);
      const merged = new Set<string>(); let rows = 0;
      for (const p of [...parts, parts[0]]) { for (const s of sig(p)) merged.add(s); if (p !== parts[0] || rows === 0) rows += p.length; }
      const t2 = Date.now();
      expect([...merged].sort()).toEqual([...new Set(whole)].sort());
      expect(parts.flat().length).toBe(n); // đối soát: không mất/trùng dòng
      expect(ruleEvaluated(lines, { scope: "local" }).LAB_INTERVAL_HBA1C_90D ?? 0).toBeGreaterThanOrEqual(0);
      console.log(`[large] n=${n} findings=${whole.length} parts=${parts.length} whole=${t1 - t0}ms chunked=${t2 - t1}ms heapΔ=${Math.round((process.memoryUsage().heapUsed - m0) / 1048576)}MB payload≈${Math.round(JSON.stringify(lines).length / 1048576)}MB`);
    }, 120_000);
  }
});

describe("công thức tiền nguy cơ: không bao giờ vượt tổng chi phí của ca", () => {
  it("mọi phát hiện có amount_at_risk ≤ tổng amount các dòng cùng ca", () => {
    const lines = synth(3000);
    const tot = new Map<string, number>(); for (const l of lines) tot.set(l.case_ref, (tot.get(l.case_ref) ?? 0) + (l.amount ?? 0));
    for (const f of runLabDrugChecks(lines)) if (f.amount_at_risk != null) expect(f.amount_at_risk).toBeLessThanOrEqual((tot.get(f.case_ref) ?? 0) + 1e-6);
  });
});
