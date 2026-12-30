import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import type { ReviewLine } from "./bhyt-review-engine";
import { parseReviewLines } from "./bhyt-review-engine";
import { isBed } from "./bhyt-inpatient-rules";
import { runSharedBedChecks } from "./bhyt-shared-bed";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { collapseExpandedRowFindings } from "./bhyt-expanded-rows";
import { detectBedFileKind, mergePeriodFindings, periodWall, toPeriodLines } from "./bhyt-bed-time-sources";
import { importRouteSource } from "./bhyt-import-route-source";

type Opt = Partial<ReviewLine> & { id: string; patient: string; yl: string; kq: string; tu?: string; den?: string; bed?: string; dept?: string; cost?: string };
const L = (o: Opt): ReviewLine => ({ case_ref: `LK-${o.patient}`, icd: null, patient_code: o.patient, department: o.dept ?? "Khoa A", item_code: "K03.NO1", item_name: "Giường", quantity: 1, unit_price: 100000, amount: null, order_date: o.yl.slice(0, 10), order_at: o.yl, result_at: o.kq, result_date: o.kq.slice(0, 10), bed_code: o.bed ?? "G1", benefit_rate: 100, pay_ratio: 100, unit_price_basis: "BH", line_id: o.id, cost_line_id: o.cost ?? o.id, period_from_at: o.tu ?? null, period_to_at: o.den ?? null, department_alt: [] } as ReviewLine);
/** Chạy cả hai nguồn như route import. */
const dual = (lines: ReviewLine[]) => {
  const primary = runSharedBedChecks(lines, isBed, undefined, new EvidenceRecorder());
  const period = runSharedBedChecks(toPeriodLines(lines), isBed, undefined, new EvidenceRecorder());
  return { primary, ...mergePeriodFindings(primary, period, lines) };
};

describe("periodWall", () => {
  it("ghép ngày+giờ; thiếu/sai thì null, không đoán giờ", () => {
    expect(periodWall("20260102", "0000")).toBe("2026-01-02 00:00");
    expect(periodWall("20260102", "2359")).toBe("2026-01-02 23:59");
    expect(periodWall("20260102", "0")).toBe("2026-01-02 00:00"); // ô số 0 của Excel
    expect(periodWall("20260102", "")).toBeNull(); expect(periodWall("", "0800")).toBeNull();
    expect(periodWall("20260230", "0800")).toBeNull(); expect(periodWall("20260102", "2460")).toBeNull();
  });
});

describe("nhận diện loại file", () => {
  it("XML3 chuẩn / có cột kỳ / đã tách ngày", () => {
    expect(detectBedFileKind([L({ id: "a", patient: "1", yl: "2026-01-02 08:00", kq: "2026-01-03 08:00" })])).toBe("XML3_STANDARD");
    expect(detectBedFileKind([L({ id: "a", patient: "1", yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: "2026-01-02 00:00", den: "2026-01-03 23:59" })])).toBe("PERIOD_COLUMNS_ONLY");
    expect(detectBedFileKind([L({ id: "a", patient: "1", yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: "2026-01-02 00:00", den: "2026-01-03 23:59", cost: "X" }), L({ id: "b", patient: "1", yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: "2026-01-02 00:00", den: "2026-01-03 23:59", cost: "X" })])).toBe("PROCESSED_EXPANDED");
  });
  it("parseReviewLines đọc TU_NGAY/TU_GIO/DEN_NGAY/DEN_GIO", () => {
    const p = parseReviewLines([["MA_LK", "MA_CP", "TU_NGAY", "TU_GIO", "DEN_NGAY", "DEN_GIO"], ["L1", "K03", "20260102", "0000", "20260106", "2359"], ["L2", "K03", "20260102", "", "20260106", "2359"]]);
    expect(p.lines[0]).toMatchObject({ period_from_at: "2026-01-02 00:00", period_to_at: "2026-01-06 23:59" });
    expect(p.lines[1].period_from_at).toBeNull(); // thiếu giờ → không đoán
  });
});

describe("đối chứng nguồn thời gian giường", () => {
  const A = { id: "A", patient: "A" }, B = { id: "B", patient: "B" };
  it("YL–KQ không chồng nhưng kỳ TU–DEN chồng ≥ 4 giờ → chỉ nguồn kỳ bắt, có nhãn, không đổi nguồn chuẩn", () => {
    const r = dual([L({ ...A, yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: "2026-01-02 00:00", den: "2026-01-04 23:59" }), L({ ...B, yl: "2026-01-03 08:00", kq: "2026-01-04 08:00", tu: "2026-01-02 00:00", den: "2026-01-04 23:59" })]);
    expect(r.primary).toHaveLength(0); expect(r.added).toBe(2); expect(r.drafts[0].description).toContain("Đối chứng theo kỳ");
  });
  it("nguồn chuẩn đã bắt → kỳ không thêm lần nữa (không cộng trùng)", () => {
    const r = dual([L({ ...A, yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: "2026-01-02 00:00", den: "2026-01-03 23:59" }), L({ ...B, yl: "2026-01-02 09:00", kq: "2026-01-03 09:00", tu: "2026-01-02 00:00", den: "2026-01-03 23:59" })]);
    expect(r.primary.length).toBeGreaterThan(0); expect(r.added).toBe(0); expect(r.drafts).toHaveLength(r.primary.length);
  });
  it("ngưỡng: trùng đúng 4 giờ KHÔNG bắt; 4 giờ 1 phút bắt; dưới 4 giờ không bắt", () => {
    const mk = (endA: string) => dual([L({ ...A, yl: "2026-01-02 00:00", kq: "2026-01-02 12:00", tu: "2026-01-02 00:00", den: endA }), L({ ...B, yl: "2026-01-02 12:00", kq: "2026-01-02 20:00", tu: "2026-01-02 08:00", den: "2026-01-02 20:00" })]);
    expect(mk("2026-01-02 12:00").drafts).toHaveLength(0); // chồng 08:00–12:00 = đúng 240 phút
    expect(mk("2026-01-02 12:01").drafts.length).toBeGreaterThan(0); // 241 phút
    expect(mk("2026-01-02 11:00").drafts).toHaveLength(0); // 180 phút
  });
  it("qua ngày: chồng chỉ ≥ 4 giờ ở một trong hai ngày vẫn bắt", () => {
    const r = dual([L({ ...A, yl: "2026-01-02 20:00", kq: "2026-01-03 10:00", tu: "2026-01-02 20:00", den: "2026-01-03 10:00" }), L({ ...B, yl: "2026-01-03 00:00", kq: "2026-01-03 09:00", tu: "2026-01-03 00:00", den: "2026-01-03 09:00" })]);
    expect(r.drafts.length).toBeGreaterThan(0);
  });
  it("chuyển khoa: cùng mã giường khác khoa → không ghép", () => {
    const r = dual([L({ ...A, dept: "Khoa A", yl: "2026-01-02 00:00", kq: "2026-01-03 00:00", tu: "2026-01-02 00:00", den: "2026-01-03 00:00" }), L({ ...B, dept: "Khoa B", yl: "2026-01-02 00:00", kq: "2026-01-03 00:00", tu: "2026-01-02 00:00", den: "2026-01-03 00:00" })]);
    expect(r.drafts).toHaveLength(0);
  });
  it("nhiều giường: giường khác nhau không ghép", () => {
    const r = dual([L({ ...A, bed: "G1", yl: "2026-01-02 00:00", kq: "2026-01-03 00:00", tu: "2026-01-02 00:00", den: "2026-01-03 00:00" }), L({ ...B, bed: "G2", yl: "2026-01-02 00:00", kq: "2026-01-03 00:00", tu: "2026-01-02 00:00", den: "2026-01-03 00:00" })]);
    expect(r.drafts).toHaveLength(0);
  });
  it("thiếu giờ của kỳ → không chạy đối chứng cho dòng đó (không đoán)", () => {
    const r = dual([L({ ...A, yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: null as never, den: null as never }), L({ ...B, yl: "2026-01-03 08:00", kq: "2026-01-04 08:00", tu: "2026-01-02 00:00", den: "2026-01-04 23:59" })]);
    expect(r.added).toBe(0);
  });
  it("dòng thống kê lặp (cùng ID_CP): đối chứng + #873 chỉ giữ một phát hiện cho mỗi chi phí", () => {
    const rowsA = [1, 2, 3].map((i) => L({ id: `A${i}`, cost: "CPA", patient: "A", yl: "2026-01-02 08:00", kq: "2026-01-03 08:00", tu: "2026-01-02 00:00", den: "2026-01-04 23:59" }));
    const rowsB = [1, 2].map((i) => L({ id: `B${i}`, cost: "CPB", patient: "B", yl: "2026-01-03 08:00", kq: "2026-01-04 08:00", tu: "2026-01-02 00:00", den: "2026-01-04 23:59" }));
    const lines = [...rowsA, ...rowsB]; const r = dual(lines);
    const c = collapseExpandedRowFindings(r.drafts, lines);
    expect(c.drafts).toHaveLength(2); // CPA và CPB, mỗi chi phí một phát hiện
  });
  it("route import nối nguồn kỳ và báo bed_time_sources", () => {
    const route = importRouteSource();
    for (const k of ["detectBedFileKind(bedLines)", "mergePeriodFindings(", "toPeriodLines(bedLines)", "bed_time_sources"]) expect(route).toContain(k);
  });
});
