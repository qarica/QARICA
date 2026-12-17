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
    const idx: CrossIndexEntry[] = Array.from({ length: 9 }, (_, i) => ({ r: `r${i}`, b: "k|h|1", s: day(Math.floor(i / 3)), bs: day(Math.floor(i / 3)), n: 1 }));
    const { items, skipped } = planCross(idx.map((e) => ({ r: e.r, b: e.b, s: e.s, bs: e.bs, n: e.n })), bytes, 350);
    expect(skipped).toEqual([]);
    const parts = items.filter((i) => i.family === "bedshared");
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.flatMap((p) => p.srcs).sort()).toEqual(idx.map((e) => e.r).sort());
  });
});

// ===== Giường quá lớn: chia theo cửa sổ ngày CÓ SỞ HỮU — không mất chồng lấn qua nửa đêm, không đổi kết quả =====
import { planBedWindows, type CrossIndexEntry as CIE } from "./bhyt-cross-partition";
import { runBedDailyTurnoverChecks as turn, runSharedBedChecks as shared, startDayOf } from "./bhyt-shared-bed";
import { isBed as isBedLine } from "./bhyt-inpatient-rules";
import type { ReviewLine as RL } from "./bhyt-review-engine";

describe("planBedWindows — giường vượt giới hạn một lượt", () => {
  const mkBed = (id: string, patient: string, start: string, end: string): RL => ({ line_id: id, case_ref: `C${patient}`, patient_code: patient, department: "Khoa A", icd: null, item_code: "G1", item_name: "Ngày giường", group_code: "15", bed_code: "H.1.001", quantity: 1, unit_price: 100000, amount: 100000, benefit_rate: 100, pay_ratio: 100, order_date: start.slice(0, 10), order_at: start, result_at: end } as never);
  const entryOf = (l: RL): CIE => ({ r: l.line_id!, b: "k", bs: (l.order_at ?? "").slice(0, 10), be: (l.result_at ?? "").slice(0, 10) });
  const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const dayStr = (d: number) => new Date(Date.UTC(2026, 2, 1 + d)).toISOString().slice(0, 10);
  const lines = (seed: number): RL[] => {
    const r = rnd(seed); const out: RL[] = [];
    for (let i = 0; i < 60; i++) {
      const sd = Math.floor(r() * 25), sh = Math.floor(r() * 24), len = 6 + Math.floor(r() * 60); // có đoạn qua nửa đêm và kéo nhiều ngày
      const s = Date.UTC(2026, 2, 1 + sd, sh); const e = s + len * 3_600_000;
      const iso = (t: number) => new Date(t).toISOString().slice(0, 16);
      out.push(mkBed(`R${i}-x`, `P${Math.floor(r() * 9)}`, iso(s), iso(e)));
    }
    return out;
  };
  const key = (fs: { line_id?: string | null; rule_code: string; amount_at_risk?: number | null; order_date?: string | null }[]) => fs.map((f) => `${f.rule_code}|${f.line_id ?? f.order_date}|${f.amount_at_risk ?? ""}`).sort();

  for (const seed of [1, 7, 42]) {
    it(`kết quả hợp các cửa sổ = chạy cả giường (seed ${seed}), kể cả dòng qua nửa đêm`, () => {
      const all = lines(seed);
      const whole = [...shared(all, isBedLine), ...turn(all, isBedLine)];
      const bySrc = new Map(all.map((l) => [l.line_id!, l]));
      const w = planBedWindows(all.map(entryOf), () => 1, 30);
      expect(w.unsplittable).toBeNull(); expect(w.items.length).toBeGreaterThan(2);
      const union: typeof whole = [];
      for (const it of w.items) { const ls = it.srcs.map((s) => bySrc.get(s)!); union.push(...shared(ls, isBedLine, undefined, undefined, it.own), ...turn(ls, isBedLine, undefined, undefined, it.own)); }
      expect(key(union)).toEqual(key(whole));
      // mỗi dòng thuộc đúng một cửa sổ sở hữu
      const owners = new Map<string, number>(); for (const it of w.items) for (const s of it.srcs) { const l = bySrc.get(s)!; const d = startDayOf(l)!; if (d >= it.own.from && d <= it.own.to) owners.set(s, (owners.get(s) ?? 0) + 1); }
      expect([...owners.values()].every((n) => n === 1)).toBe(true); expect(owners.size).toBe(all.length);
    });
  }
  it("bằng chứng (applicable/evaluated/failed/passed) hợp các cửa sổ = chạy cả giường, không đếm trùng dòng chồng lấn", async () => {
    const { EvidenceRecorder, mergeEvidence } = await import("./bhyt-rule-evidence");
    for (const seed of [1, 7, 42]) {
      const all = lines(seed); const bySrc = new Map(all.map((l) => [l.line_id!, l]));
      const fin = (rec: InstanceType<typeof EvidenceRecorder>, fs: ReturnType<typeof shared>) => rec.finalize(fs.map((f) => ({ rule_code: f.rule_code, line_id: f.line_id, case_ref: f.case_ref, item_code: f.item_code, order_date: f.order_date })));
      const rw = new EvidenceRecorder(); const fw = [...shared(all, isBedLine, undefined, rw), ...turn(all, isBedLine, undefined, rw)]; const whole = fin(rw, fw);
      const w = planBedWindows(all.map(entryOf), () => 1, 30); expect(w.unsplittable).toBeNull();
      let merged: Record<string, import("./bhyt-rule-evidence").RuleEvidence> = {};
      for (const it of w.items) { const rp = new EvidenceRecorder(); const ls = it.srcs.map((x) => bySrc.get(x)!); const fp = [...shared(ls, isBedLine, undefined, rp, it.own), ...turn(ls, isBedLine, undefined, rp, it.own)]; merged = mergeEvidence(merged, fin(rp, fp)); }
      for (const code of Object.keys(whole)) for (const k of ["applicable", "evaluated", "insufficient", "failed", "passed"] as const) expect([seed, code, k, merged[code]?.[k]]).toEqual([seed, code, k, whole[code][k]]);
    }
  });
  it("dòng bắt đầu 23:00 kéo qua 02:00 hôm sau vẫn chồng lấn với người bệnh vào lúc 00:30 (ngày sau) dù ở cửa sổ khác", () => {
    const a = mkBed("R1-x", "A", "2026-03-01T22:00", "2026-03-02T06:00"), b = mkBed("R2-x", "B", "2026-03-02T00:30", "2026-03-02T09:00");
    const whole = shared([a, b], isBedLine);
    const w = planBedWindows([entryOf(a), entryOf(b)], () => 1, 2);
    const bySrc = new Map([a, b].map((l) => [l.line_id!, l]));
    const union = w.items.flatMap((it) => shared(it.srcs.map((s) => bySrc.get(s)!), isBedLine, undefined, undefined, it.own));
    expect(whole.length).toBeGreaterThan(0);
    expect(key(union)).toEqual(key(whole));
  });
  it("một ngày bắt đầu một mình vượt giới hạn → unsplittable (báo cáo, không bỏ qua im lặng)", () => {
    const ls = [1, 2, 3].map((i) => mkBed(`R${i}-x`, `P${i}`, "2026-03-01T08:00", "2026-03-01T20:00"));
    expect(planBedWindows(ls.map(entryOf), () => 1, 2).unsplittable).toMatch(/vượt giới hạn/);
  });
});

describe("planCross — giới hạn số dòng độc lập với dung lượng", () => {
  it("chia tất cả năm họ qua nhiều lượt khi file vượt 6000 dòng", () => {
    const index: CrossIndexEntry[] = Array.from({ length: 6001 }, (_, i) => ({
      r: String(i), p: "p" + i, b: "b" + i, d: "d" + i, e: ["e" + i], x: i < 3000 ? day(0) : i < 6000 ? day(1) : day(2),
    }));
    const { items, skipped } = planCross(index, () => 1);
    expect(skipped).toEqual([]);
    for (const family of ["interaction", "bedshared", "capacity", "exam", "limit"]) {
      const parts = items.filter(it => it.family === family);
      expect(parts.length).toBeGreaterThan(1);
      expect(parts.every(it => it.srcs.length <= 6000)).toBe(true);
      expect(parts.flatMap(it => it.srcs).sort()).toEqual(index.map(it => it.r).sort());
    }
  });

  it("giường, khoa và bàn khám quá lớn được chia theo ngày, giữ đủ dòng giao nhau", () => {
    const index: CrossIndexEntry[] = Array.from({ length: 6 }, (_, i) => ({
      r: String(i), b: "bed", bs: day(i), be: day(i + 1), d: "dept", s: day(i), n: 2, e: ["staff"], y: day(i),
    }));
    const { items, skipped } = planCross(index, () => 1, 1000, 3);
    expect(skipped).toEqual([]);
    expect(items.every(it => it.srcs.length <= 3)).toBe(true);
    for (const family of ["bedshared", "capacity", "exam"]) {
      const parts = items.filter(it => it.family === family);
      expect(new Set(parts.flatMap(it => it.srcs))).toEqual(new Set(index.map(it => it.r)));
    }
    expect(items.filter(it => it.family === "bedshared").some(it => it.own && it.srcs.includes("1") && it.srcs.includes("2"))).toBe(true);
  });

  it("không cắt ngang nhóm người bệnh/ngày hạn mức; ghi rõ chưa đánh giá thay vì gửi lô vượt giới hạn", () => {
    const index: CrossIndexEntry[] = Array.from({ length: 4 }, (_, i) => ({ r: String(i), p: "p", x: day(0) }));
    const { items, skipped } = planCross(index, () => 1, 1000, 3);
    expect(items).toEqual([]);
    expect(skipped.map(it => it.family)).toEqual(["interaction", "limit"]);
  });
});

describe("planCross — file > 6.000 dòng (kiểm lại #908): không mất dòng, không trùng, mỗi lượt ≤ giới hạn", () => {
  const N = 6500;
  // 6.500 dòng: 3.000 dòng giường trên 30 giường vật lý, 2.000 dòng công khám của 40 bác sĩ, 1.500 dòng thuốc của 300 người bệnh.
  const idx: CrossIndexEntry[] = [];
  for (let i = 0; i < 3000; i++) idx.push({ r: `b${i}`, b: `k1|h1|${String(i % 30).padStart(3, "0")}`, bs: day(i % 20), be: day(i % 20), d: `khoa${i % 5}`, s: day(i % 20), n: 1 });
  for (let i = 0; i < 2000; i++) idx.push({ r: `e${i}`, e: [`bs${i % 40}`], y: day(i % 10) });
  for (let i = 0; i < 1500; i++) idx.push({ r: `p${i}`, p: `bn${i % 300}` });
  it("giới hạn 6.000 dòng/lượt: mọi dòng thuộc đúng một lượt trong họ của nó (không mất, không cộng trùng)", () => {
    expect(idx.length).toBe(N);
    const { items, skipped } = planCross(idx, () => 10, 3_500_000, 6000);
    expect(skipped).toEqual([]);
    for (const it of items) expect(it.srcs.length).toBeLessThanOrEqual(6000);
    const count = (fam: string, r: string) => items.filter((it) => it.family === fam && it.srcs.includes(r)).length;
    for (let i = 0; i < 2000; i++) expect(count("exam", `e${i}`)).toBe(1);
    for (let i = 0; i < 1500; i++) expect(count("interaction", `p${i}`)).toBe(1);
    for (let i = 0; i < 3000; i++) { expect(count("bedshared", `b${i}`)).toBe(1); }
  });
  it("giới hạn nhỏ buộc chia lô: vẫn không mất dòng và nhóm bác sĩ/giường/người bệnh không bị tách đôi", () => {
    const { items, skipped } = planCross(idx, () => 10, 3_500_000, 700);
    for (const it of items) expect(it.srcs.length).toBeLessThanOrEqual(700);
    const lost = skipped.length;
    expect(lost).toBe(0);
    const where = (fam: string, r: string) => items.map((it, i) => (it.family === fam && it.srcs.includes(r) ? i : -1)).filter((i) => i >= 0);
    for (let i = 0; i < 1500; i++) { const a = where("interaction", `p${i}`), b = where("interaction", `p${i % 300}`); expect(a.length).toBe(1); expect(a).toEqual(b); }
    for (let i = 0; i < 2000; i++) { const a = where("exam", `e${i}`), b = where("exam", `e${i % 40}`); expect(a.length).toBe(1); expect(a).toEqual(b); }
  });
});
