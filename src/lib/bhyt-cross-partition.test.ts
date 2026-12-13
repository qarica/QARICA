import { describe, expect, it } from "vitest";
import { buildCrossIndex, planCross, srcOfLineId, windowDept, type CrossIndexEntry } from "./bhyt-cross-partition";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { runAdminChecks } from "./bhyt-admin-rules";
import { runSharedBedChecks, runBedDailyTurnoverChecks } from "./bhyt-shared-bed";
import { isBed } from "./bhyt-inpatient-rules";
import { bedsAtDay, type BedRow } from "./bhyt-department-codes";
import { isCrossDraft } from "./bhyt-coverage";

const day = (i: number) => new Date(Date.parse("2026-12-01T00:00:00Z") + i * 86_400_000).toISOString().slice(0, 10);
const base = { icd: null, quantity: 1, unit_price: 200000, amount: 200000 };
const mkBed = (case_n: number, dept: string, d: number, extra: object = {}) => ({ ...base, case_ref: `LK${case_n}`, patient_code: `BN${case_n}`, department: dept, item_code: "G1", item_name: "Ngày giường bệnh", group_code: "15", order_date: day(d), line_id: `R0.${case_n * 100 + d}-x`, ...extra });
const bytes = () => 100;

describe("planCross — phân vùng theo khóa nghiệp vụ", () => {
  const idx: CrossIndexEntry[] = [
    { r: "a", b: "k1|h1|001" }, { r: "b", b: "k1|h1|001" }, { r: "c", b: "k1|h1|002" },
    { r: "d", e: ["bs1", "bs2"] }, { r: "e", e: ["bs2"] }, { r: "f", e: ["bs3"] },
    { r: "g", x: "2026-12-01" }, { r: "h", x: "2026-12-02" },
  ];
  it("mỗi giường / bàn khám nối nhau / ngày nằm trọn trong MỘT lượt; không thiếu, không trùng", () => {
    const { items, skipped } = planCross(idx, bytes, 200);
    expect(skipped).toEqual([]);
    const where = (f: string, r: string) => items.map((it, i) => (it.family === f && it.srcs.includes(r) ? i : -1)).filter((i) => i >= 0);
    expect(where("bedshared", "a")).toEqual(where("bedshared", "b")); // cùng giường cùng lượt
    expect(where("exam", "d")).toEqual(where("exam", "e")); // bs1–bs2 nối qua d, bs2 chung → cùng lượt
    for (const r of ["a", "b", "c"]) expect(where("bedshared", r)).toHaveLength(1);
    for (const r of ["d", "e", "f"]) expect(where("exam", r)).toHaveLength(1);
    for (const r of ["g", "h"]) expect(where("limit", r)).toHaveLength(1);
  });
  it("một nhóm giường/bàn khám vượt giới hạn → skipped có lý do (không im lặng)", () => {
    const big = Array.from({ length: 5 }, (_, i) => ({ r: `r${i}`, b: "k|h|1" }));
    expect(planCross(big, bytes, 300).skipped.map((s) => s.family)).toEqual(["bedshared"]);
  });
  it("srcOfLineId", () => { expect(srcOfLineId("R0.15-ab12")).toBe("0.15"); expect(srcOfLineId("LK1|x|d#1")).toBeNull(); });
});

describe("công suất giường: cửa sổ ngày + sở hữu ngày cho kết quả bằng chạy cả file", () => {
  const rows: BedRow[] = [{ dept: "a", beds: 2, from: "2026-01-01", to: null }];
  const bedsAt = (d: string, dd: string) => bedsAtDay(rows, d, dd);
  // Khoa A 2 giường; 40 ngày, mỗi ngày 3 người (BN{d%5} nằm kéo dài) → vượt
  const lines = [] as any[];
  for (let p = 0; p < 6; p++) for (let d = p; d < p + 25; d++) lines.push(mkBed(p + 1, "Khoa A", d));
  const whole = new Set(runInpatientChecks(lines as never, { bedsAt }).filter((f) => f.rule_code === "BED_OVER_CAPACITY").map((f) => f.case_ref));
  it("cả file có phát hiện", () => expect(whole.size).toBeGreaterThan(0));
  for (const maxBytes of [650, 900, 1500]) it(`hợp các cửa sổ (maxBytes=${maxBytes}) = cả file`, () => {
    const entries: CrossIndexEntry[] = lines.map((l) => ({ r: l.line_id, d: "a", s: l.order_date, n: 1 }));
    const w = windowDept(entries, bytes, maxBytes);
    expect(w.unsplittable).toBeNull();
    expect(w.items.length).toBeGreaterThan(1);
    // các ngày sở hữu không chồng nhau và phủ kín
    for (let i = 1; i < w.items.length; i++) expect(w.items[i].own.from > w.items[i - 1].own.to).toBe(true);
    const union = new Set<string>();
    for (const it of w.items) {
      const sub = lines.filter((l) => it.srcs.includes(l.line_id));
      for (const f of runInpatientChecks(sub as never, { bedsAt, ownDays: it.own }).filter((x) => x.rule_code === "BED_OVER_CAPACITY")) union.add(f.case_ref);
    }
    expect([...union].sort()).toEqual([...whole].sort());
  });
  it("cửa sổ không đủ chỗ cho một ngày → báo unsplittable", () => {
    const entries: CrossIndexEntry[] = lines.map((l) => ({ r: l.line_id, d: "a", s: l.order_date, n: 1 }));
    expect(windowDept(entries, bytes, 150).unsplittable).not.toBeNull();
  });
});

describe("họ giường ghép / công khám: hợp các phân vùng = cả file", () => {
  // 12 giường vật lý, mỗi giường có 2 người bệnh trùng thời gian
  const beds: any[] = [];
  for (let b = 1; b <= 12; b++) for (let k = 0; k < 2; k++) beds.push({ ...base, case_ref: `LK${b}${k}`, patient_code: `BN${b}${k}`, department: "Khoa A", item_code: "G1", item_name: "Ngày giường", group_code: "15", bed_code: `H.4.${String(b).padStart(3, "0")}`, order_at: `2026-12-02T08:00`, result_at: `2026-12-02T20:00`, order_date: "2026-12-02", benefit_rate: 100, pay_ratio: 100, line_id: `R0.${b * 10 + k}-x` });
  const keyOf = (f: { case_ref: string; rule_code: string }) => `${f.case_ref}|${f.rule_code}`;
  const run = (ls: any[]) => [...runSharedBedChecks(ls as never, isBed as never), ...runBedDailyTurnoverChecks(ls as never, isBed as never)].map(keyOf).sort();
  it("tổng các lượt theo giường = một lần chạy cả file", () => {
    const whole = run(beds); expect(whole.length).toBeGreaterThan(0);
    const idx = buildCrossIndex(beds as never, beds as never, []);
    const { items } = planCross(idx, bytes, 450);
    const parts = items.filter((i) => i.family === "bedshared");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.flatMap((p) => run(beds.filter((l) => p.srcs.includes(srcOfLineId(l.line_id)!)))).sort()).toEqual(whole);
  });
  it("bàn khám 66 lượt/ngày: công khám của một bác sĩ nằm trong một phân vùng, kết quả = cả file", () => {
    const ex: any[] = [];
    for (let i = 0; i < 70; i++) ex.push({ ...base, case_ref: `E${i}`, patient_code: `P${i}`, department: "Khám", item_code: "K1", item_name: "Khám bệnh", group_code: "13", order_date: "2026-12-03", ordering_staff: "BS1", performing_staff: "BS1", line_id: `R0.${i + 1}-x` });
    for (let i = 0; i < 70; i++) ex.push({ ...base, case_ref: `F${i}`, patient_code: `Q${i}`, department: "Khám", item_code: "K1", item_name: "Khám bệnh", group_code: "13", order_date: "2026-12-03", ordering_staff: "BS2", performing_staff: "BS2", line_id: `R0.${i + 101}-x` });
    const count = (ls: any[]) => runAdminChecks(ls as never).filter((f) => f.rule_code === "ADMIN_EXAM_OVER_65_PER_DESK").length;
    const whole = count(ex); expect(whole).toBe(10);
    const { items } = planCross(buildCrossIndex(ex as never, ex as never, []), bytes, 7000);
    const parts = items.filter((i) => i.family === "exam"); expect(parts.length).toBe(2);
    expect(parts.reduce((n, p) => n + count(ex.filter((l) => p.srcs.includes(srcOfLineId(l.line_id)!))), 0)).toBe(whole);
    // chia theo lô ngẫu nhiên (cũ) sẽ cho kết quả khác — chứng minh vì sao phải phân vùng theo bàn khám
    expect(count(ex.slice(0, 40)) + count(ex.slice(40))).not.toBe(whole);
  });
  it("ADMIN_EXAM_OVER_65_PER_DESK được xem là quy tắc liên người bệnh", () => expect(isCrossDraft({ rule_code: "ADMIN_EXAM_OVER_65_PER_DESK" })).toBe(true));
});

describe("planCross — thành phần bàn khám quá lớn được chia theo ngày", () => {
  it("không còn skipped; mỗi ngày nằm trọn trong một phân vùng; hợp = chạy cả file", () => {
    const ex: any[] = [];
    for (let d = 0; d < 6; d++) for (let i = 0; i < 70; i++) ex.push({ ...base, case_ref: `E${d}_${i}`, patient_code: `P${d}_${i}`, department: "Khám", item_code: "K1", item_name: "Khám bệnh", group_code: "13", order_date: day(d), ordering_staff: "bs1", performing_staff: "bs1", line_id: `R0.${d * 100 + i + 1}-x` });
    const count = (ls: any[]) => runAdminChecks(ls as never).filter((f) => f.rule_code === "ADMIN_EXAM_OVER_65_PER_DESK").length;
    const whole = count(ex); expect(whole).toBe(30);
    const idx = buildCrossIndex(ex as never, ex as never, []);
    const { items, skipped } = planCross(idx, bytes, 8000); // cả thành phần = 420 dòng×100 > 8000; một ngày = 70×100 = 7000
    expect(skipped).toEqual([]);
    const parts = items.filter((i) => i.family === "exam"); expect(parts.length).toBeGreaterThan(1);
    expect(parts.reduce((n, p) => n + count(ex.filter((l) => p.srcs.includes(srcOfLineId(l.line_id)!))), 0)).toBe(whole);
    // một ngày vượt giới hạn → skipped, có báo
    expect(planCross(idx, bytes, 5000).skipped.some((s) => s.family === "exam")).toBe(true);
  });
});

describe("planCross — một giường quá lớn được chia theo ngày", () => {
  it("không còn skipped khi các dòng có ngày; mỗi dòng vào đúng một phân vùng", () => {
    const idx: CrossIndexEntry[] = Array.from({ length: 9 }, (_, i) => ({ r: `r${i}`, b: "k|h|1", s: day(Math.floor(i / 3)), n: 1 }));
    const { items, skipped } = planCross(idx.map((e) => ({ r: e.r, b: e.b, s: e.s, n: e.n })), bytes, 350);
    expect(skipped).toEqual([]);
    const parts = items.filter((i) => i.family === "bedshared");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.flatMap((p) => p.srcs).sort()).toEqual(idx.map((e) => e.r).sort());
  });
});
