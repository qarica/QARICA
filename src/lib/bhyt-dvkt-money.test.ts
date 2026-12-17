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
    // W1-g1a: mốc 1 lần/ngày chưa có căn cứ gốc (VBHN 17 không quy định) → không xác định tiền; guard không được xóa/đổi thành số khác.
    expect(g.drafts.map((d) => d.amount_at_risk)).toEqual([null, null]);
  });
});

describe("công thức tiền — xét nghiệm/thủ thuật vượt số lần (lab-drug)", () => {
  it("AFB và Procalcitonin vượt mốc sàng lọc: vẫn phát hiện nhưng không xác định tiền", async () => {
    const { runLabDrugChecks } = await import("./bhyt-lab-drug-rules");
    const afb = [line("1", 4, 400, { item_name: "Xét nghiệm AFB trực tiếp nhuộm Ziehl-Neelsen" })];
    const f = runLabDrugChecks(afb as never).filter((x) => x.rule_code === "LAB_AFB_OVER_2_PER_DAY");
    expect(f.map((x) => x.amount_at_risk)).toEqual([null]);
    const pct = [line("1", 1, 100, { item_name: "Procalcitonin" }), line("2", 1, 150, { item_name: "Procalcitonin" }), line("3", 1, 100, { item_name: "Procalcitonin" })];
    const g = runLabDrugChecks(pct as never).filter((x) => x.rule_code === "LAB_PROCALCITONIN_OVER_ONCE_PER_DAY");
    expect(g).toHaveLength(2);
    expect(g.every(x => x.amount_at_risk === null)).toBe(true);
  });
});

import { EvidenceRecorder, validateEvidence } from "./bhyt-rule-evidence";
import { runLabDrugChecks as runLD } from "./bhyt-lab-drug-rules";

describe("số lượng thiếu không được tự điền 1; bằng chứng khớp số phát hiện theo dòng", () => {
  const cesarean = (id: string, q: number | null, amount: number | null) => line(id, q as number, amount, { item_name: "Thay băng vết mổ trên 15cm" });
  const cs = (extra: ReturnType<typeof line>[]) => [line("0", 1, 1000, { item_name: "Phẫu thuật lấy thai" }), ...extra];
  it("thay băng mổ lấy thai: 5 dòng SL 1 → 2 phát hiện (dòng 4, 5), bằng chứng evaluated=5 failed=2 hợp lệ", () => {
    const ls = cs([1, 2, 3, 4, 5].map((i) => cesarean(String(i), 1, 100)));
    const rec = new EvidenceRecorder();
    const f = runDvktChecks(ls as never, rec).filter((x) => x.rule_code === "DVKT_CESAREAN_DRESSING_OVER_3");
    expect(f).toHaveLength(2);
    expect(f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0)).toBe(200);
    const ev = rec.finalize(f)["DVKT_CESAREAN_DRESSING_OVER_3"];
    expect(ev.evaluated).toBe(5); expect(ev.failed).toBe(2);
    expect(validateEvidence(ev)).toBeNull();
  });
  it("dòng thiếu số lượng: không đếm, không tính tiền, ghi insufficient (không giả định 1)", () => {
    const ls = cs([cesarean("1", 1, 100), cesarean("2", 1, 100), cesarean("3", 1, 100), cesarean("4", null, 100)]);
    const rec = new EvidenceRecorder();
    const f = runDvktChecks(ls as never, rec).filter((x) => x.rule_code === "DVKT_CESAREAN_DRESSING_OVER_3");
    expect(f).toHaveLength(0);
    const ev = rec.finalize(f)["DVKT_CESAREAN_DRESSING_OVER_3"];
    expect(ev.insufficient).toBe(1); expect(ev.evaluated).toBe(3);
    expect(validateEvidence(ev)).toBeNull();
  });
  it("AFB: 3 dòng SL 1, 1 dòng thiếu SL → chỉ 3 dòng đủ dữ liệu, vượt 0 → không phát hiện; insufficient=1", () => {
    const afb = (id: string, q: number | null) => line(id, q as number, 100, { item_name: "Xét nghiệm AFB trực tiếp" });
    const rec = new EvidenceRecorder();
    const f = runLD([afb("1", 1), afb("2", 1), afb("3", null)] as never, rec).filter((x) => x.rule_code === "LAB_AFB_OVER_2_PER_DAY");
    expect(f).toHaveLength(0);
    const ev = rec.finalize(f)["LAB_AFB_OVER_2_PER_DAY"];
    expect(ev.insufficient).toBe(1); expect(ev.evaluated).toBe(2);
  });
});

describe("không tự điền số lượng = 1 khi suy ra tiền", () => {
  it("dòng thiếu số lượng và thiếu thành tiền → không bịa số tiền từ đơn giá", () => {
    const l = { ...line("1", 1, null), quantity: null, unit_price: 500 };
    expect(excessByLine([l] as never, 1)).toEqual([]);
  });
});

import { allocateIntegral } from "./bhyt-excess";
describe("allocateIntegral — tổng bằng đúng, không vượt cap, không phụ thuộc thứ tự", () => {
  it("chia 100 cho 3 mục bằng nhau → 34/33/33 theo khóa, tổng 100", () => {
    const it = ["c", "a", "b"].map((k) => ({ key: k, weight: 1, cap: 100 }));
    const r = allocateIntegral(100, it)!; expect(r.reduce((a, b) => a + b, 0)).toBe(100);
    expect(Object.fromEntries(it.map((x, i) => [x.key, r[i]]))).toEqual({ a: 34, b: 33, c: 33 });
  });
  it("cap hạn chế: phần dư chuyển sang mục còn chỗ; tổng cap không đủ → null", () => {
    expect(allocateIntegral(100, [{ key: "a", weight: 10, cap: 10 }, { key: "b", weight: 1, cap: 200 }])).toEqual([10, 90]);
    expect(allocateIntegral(100, [{ key: "a", weight: 1, cap: 10 }, { key: "b", weight: 1, cap: 20 }])).toBeNull();
  });
  it("tổng bằng 0 / âm / không hữu hạn", () => {
    expect(allocateIntegral(0, [{ key: "a", weight: 1, cap: 5 }])).toEqual([0]);
    expect(allocateIntegral(-1, [{ key: "a", weight: 1, cap: 5 }])).toBeNull();
    expect(allocateIntegral(NaN, [{ key: "a", weight: 1, cap: 5 }])).toBeNull();
  });
});

describe("đếm số lượng theo cận dưới — máu/IOL/stent (không tự điền 1)", () => {
  const X = (id: string, name: string, q: number | null, p = 1000, o: object = {}) => ({ line_id: id, case_ref: "A", patient_code: "P", department: "K", icd: null, item_code: id, item_name: name, group_code: null, quantity: q, unit_price: p, amount: q === null ? null : p * q, order_date: "2026-12-10", ...o });
  const codes = (ls: object[]) => runLD(ls as never).map((f) => f.rule_code);
  it("hòa hợp 3 lần vs 2 túi máu → báo; nếu một dòng máu thiếu số lượng → không kết luận", () => {
    expect(codes([X("c", "Phản ứng hòa hợp trong môi trường nước muối ở 22oC", 3), X("b", "Khối hồng cầu", 2)])).toContain("LAB_CROSSMATCH_OVER_UNITS");
    expect(codes([X("c", "Phản ứng hòa hợp trong môi trường nước muối ở 22oC", 3), X("b", "Khối hồng cầu", null)])).not.toContain("LAB_CROSSMATCH_OVER_UNITS");
  });
  it("IOL: 3 cái → báo; 1 cái + 1 dòng thiếu số lượng → không báo (không tự coi là 1)", () => {
    expect(codes([X("i", "Thủy tinh thể nhân tạo", 3)])).toContain("VTYT_IOL_OVER_EYES");
    expect(codes([X("i", "Thủy tinh thể nhân tạo", 1), X("j", "Thủy tinh thể nhân tạo", null)])).not.toContain("VTYT_IOL_OVER_EYES");
  });
});
