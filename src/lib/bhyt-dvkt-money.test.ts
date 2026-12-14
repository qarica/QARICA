import { describe, expect, it } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { excessByLine } from "./bhyt-excess";
import { guardAmounts } from "./bhyt-amount-guard";

const line = (id: string, q: number, amount: number | null, extra: object = {}) => ({ line_id: id, case_ref: "A", patient_code: "P", department: null, icd: null, item_code: `C${id}`, item_name: "Monitoring sản khoa", quantity: q, unit_price: amount === null ? null : amount / q, amount, order_date: "2026-03-01", ...extra });

describe("công thức tiền vượt số lần/ngày — kỳ vọng tính độc lập", () => {
  it("một dòng SL 3, thành tiền 300 → vượt 200", () => {
    expect(excessByLine([line("1", 3, 300)] as never, 1).map((e) => e.amount)).toEqual([200]);
  });
  it("ba dòng SL 1 giá 100/120/100 → giữ dòng 120, vượt 100 + 100 (= 320 − 120)", () => {
    const r = excessByLine([line("1", 1, 100), line("2", 1, 120), line("3", 1, 100)] as never, 1);
    expect(r.map((e) => e.amount)).toEqual([100, 100]);
    expect(r.reduce((n, e) => n + (e.amount ?? 0), 0)).toBe(320 - 120);
  });
  it("cho phép 3: SL 5 thành tiền 500 → vượt 200; thiếu thành tiền → null", () => {
    expect(excessByLine([line("1", 5, 500)] as never, 3).map((e) => e.amount)).toEqual([200]);
    expect(excessByLine([line("1", 2, null)] as never, 1).map((e) => e.amount)).toEqual([null]);
  });
  it("qua engine + guard: nhiều dòng cùng ngày không còn bị guard xóa tiền, tổng đúng", () => {
    const ls = [line("1", 1, 100), line("2", 1, 120), line("3", 1, 100)];
    const f = runDvktChecks(ls as never).filter((x) => x.rule_code === "DVKT_OBSTETRIC_MONITOR_REPEAT");
    const g = guardAmounts(f, ls as never);
    expect(g.exceeded).toBe(0);
    expect(g.drafts.map((d) => d.amount_at_risk).sort()).toEqual([100, 100]);
  });
});

describe("công thức tiền — xét nghiệm/thủ thuật vượt số lần (lab-drug)", () => {
  it("AFB tối đa 2 lần/ngày: 4 lần 400 → vượt 200; Procalcitonin 3 dòng 100/150/100 → vượt 200", async () => {
    const { runLabDrugChecks } = await import("./bhyt-lab-drug-rules");
    const afb = [line("1", 4, 400, { item_name: "Xét nghiệm AFB trực tiếp nhuộm Ziehl-Neelsen" })];
    const f = runLabDrugChecks(afb as never).filter((x) => x.rule_code === "LAB_AFB_OVER_2_PER_DAY");
    expect(f.map((x) => x.amount_at_risk)).toEqual([200]);
    const pct = [line("1", 1, 100, { item_name: "Procalcitonin" }), line("2", 1, 150, { item_name: "Procalcitonin" }), line("3", 1, 100, { item_name: "Procalcitonin" })];
    const g = runLabDrugChecks(pct as never).filter((x) => x.rule_code === "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
    expect(g.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0)).toBe(350 - 150);
  });
});
