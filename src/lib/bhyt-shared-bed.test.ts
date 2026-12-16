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
  it("mốc trùng giữ đúng trên 4 giờ theo CV 644 (người duyệt chọn 15/12/2026): 240 phút không tính, 241 phút tính", () => {
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T19:59", result_at: "2026-12-10T23:59" })])).toEqual([]);
    expect(run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T19:58", result_at: "2026-12-10T23:59" })]).map((x) => x.case_ref).sort()).toEqual(["A", "B"]);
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

describe("shared bed input and split segment regression", () => {
  it.each(["2026-02-30T08:00", "2026-12-10T24:00", "2026-12-10T08:60"])("rejects invalid timestamp %s", order_at => {
    expect(run([B({ order_at }), B({ case_ref: "B", patient_code: "B" })])).toEqual([]);
  });
  it.each(["000", "unknown", "null", "-", "n/a"])("rejects placeholder patient identity %s", patient_code => {
    expect(run([B({ patient_code }), B({ case_ref: "B", patient_code: "B" })])).toEqual([]);
  });
  it("unions contiguous segments of another patient before applying four-hour cutoff", () => {
    const f = run([B({}), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T08:00", result_at: "2026-12-10T11:00" }), B({ case_ref: "B", patient_code: "B", order_at: "2026-12-10T11:00", result_at: "2026-12-10T14:00" })]);
    expect(f.find(x => x.case_ref === "A")?.description).toContain("ghép 2");
  });
});

describe("Giới hạn tiền ghép theo từng dòng XML", () => {
  const during = { result_at: "2026-12-12T00:00", quantity: 2 };
  const other = B({ ...during, case_ref: "B", patient_code: "B" });
  it.each([[0.5, 60000], [1.5, 180000], [2, 240000]])("hai ngày ghép, đề nghị %s ngày", (quantity, expected) => {
    const f = run([B({ ...during, quantity }), other]).find(x => x.case_ref === "A");
    expect(f?.amount_at_risk).toBe(expected);
  });
  it("không chọn tùy ý ngày ghép 2 hoặc 3 khi chỉ đề nghị một ngày", () => {
    const third = B({ case_ref: "C", patient_code: "C" });
    const f = run([B({ ...during, quantity: 1 }), other, third]).find(x => x.case_ref === "A");
    expect(f?.amount_at_risk).toBeNull();
    expect(f?.description).toContain("phân bổ số lượng");
  });
  it("đủ hai ngày khác tỷ lệ, cộng phần chênh 67% và 50%", () => {
    const third = B({ case_ref: "C", patient_code: "C" });
    expect(run([B(during), other, third]).find(x => x.case_ref === "A")?.amount_at_risk).toBe(280800);
  });
  it("đúng tỷ lệ 50% thì không báo dù thiếu giá", () => {
    expect(run([B({ pay_ratio: 50, unit_price: null }), other]).some(x => x.case_ref === "A")).toBe(false);
  });
});


describe("daily bed turnover calendar validation", () => {
  it.each([
    { order_at: "2026-02-30", result_at: "2026-03-02" },
    { order_at: "2026-03-02", result_at: "2026-02-30" },
    { order_at: "2026-02-29", result_at: "2026-03-01" },
  ])("does not count impossible dates: %j", (dates) => {
    const lines = Array.from({ length: 7 }, (_, i) => B({ ...dates, case_ref: `C${i}`, patient_code: `P${i}` }));
    const coverage = { considered: 0, missingPatient: 0, missingTime: 0, badQuantity: 0, assessed: 0 };
    expect(runBedDailyTurnoverChecks(lines as never, () => true, coverage)).toEqual([]);
    expect(coverage.missingTime).toBe(7);
    expect(coverage.assessed).toBe(0);
  });
  it("accepts a valid leap day", () => {
    const lines = Array.from({ length: 7 }, (_, i) => B({ order_at: "2028-02-29", result_at: "2028-02-29", case_ref: `C${i}`, patient_code: `P${i}` }));
    expect(runBedDailyTurnoverChecks(lines as never, () => true).map(x => x.order_date)).toEqual(["2028-02-29"]);
  });
});


describe("shared bed symmetric fragmentation", () => {
  const segment = (patient: string, from: string, to: string) => B({ case_ref: patient, patient_code: patient, order_at: `2026-12-10T${from}`, result_at: `2026-12-10T${to}`, quantity: 0.5 });
  it("detects both patients split into short contiguous rows without inventing monetary allocation", () => {
    const lines = [segment("A", "08:00", "11:00"), segment("A", "11:00", "14:00"), segment("B", "08:00", "11:00"), segment("B", "11:00", "14:00")];
    const f = run(lines);
    expect(f).toHaveLength(4);
    expect(f.every(x => x.amount_at_risk === null && x.description.includes("ghép 2"))).toBe(true);
    expect(run([...lines].reverse()).map(x => x.case_ref).sort()).toEqual(f.map(x => x.case_ref).sort());
  });
  it("does not bridge gaps or count exactly four hours", () => {
    expect(run([segment("A", "08:00", "11:00"), segment("A", "12:00", "15:00"), segment("B", "08:00", "11:00"), segment("B", "12:00", "15:00")])).toEqual([]);
    expect(run([segment("A", "08:00", "10:00"), segment("A", "10:00", "12:00"), segment("B", "08:00", "12:00")])).toEqual([]);
  });
  it("keeps ordinary unsplit payment calculation and does not flag rows outside shared interval", () => {
    const f = run([segment("A", "06:00", "08:00"), segment("A", "08:00", "14:00"), segment("B", "08:00", "14:00")]);
    expect(f.filter(x => x.case_ref === "A")).toHaveLength(1);
    expect(f.find(x => x.case_ref === "A")?.amount_at_risk).toBeNull();
    expect(f.find(x => x.case_ref === "B")?.amount_at_risk).toBe(60000);
  });
});
