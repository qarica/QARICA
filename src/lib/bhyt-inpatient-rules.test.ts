import { describe, expect, it } from "vitest";
import { runInpatientChecks, INPATIENT_RULE_LABEL } from "./bhyt-inpatient-rules";
import { caseGuide } from "./bhyt-explain";
import { readFileSync } from "node:fs";

const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa Nội", icd: null, item_code: "X", item_name: "Dịch vụ", quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, ...o });
const bed = (o: object = {}) => L({ item_code: "37.8B00.0001", item_name: "Ngày giường bệnh nội khoa", group_code: "15", ...o });
const run = (l: object[], ctx = {}) => runInpatientChecks(l as never, ctx as never);
const rules = (l: object[], ctx = {}) => run(l, ctx).map((f) => f.rule_code);

describe("PL2 tiền giường", () => {
  const stay = { admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T10:00" };
  it("giường thống kê thừa", () => {
    expect(rules([bed({ ...stay, quantity: 3 })])).toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 2 })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 2, pay_ratio: 50 })])).not.toContain("BED_STATISTICAL_EXCESS");
  });
  it("giường thừa theo TT 39/2024 Điều 4c: ra − vào, chỉ +1 khi tử vong/nặng xin về/chuyển tuyến", () => {
    // vào 10/12, ra 11/12: ngày ra − ngày vào = 1; đề nghị 2 ngày.
    expect(rules([bed({ ...stay, quantity: 2, treat_result: "1", discharge_type: "1" })])).toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 2, discharge_type: "1" })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 2, treat_result: "5" })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 2, treat_result: "6" })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 2, treat_result: "2", discharge_type: "2" })])).not.toContain("BED_STATISTICAL_EXCESS");
    expect(rules([bed({ ...stay, quantity: 1, treat_result: "1" })])).not.toContain("BED_STATISTICAL_EXCESS");
    // cùng ngày vào/ra (4–24 giờ) vẫn được 1 ngày
    expect(rules([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T20:00", quantity: 1, treat_result: "1" })])).not.toContain("BED_STATISTICAL_EXCESS");
  });
  it("nằm viện ≤ 4 giờ có tiền giường; < 24 giờ chỉ 1 giường", () => {
    expect(rules([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T11:30" })])).toEqual(["BED_SHORT_STAY"]);
    const f = run([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T06:00", quantity: 2, pay_ratio: 100 })]);
    expect(f.map((x) => x.rule_code)).toContain("BED_SHORT_STAY");
    expect(f.find((x) => x.rule_code === "BED_SHORT_STAY")?.amount_at_risk).toBeNull();
    expect(rules([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T06:00", quantity: 1 })])).toEqual([]);
  });
  it("băng ca mã K tính nguyên giá", () => {
    const f = run([bed({ bed_code: "K001", pay_ratio: 100, amount_basis: "BH" })]);
    expect(f[0].rule_code).toBe("BED_FOLDING_FULL_PRICE");
    expect(f[0].amount_at_risk).toBe(100000);
    expect(run([bed({ bed_code: "K001", pay_ratio: 100 })])[0].amount_at_risk).toBeNull();
    expect(rules([bed({ bed_code: "K001", pay_ratio: 50 })])).toEqual([]);
    // Tỷ lệ giữa 50% và 100% cũng là đề nghị vượt (TT 39/2024 Điều 4c khoản 13).
    const p70 = run([bed({ bed_code: "K001", pay_ratio: 70, amount: 140000, amount_basis: "BH" })]);
    expect(p70.map((x) => x.rule_code)).toEqual(["BED_FOLDING_FULL_PRICE"]);
    expect(p70[0].amount_at_risk).toBe(40000);
    expect(rules([bed({ bed_code: "K001", pay_ratio: 40 })])).toEqual([]);
    expect(rules([bed({ bed_code: "H.4.001", pay_ratio: 100 })])).toEqual([]);
  });
  it("ngày giường nhiều hơn ngày có thuốc/DVKT", () => {
    const care = L({ item_code: "T1", item_name: "Thuốc", group_code: "4", order_date: "2026-12-10" });
    expect(rules([bed({ quantity: 3 }), care])).toContain("BED_NO_CARE_DAY");
    expect(rules([bed({ quantity: 1 }), care])).not.toContain("BED_NO_CARE_DAY");
  });
  it("ra viện trước 9 giờ vẫn tính giường ngày ra", () => {
    const lines = [bed({ order_date: "2026-12-11", admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T07:30" }), L({ item_code: "T1", group_code: "4", order_date: "2026-12-10" })];
    expect(rules(lines)).toContain("BED_EARLY_DISCHARGE");
  });
  it("vượt định mức giường đẻ thường / mổ lấy thai", () => {
    const de = L({ item_name: "Đỡ đẻ thường ngôi chỏm", item_code: "D1" });
    expect(rules([bed({ quantity: 4 }), de])).toContain("BED_DELIVERY_OVER_NORM");
    expect(rules([bed({ quantity: 3 }), de])).not.toContain("BED_DELIVERY_OVER_NORM");
    expect(rules([bed({ quantity: 6 }), L({ item_name: "Phẫu thuật lấy thai lần đầu", item_code: "D2" })])).not.toContain("BED_DELIVERY_OVER_NORM");
  });
  it("vượt số giường thực kê trong ngày → cần nằm ghép", () => {
    const ctx = { bedsByDept: new Map([["noi", 2]]) };
    const lines = ["A", "B", "C"].map((c) => bed({ case_ref: c }));
    const f = run(lines, ctx);
    expect(f.map((x) => x.rule_code)).toEqual(["BED_OVER_CAPACITY"]);
    expect(f[0].case_ref).toBe("C");
    expect(rules(["A", "B"].map((c) => bed({ case_ref: c })), ctx)).toEqual([]);
    expect(rules(["A", "B", "C"].map((c) => bed({ case_ref: c, pay_ratio: 50 })), ctx)).toEqual([]);
    expect(rules(lines)).toEqual([]);
  });
});

describe("PL1 tiền khám", () => {
  const exam = (o: object = {}) => L({ item_code: "K1", item_name: "Khám bệnh", ...o });
  it("khám cấp cứu cùng ngày vào viện với giường hồi sức", () => {
    const lines = [exam({ admit_at: "2026-12-10T08:00" }), bed({ department: "Khoa Hồi sức cấp cứu", admit_at: "2026-12-10T08:00" })];
    expect(rules(lines)).toContain("EXAM_EMERGENCY_ADMIT");
  });
  it("khám cấp cứu: không kết luận vi phạm, không tính tiền; ghi tại khoa khám bệnh thì không gắn cờ (TT 39/2024 Điều 4b khoản 1)", () => {
    const bedEr = bed({ department: "Khoa Hồi sức cấp cứu", admit_at: "2026-12-10T08:00" });
    const f = run([exam({ admit_at: "2026-12-10T08:00" }), bedEr]).filter((x) => x.rule_code === "EXAM_EMERGENCY_ADMIT");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("CẦN ĐỐI CHIẾU");
    expect(rules([exam({ admit_at: "2026-12-10T08:00", department: "Khoa Khám bệnh" }), bedEr])).not.toContain("EXAM_EMERGENCY_ADMIT");
  });
  it("ngoại lệ Điều 4c khoản 1(c): cấp cứu ≤ 240 phút được tính tiền khám; 241 phút vẫn cần đối chiếu; thiếu giờ ra → chưa đánh giá", () => {
    const er = (out: string) => bed({ department: "Khoa Hồi sức cấp cứu", admit_at: "2026-12-10T08:00", discharge_at: out });
    const at = (out: string) => rules([exam({ admit_at: "2026-12-10T08:00", discharge_at: out }), er(out)]);
    expect(at("2026-12-10T12:00")).not.toContain("EXAM_EMERGENCY_ADMIT");
    expect(at("2026-12-10T11:59")).not.toContain("EXAM_EMERGENCY_ADMIT");
    expect(at("2026-12-10T12:01")).toContain("EXAM_EMERGENCY_ADMIT");
    expect(rules([exam({ admit_at: "2026-12-10T08:00" }), bed({ department: "Khoa Hồi sức cấp cứu", admit_at: "2026-12-10T08:00" })])).toContain("EXAM_EMERGENCY_ADMIT");
  });
  it("ngoại lệ Điều 4b khoản 2: đã đăng ký khám tại khoa khám bệnh thì khám chuyên khoa ở khoa lâm sàng không bị gắn cờ", () => {
    const b = bed({ department: "Khoa Nội", admit_at: "2026-12-10T08:00" });
    expect(rules([exam({ department: "Khoa Nội", order_date: "2026-12-11" }), exam({ department: "Khoa Khám bệnh", order_date: "2026-12-10" }), b])).not.toContain("EXAM_IN_INPATIENT_WARD");
    expect(rules([exam({ department: "Khoa Nội", order_date: "2026-12-11" }), b])).toContain("EXAM_IN_INPATIENT_WARD");
  });
  it("khám tại khoa lâm sàng nội trú", () => {
    const lines = [exam({ department: "Khoa Nội", order_date: "2026-12-11" }), bed({ department: "Khoa Nội", admit_at: "2026-12-10T08:00" })];
    expect(rules(lines)).toContain("EXAM_IN_INPATIENT_WARD");
    expect(rules([exam({ department: "Khoa Khám bệnh" }), bed({ department: "Khoa Nội" })])).not.toContain("EXAM_IN_INPATIENT_WARD");
  });
  it("loại KCB nhận thuốc theo hẹn", () => {
    expect(rules([exam({ visit_type: "7" })])).toEqual(["EXAM_PICKUP_ONLY"]);
    expect(rules([exam({ visit_type: "1" })])).toEqual([]);
  });
  it("bác sĩ khám quá 65 lượt/ngày", () => {
    const lines = Array.from({ length: 67 }, (_, i) => exam({ case_ref: `C${i}`, patient_code: `P${i}`, ordering_staff: "BS1" }));
    const f = run(lines).filter(x => x.rule_code === "EXAM_OVER_CAPACITY");
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("67");
    const timed = lines.map((l, i) => ({ ...l, order_at: new Date(Date.UTC(2026, 11, 10, 1, i)).toISOString() }));
    const excess = run([...timed].reverse()).filter(x => x.rule_code === "EXAM_OVER_CAPACITY");
    expect(excess.map(x => x.case_ref)).toEqual(["C65", "C66"]);
    expect(excess.every(x => x.amount_at_risk === null)).toBe(true);
    expect(rules(lines.slice(0, 65))).toEqual([]);
  });
  it("ngoại trú ngay sau nội trú cùng nhóm bệnh", () => {
    const inp = bed({ case_ref: "N1", icd: "I10", admit_at: "2026-12-01T08:00", discharge_at: "2026-12-05T09:00" });
    const out = exam({ case_ref: "N2", icd: "I10.0", order_date: "2026-12-05" });
    expect(rules([inp, out])).toContain("EXAM_AFTER_INPATIENT");
    expect(rules([inp, exam({ case_ref: "N2", icd: "J00", order_date: "2026-12-05" })])).not.toContain("EXAM_AFTER_INPATIENT");
  });
  it("ĐTĐ/THA khám lại trong 3 tuần", () => {
    const a = exam({ case_ref: "V1", icd: "E11", order_date: "2026-12-01" });
    expect(rules([a, exam({ case_ref: "V2", icd: "E11.9", order_date: "2026-12-15" })])).toContain("EXAM_CHRONIC_UNDER_3W");
    expect(rules([a, exam({ case_ref: "V2", icd: "E11.9", order_date: "2027-01-05" })])).not.toContain("EXAM_CHRONIC_UNDER_3W");
  });
});

describe("tích hợp", () => {
  it("mọi quy tắc có hướng dẫn xử lý", () => { for (const k of Object.keys(INPATIENT_RULE_LABEL)) expect(caseGuide(k)).not.toBeNull(); });
  it("route gọi bộ quy tắc và nạp số giường", () => {
    const r = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(r).toContain("runInpatientChecks(normLines, { bedsByDept, bedsAt");
    expect(r).toContain("loadBedsByDept");
  });
});

describe("bed quantity and eligible department regression", () => {
  it("raw quantity remains visible at reduced payment ratio without monetary deduction", () => {
    const f = run([bed({ admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T10:00", quantity: 3, pay_ratio: 33 })]).find(x => x.rule_code === "BED_STATISTICAL_EXCESS");
    expect(f?.amount_at_risk).toBeNull();
    expect(f?.description).toContain("3 (không nhân tỷ lệ)");
  });
  it("excludes high-price department with only four hours before testing ceiling", () => {
    const rows = [bed({ department: "Khoa A", unit_price: 100000, pay_ratio: 100, order_at: "2026-12-10T00:00", result_at: "2026-12-10T09:00" }), bed({ department: "Khoa B", unit_price: 100000, pay_ratio: 100, order_at: "2026-12-10T09:00", result_at: "2026-12-10T18:00" }), bed({ department: "Khoa C", unit_price: 900000, pay_ratio: 0, order_at: "2026-12-10T18:00", result_at: "2026-12-10T22:00" })];
    const f = run(rows).filter(x => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
    expect(f.length).toBeGreaterThan(0);
    expect(f.reduce((n,x) => n + (x.amount_at_risk ?? 0), 0)).toBe(100000);
  });
});
