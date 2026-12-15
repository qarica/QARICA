import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runBedDailyTurnoverChecks, runSharedBedChecks } from "./bhyt-shared-bed";
import { isBed } from "./bhyt-inpatient-rules";
import { parseReviewLines } from "./bhyt-review-engine";
import { csvToRows } from "./xlsx-rows";

const B = (o: object) => ({ case_ref: "A", patient_code: "A", department: "Khoa Nội", item_code: "37.8B00.0001", item_name: "Ngày giường", bed_code: "H.1.001", quantity: 1, unit_price: 300000, benefit_rate: 80, pay_ratio: 100, order_at: "2026-12-10T00:00", result_at: "2026-12-10T23:59", ...o });
const run = (l: object[]) => runSharedBedChecks(l as never, () => true);

describe("CV 644 nằm ghép (PA1)", () => {
  it("ví dụ trong tài liệu: A, B ghép 2 → từ chối 120.000đ mỗi người; C trùng 3 giờ không tính", () => {
    const f = run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T20:00" }), B({ case_ref: "C", patient_code: "C", order_at: "2026-12-10T21:00", result_at: "2026-12-10T23:59" })]);
    expect(f.map((x) => `${x.case_ref}:${x.amount_at_risk}`).sort()).toEqual(["A:120000", "B:120000"]);
  });
  it("trùng ≤ 4 giờ, khác mã giường hoặc khác khoa thì không tính; đã đề nghị đúng 50% thì bỏ qua", () => {
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T20:00", result_at: "2026-12-10T23:59" })])).toEqual([]);
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", bed_code: "H.1.002" })])).toEqual([]);
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", department: "Khoa Ngoại" })])).toEqual([]);
    expect(run([B({ pay_ratio: 50 }), B({ case_ref: "B", patient_code: "B", pay_ratio: 50 })])).toEqual([]);
  });
  it("ghép 3 tính 33%; một người bị tách 2 dòng không đếm thành 2 người; SL_TINH không vượt số lượng đề nghị", () => {
    const three = run([B({}), B({ case_ref: "B", patient_code: "B" }), B({ case_ref: "C", patient_code: "C" })]);
    expect(three.find((x) => x.case_ref === "A")?.amount_at_risk).toBe(Math.round(300000 * 0.8 * 0.67));
    const split = run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T00:00", result_at: "2026-12-10T12:00" }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T12:00", result_at: "2026-12-10T23:59" })]);
    expect(split.find((x) => x.case_ref === "A")?.description).toContain("ghép 2");
    const multi = run([B({ order_at: "2026-12-10T10:00", result_at: "2026-12-12T10:00", quantity: 1 }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T10:00", result_at: "2026-12-12T10:00", quantity: 2 })]);
    expect(multi.find((x) => x.case_ref === "A")?.amount_at_risk).toBe(120000);
    expect(multi.find((x) => x.case_ref === "B")?.amount_at_risk).toBe(240000);
  });
  it("thiếu giờ y lệnh/kết quả hoặc băng ca K thì bỏ qua", () => {
    expect(run([B({ order_at: "2026-12-10", result_at: null }), B({ case_ref: "B", patient_code: "B" })])).toEqual([]);
    expect(run([B({ bed_code: "K001" }), B({ case_ref: "B", patient_code: "B", bed_code: "K001" })])).toEqual([]);
  });
});

describe("một mã giường > 6 lượt/ngày", () => {
  const mk = (n: number) => Array.from({ length: n }, (_, i) => B({ case_ref: `C${i}`, patient_code: `P${i}`, order_at: "2026-12-10T00:00", result_at: "2026-12-10T01:00" }));
  it("báo khi từ 7 người, không báo khi 6", () => {
    expect(runBedDailyTurnoverChecks(mk(7) as never, () => true).map((x) => x.rule_code)).toEqual(["BED_DAILY_TURNOVER_OVER_6"]);
    expect(runBedDailyTurnoverChecks(mk(6) as never, () => true)).toEqual([]);
  });
});

describe("đường đọc file → quy tắc giường, khoa chưa ánh xạ", () => {
  const header = "MA_LK,MA_BN,MA_KHOA,MA_BENH,MA_DICH_VU,TEN_DICH_VU,SO_LUONG,DON_GIA,THANH_TIEN,NGAY_YL,NGAY_KQ,MA_GIUONG,TYLE_TT_DV,MUC_HUONG,MA_NHOM";
  const row = (lk: string, bn: string, giuong: string, yl: string, kq: string, khoa = "K99") => `${lk},${bn},${khoa},I10,37.8B00.0001,Ngày giường bệnh nội khoa,1,300000,300000,${yl},${kq},${giuong},100,80,15`;
  const parse = (lines: string[]) => parseReviewLines(csvToRows([header, ...lines].join("\n"))).lines;
  it("ghép 2 người trong cùng khoa dù khoa là mã chưa ánh xạ", () => {
    const l = parse([row("A", "PA", "H001", "202610050800", "202610052000"), row("B", "PB", "H001", "202610050800", "202610052000")]);
    const f = runSharedBedChecks(l, isBed);
    expect(f.map((x) => `${x.case_ref}:${x.amount_at_risk}`).sort()).toEqual(["A:120000", "B:120000"]);
  });
  it("cùng mã giường ở hai khoa khác nhau không bị coi là ghép", () => {
    const l = parse([row("A", "PA", "H001", "202610050800", "202610052000", "K1"), row("B", "PB", "H001", "202610050800", "202610052000", "K2")]);
    expect(runSharedBedChecks(l, isBed)).toEqual([]);
  });
  it("trên 6 lượt/ngày một mã giường", () => {
    const l = parse(Array.from({ length: 7 }, (_, i) => row(`R${i}`, `P${i}`, "H002", "202610060700", "202610060800")));
    expect(runBedDailyTurnoverChecks(l, isBed).map((x) => x.rule_code)).toEqual(["BED_DAILY_TURNOVER_OVER_6"]);
  });
});

describe("đường nối import", () => {
  it("route gọi quy tắc giường với khoa đã ánh xạ hoặc mã khoa gốc", () => {
    const src = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(src).toContain("runSharedBedChecks(bedLines, isBed, bedCoverage, evidenceRec, ownDays ?? undefined)");
    expect(src).toContain("...bedDrafts");
  });
});


describe("Shared bed monetary input guards", () => {
  it.each([
    { pay_ratio: -1 }, { pay_ratio: 101 }, { pay_ratio: Infinity },
    { benefit_rate: -1 }, { benefit_rate: 101 }, { benefit_rate: Infinity },
    { unit_price: -1 }, { unit_price: Infinity }, { unit_price: NaN },
    { quantity: Infinity },
  ])("keeps overlap warning without invalid money: %j", (bad) => {
    const f = run([B(bad), B({ case_ref: "B", patient_code: "B" })]);
    expect(f.find(x => x.case_ref === "A")?.amount_at_risk).toBeNull();
    expect(f.find(x => x.case_ref === "B")?.amount_at_risk).toBe(120000);
  });
  it("does not emit infinite risk on overflow", () => {
    const f = run([B({ unit_price: Number.MAX_VALUE, quantity: 4, result_at: "2026-12-14T23:59" }), B({ case_ref: "B", patient_code: "B", quantity: 4, result_at: "2026-12-14T23:59" })]);
    expect(f.find(x => x.case_ref === "A")?.amount_at_risk).toBeNull();
  });
});


describe("Shared bed percentage and payment basis", () => {
  it("treats 1 as 1%, not 100%, for both rates", () => {
    const f = run([B({ pay_ratio: 1 }), B({ case_ref: "B", patient_code: "B", benefit_rate: 1 })]);
    expect(f.some(x => x.case_ref === "A")).toBe(false);
    expect(f.find(x => x.case_ref === "B")?.amount_at_risk).toBe(1500);
  });
  it.each([{ unit_price_basis: "BV" }, { pay_method: "2" }, { unit_price: Number.MAX_SAFE_INTEGER * 10 }])(
    "keeps warning but does not calculate an unsupported monetary amount: %j", (bad) => {
      const f = run([B(bad), B({ case_ref: "B", patient_code: "B" })]);
      expect(f.find(x => x.case_ref === "A")?.amount_at_risk).toBeNull();
      expect(f.find(x => x.case_ref === "B")?.amount_at_risk).toBe(120000);
    }
  );
});


describe("Shared bed calendar validation", () => {
  it.each(["2026-02-30", "2026-02-29", "2026-04-31"])("rejects normalized calendar day %s", (day) => {
    const a = B({ order_at: day + "T08:00", result_at: day + "T18:00" });
    const b = B({ ...a, case_ref: "B", patient_code: "B" });
    const coverage = { considered: 0, missingPatient: 0, missingTime: 0, badQuantity: 0, assessed: 0 };
    expect(runSharedBedChecks([a,b] as never, () => true, coverage)).toEqual([]);
    expect(coverage.missingTime).toBe(2);
    expect(coverage.assessed).toBe(0);
    const rows = Array.from({length: 7}, (_, i) => B({ ...a, case_ref: String(i), patient_code: String(i) }));
    expect(runBedDailyTurnoverChecks(rows as never, () => true)).toEqual([]);
  });
  it("rejects 24:00 rather than silently rolling into the next day", () => {
    const a = B({ order_at: "2026-12-09T24:00" });
    expect(run([a, B({case_ref: "B", patient_code: "B"})])).toEqual([]);
  });
});
