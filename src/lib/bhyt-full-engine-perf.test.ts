import { describe, expect, it } from "vitest";
import { EvidenceRecorder, validateEvidence } from "./bhyt-rule-evidence";
import { runChecks, type ReviewLine, type ResolverContext } from "./bhyt-review-engine";
import { runExamFeeChecks } from "./bhyt-exam-fee-rules";
import { runAdminChecks } from "./bhyt-admin-rules";
import { runPtttCdhaChecks } from "./bhyt-pttt-cdha-rules";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { runDataQualityChecks } from "./bhyt-data-quality";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { runIntervalChecks } from "./bhyt-interval-rules";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { runSharedBedChecks } from "./bhyt-shared-bed";
import { isBed } from "./bhyt-inpatient-rules";
import { aggregateRisk } from "./bhyt-risk-aggregate";
import { maNhomKind } from "./bhyt-ma-nhom";

/** Dữ liệu GIẢ LẬP (không có người bệnh thật). Mỗi người bệnh 1 đợt, hỗn hợp khám/XN/thuốc/DVKT/giường để mọi engine có đối tượng. */
function synth(n: number): ReviewLine[] {
  const out: ReviewLine[] = []; let i = 0;
  while (out.length < n) {
    const c = `SYN${i}`; const p = `P${i % 9000}`; const d = `2026-03-${String(1 + (i % 27)).padStart(2, "0")}`;
    const base = { case_ref: c, patient_code: p, department: `KHOA ${i % 20}`, icd: i % 5 === 0 ? "J20" : "I10", order_date: d, gender: i % 2 ? "1" : "2" };
    const mk = (k: number, o: Partial<ReviewLine>) => out.push({ ...base, line_id: `${c}-${k}`, item_code: `X${i % 40}-${k}`, quantity: 1, unit_price: 100000, amount: 100000, ...o } as ReviewLine);
    mk(1, { item_name: "Khám nội", item_code: "K01", group_code: "13", pay_ratio: i % 3 === 0 ? 30 : 100 } as never);
    mk(2, { item_name: i % 7 === 0 ? "Procalcitonin" : "HbA1c", group_code: "1" } as never);
    mk(3, { item_name: "Tacrolimus 1mg", group_code: "4" } as never);
    mk(4, { item_name: "Nội soi dạ dày", group_code: "18" } as never);
    mk(5, { item_name: "Giường nội khoa", group_code: "15", bed_code: "H.1.001" } as never);
    i++;
  }
  return out.slice(0, n);
}
const ctx = (): ResolverContext => ({ priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() });
const tick = () => new Promise<void>((r) => setImmediate(r)); // nhường event loop giữa các engine để worker vitest còn gửi được cập nhật (CI chậm hơn máy cục bộ)
async function runAll(lines: ReviewLine[]) {
  const R = new EvidenceRecorder(); const t: Record<string, number> = {}; const peak = { rss: process.memoryUsage().rss, heap: process.memoryUsage().heapUsed }; const f: { rule_code: string; amount_at_risk: number | null; case_ref: string; item_code: string; line_id?: string | null; order_date?: string | null }[] = [];
  const tm = <T,>(k: string, fn: () => T) => { const s = performance.now(); const r = fn(); t[k] = Math.round(performance.now() - s); return r; };
  const add = async (k: string, fn: () => unknown[]) => { f.push(...(tm(k, fn) as never[])); const m = process.memoryUsage(); peak.rss = Math.max(peak.rss, m.rss); peak.heap = Math.max(peak.heap, m.heapUsed); await tick(); };
  await add("core", () => runChecks(lines, ctx(), R)); await add("exam", () => runExamFeeChecks(lines, R)); await add("admin", () => runAdminChecks(lines, R));
  await add("pttt", () => runPtttCdhaChecks(lines, R)); await add("inpatient", () => runInpatientChecks(lines, {}, R)); await add("dq", () => runDataQualityChecks(lines, {}, R));
  await add("ref", () => runReferenceChecks(lines, { items: [] }, R)); await add("dvkt", () => runDvktChecks(lines, R)); await add("labdrug", () => runLabDrugChecks(lines, R));
  await add("sharedbed", () => runSharedBedChecks(lines, isBed, undefined, R)); await add("interval", () => runIntervalChecks(lines, [] as never, R) as never);
  return { f, t, peak, ev: R.finalize(f as never) };
}
const sig = (f: { rule_code: string; case_ref: string; item_code: string; amount_at_risk: number | null }[]) => f.map((x) => `${x.case_ref}|${x.rule_code}|${x.item_code}|${x.amount_at_risk ?? "null"}`).sort();

describe("toàn bộ engine trên dữ liệu giả lập 10k/50k/100k", () => {
  for (const n of [10_000, 50_000, 100_000]) {
    it(`${n} dòng: bất biến bằng chứng, tiền hợp lệ, đảo thứ tự cho cùng kết quả`, async () => {
      const lines = synth(n); const m0 = process.memoryUsage().heapUsed; const s = performance.now();
      const a = await runAll(lines); const ms = Math.round(performance.now() - s);
      for (const [code, e] of Object.entries(a.ev)) expect(validateEvidence(e), code).toBeNull();
      for (const x of a.f) if (x.amount_at_risk != null) { expect(Number.isFinite(x.amount_at_risk)).toBe(true); expect(x.amount_at_risk).toBeGreaterThanOrEqual(0); }
      const agg = aggregateRisk(a.f as never);
      // Bất biến của aggregateRisk (không có trường `total`): sum_all = Σ by_rule.amount; lower_bound ≤ sum_all; độc lập + chồng lấn(sum) = sum_all; mọi tổng hữu hạn ≥ 0.
      const byRuleSum = Object.values(agg.by_rule).reduce((x, r) => x + r.amount, 0);
      expect(Object.values(agg).every((v) => typeof v !== "number" || (Number.isFinite(v) && v >= 0))).toBe(true);
      expect(Math.abs(agg.sum_all - byRuleSum)).toBeLessThan(1e-3);
      expect(agg.lower_bound).toBeLessThanOrEqual(agg.sum_all + 1e-6);
      expect(Math.abs(agg.independent_amount + agg.overlap_amount_sum - agg.sum_all)).toBeLessThan(1e-3);
      expect(agg.overlap_amount_max).toBeLessThanOrEqual(agg.overlap_amount_sum + 1e-6);
      expect(agg.undetermined).toBe(a.f.filter((x) => x.amount_at_risk === null || !(x.amount_at_risk > 0) && x.amount_at_risk !== 0).length);
      expect(agg.exact).toBe(agg.overlap_lines === 0 && agg.undetermined === 0);
      const rev = await runAll([...lines].reverse());
      expect(sig(rev.f)).toEqual(sig(a.f));
      const aggRev = aggregateRisk(rev.f as never);
      for (const k of ["sum_all", "lower_bound", "undetermined", "overlap_lines", "independent_amount", "overlap_amount_max", "overlap_amount_sum"] as const) expect(aggRev[k], k).toBe(agg[k]);
      expect(aggRev.by_rule).toEqual(agg.by_rule);
      console.log(`[perf-all] n=${n} findings=${a.f.length} total=${ms}ms peakRSS(đo giữa các engine)=${Math.round(a.peak.rss / 1048576)}MB peakHeap=${Math.round(a.peak.heap / 1048576)}MB heapΔ-sau-chạy=${Math.round((process.memoryUsage().heapUsed - m0) / 1048576)}MB per-engine=${JSON.stringify(a.t)}`);
    }, 600_000);
  }
});

describe("tiền nguy cơ với dữ liệu bẩn: không throw, không NaN/Infinity/số âm, thiếu dữ liệu → null", () => {
  const bad = [NaN, Infinity, -Infinity, -5, 0, null, undefined, 1e15, 0.1 + 0.2];
  it("mọi engine chịu được số lượng/đơn giá/thành tiền/tỷ lệ bất hợp lệ và ngày giờ hỏng", async () => {
    const lines: ReviewLine[] = []; let k = 0;
    // Mỗi nhóm có MA_NHOM đúng (PL3 QĐ 5937 qua bảng mặc định): XN=1, CĐHA=2, thuốc=4, VTYT=10, PTTT=8/18, khám=13, giường=15.
    const kinds: [string, string, string][] = [["Khám nội", "13", "EXAM"], ["Khám Tai mũi họng", "13", "EXAM"], ["Nội soi tai mũi họng", "18", "PROCEDURE"], ["Procalcitonin", "1", "LAB"], ["Chụp CT sọ não", "2", "IMAGING"],
      ["Tacrolimus 1mg", "4", "DRUG"], ["Kim luồn tĩnh mạch", "10", "SUPPLY"], ["Giường nội khoa", "15", "BED"], ["Truyền hóa chất", "18", "PROCEDURE"], ["Sinh thiết", "8", "PROCEDURE"]];
    for (const [nm, grp] of kinds) for (const q of bad) for (const u of bad) {
      lines.push({ case_ref: `B${k % 50}`, patient_code: k % 3 ? `P${k % 20}` : null, department: "K", icd: null, item_code: `${nm.slice(0, 3)}${k}`, item_name: nm, quantity: q as never, unit_price: u as never, amount: (k % 4 ? (q as number) * (u as number) : null) as never,
        order_date: k % 5 === 0 ? "2026-13-45" : k % 7 === 0 ? null : "2026-03-01", pay_ratio: bad[k % bad.length] as never, group_code: grp, line_id: `B-${k}`, visit_type: "3" } as never);
      k++;
    }
    expect(new Set(lines.map((l) => maNhomKind(l.group_code))).size).toBe(7); // đủ 7 nhóm: khám, thủ thuật/PT, XN, CĐHA, thuốc, VTYT, giường
    const r = await runAll(lines);
    for (const x of r.f) if (x.amount_at_risk != null) { expect(Number.isFinite(x.amount_at_risk), x.rule_code).toBe(true); expect(x.amount_at_risk, x.rule_code).toBeGreaterThanOrEqual(0); }
    for (const [code, e] of Object.entries(r.ev)) expect(validateEvidence(e), code).toBeNull();
  });
});

describe("engine interval với dữ liệu THỰC SỰ kích hoạt quy tắc (100k dòng, ~9.000 người bệnh nhiều đợt)", () => {
  it("có phát hiện, bằng chứng hợp lệ, đảo thứ tự cùng kết quả, thời gian hợp lý", async () => {
    const lines = synth(100_000);
    const topics = [{ code: "ZZ1", name: "Tái chỉ định sớm", cost_codes: ["X1-2", "X2-2", "X3-2", "X4-2", "X5-2", "X6-2"], min_interval_days: 30 }];
    const run = (ls: ReviewLine[]) => { const R = new EvidenceRecorder(); const t = performance.now(); const f = runIntervalChecks(ls, topics as never, R); return { f, ms: Math.round(performance.now() - t), ev: R.finalize(f as never) }; };
    const a = run(lines); await tick(); const b = run([...lines].reverse());
    console.log(`[perf-interval] n=100000 findings=${a.f.length} ${a.ms}ms (đảo: ${b.ms}ms)`);
    expect(a.f.length).toBeGreaterThan(0);
    for (const [code, e] of Object.entries(a.ev)) expect(validateEvidence(e), code).toBeNull();
    expect(sig(b.f as never)).toEqual(sig(a.f as never));
    expect(a.ms).toBeLessThan(30_000);
  }, 120_000);
});
