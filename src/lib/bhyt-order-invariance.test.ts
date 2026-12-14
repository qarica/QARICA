import { describe, expect, it } from "vitest";
import { runAdminChecks } from "./bhyt-admin-rules";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { EvidenceRecorder, mergeEvidence, validateEvidence, type RuleEvidence } from "./bhyt-rule-evidence";
import { guardAmounts } from "./bhyt-amount-guard";

// Dữ liệu tổng hợp (không phải dữ liệu thật): giường nhiều khoa, đếm số lần/ngày, công khám nhiều lượt, thay băng mổ lấy thai.
const base = { patient_code: "P1", icd: null, group_code: null, ordering_staff: null, performing_staff: null };
const L = (id: string, o: object) => ({ ...base, line_id: id, case_ref: "A", department: "K1", item_code: `C${id}`, item_name: "x", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", pay_ratio: 100, ...o });
const fixture = [
  L("b1", { department: "A", item_code: "B1", item_name: "Ngày giường bệnh nội khoa", group_code: "15", unit_price: 300000, amount: 300000, order_at: "2026-12-10T00:00", result_at: "2026-12-10T08:00" }),
  L("b2", { department: "B", item_code: "B1", item_name: "Ngày giường bệnh nội khoa", group_code: "15", unit_price: 100000, amount: 100000, order_at: "2026-12-10T08:00", result_at: "2026-12-10T10:00" }),
  L("b3", { department: "C", item_code: "B1", item_name: "Ngày giường bệnh nội khoa", group_code: "15", unit_price: 200000, amount: 200000, order_at: "2026-12-10T10:00", result_at: "2026-12-10T23:59" }),
  L("a1", { item_name: "Xét nghiệm AFB trực tiếp nhuộm Ziehl-Neelsen", quantity: 3, unit_price: 100, amount: 300, case_ref: "B" }),
  L("a2", { item_name: "Xét nghiệm AFB trực tiếp nhuộm Ziehl-Neelsen", quantity: 2, unit_price: 120, amount: 240, case_ref: "B" }),
  L("m0", { item_name: "Phẫu thuật lấy thai", unit_price: 1000, amount: 1000, case_ref: "C" }),
  ...[1, 2, 3, 4, 5, 6].map((i) => L(`d${i}`, { item_name: "Thay băng vết mổ trên 15cm", unit_price: 50 + i, amount: 50 + i, case_ref: "C" })),
  ...Array.from({ length: 68 }, (_, i) => L(`e${i}`, { item_name: "Khám bệnh", case_ref: `E${i}`, patient_code: `PE${i}`, performing_staff: "BS1" })),
];
const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const shuffle = <T,>(a: T[], seed: number) => { const r = seeded(seed); const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function runAll(lines: typeof fixture) {
  const rec = new EvidenceRecorder();
  const f = [...runInpatientChecks(lines as never, {} as never, rec), ...runDvktChecks(lines as never, rec), ...runLabDrugChecks(lines as never, rec as never), ...runAdminChecks(lines as never, rec)];
  const g = guardAmounts(f, lines as never);
  const ev = rec.finalize(g.drafts);
  const key = (d: { rule_code: string; line_id?: string | null; amount_at_risk: number | null }) => `${d.rule_code}|${d.line_id ?? ""}|${d.amount_at_risk ?? "null"}`;
  return { keys: g.drafts.map(key).sort(), ev, total: g.drafts.reduce((n, d) => n + (d.amount_at_risk ?? 0), 0), exceeded: g.exceeded };
}

describe("bất biến theo thứ tự dòng: phát hiện, tiền và bằng chứng", () => {
  const ref = runAll(fixture);
  it("fixture có phát hiện thật (giường nhiều khoa, AFB, thay băng, 65 lượt) và bằng chứng hợp lệ", () => {
    const codes = new Set(ref.keys.map((k) => k.split("|")[0]));
    for (const c of ["BED_MULTI_DEPT_DAY_OVER", "LAB_AFB_OVER_2_PER_DAY", "DVKT_CESAREAN_DRESSING_OVER_3", "ADMIN_EXAM_OVER_65_PER_DESK"]) expect(codes.has(c), c).toBe(true);
    for (const [c, e] of Object.entries(ref.ev)) expect(validateEvidence(e), c).toBeNull();
    expect(ref.exceeded).toBe(0); // guard không phải che công thức
  });
  for (const seed of [1, 7, 42, 2026]) it(`đảo thứ tự dòng (seed ${seed}) → cùng phát hiện, cùng tiền, cùng bằng chứng`, () => {
    const r = runAll(shuffle(fixture, seed));
    const d1 = r.keys.filter((k) => !ref.keys.includes(k)), d2 = ref.keys.filter((k) => !r.keys.includes(k)); if (d1.length || d2.length) console.log("D1", JSON.stringify(d1), "D2", JSON.stringify(d2)); expect({ d1, d2 }).toEqual({ d1: [], d2: [] }); expect(r.total).toBe(ref.total); expect(r.ev).toEqual(ref.ev);
  });
  it("chia theo ca (mỗi ca một lô) rồi mergeEvidence: tổng tiền và phát hiện theo ca khớp chạy toàn file cho các quy tắc theo ca", () => {
    const cases = [...new Set(fixture.map((l) => l.case_ref))];
    const parts = cases.map((c) => runAll(fixture.filter((l) => l.case_ref === c)));
    const merged: Record<string, RuleEvidence> = {};
    for (const p of parts) mergeEvidence(merged, p.ev);
    // Quy tắc theo ca (giường, AFB, thay băng) phải khớp tuyệt đối; công khám 65 lượt/bàn là quy tắc liên ca nên bỏ khỏi so sánh.
    const perCase = (k: string) => !k.startsWith("ADMIN_EXAM_OVER_65") && !k.startsWith("EXAM_OVER_CAPACITY");
    expect(parts.flatMap((p) => p.keys).filter(perCase).sort()).toEqual(ref.keys.filter(perCase));
    for (const c of ["BED_MULTI_DEPT_DAY_OVER", "LAB_AFB_OVER_2_PER_DAY", "DVKT_CESAREAN_DRESSING_OVER_3"]) expect(merged[c], c).toEqual(ref.ev[c]);
  });
});
