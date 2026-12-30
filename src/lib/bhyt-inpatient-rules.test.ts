import { describe, expect, it } from "vitest";
import { runInpatientChecks, INPATIENT_RULE_LABEL } from "./bhyt-inpatient-rules";
import { EvidenceRecorder, validateEvidence } from "./bhyt-rule-evidence";
import { caseGuide } from "./bhyt-explain";
import { readFileSync } from "node:fs";
import { importRouteSource } from "./bhyt-import-route-source";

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
  const ER = (o: object = {}) => bed({ department: "Khoa Hồi sức cấp cứu", admit_at: "2026-12-10T08:00", ...o });
  const withStay = (out?: string) => (out ? { admit_at: "2026-12-10T08:00", discharge_at: out } : { admit_at: "2026-12-10T08:00" });
  const evOf = (lines: object[], code: string) => { const R = new EvidenceRecorder(); const f = runInpatientChecks(lines as never, {} as never, R); const e = R.finalize(f)[code]; return { e, f: f.filter((x) => x.rule_code === code) }; };
  it("khám cùng ngày vào viện với giường cấp cứu: REVIEW không tiền, không dùng tên khoa làm bằng chứng đăng ký", () => {
    const { f, e } = evOf([exam({ ...withStay("2026-12-10T20:00") }), ER(withStay("2026-12-10T20:00"))], "EXAM_EMERGENCY_ADMIT");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].description).toContain("CẦN ĐỐI CHIẾU");
    expect(e).toMatchObject({ applicable: 1, evaluated: 1, failed: 1, passed: 0 });
    // Ghi tại "Khoa Khám bệnh" KHÔNG làm biến mất cảnh báo (tên khoa không phải bằng chứng đăng ký).
    expect(rules([exam({ department: "Khoa Khám bệnh", ...withStay("2026-12-10T20:00") }), ER(withStay("2026-12-10T20:00"))])).toContain("EXAM_EMERGENCY_ADMIT");
  });
  it("ngoại lệ ≤ 4 giờ theo tổng thời gian nằm: 239/240 PASS; 241 phút cần đối chiếu", () => {
    const at = (out: string) => rules([exam(withStay(out)), ER(withStay(out))]);
    expect(at("2026-12-10T11:59")).not.toContain("EXAM_EMERGENCY_ADMIT");
    expect(at("2026-12-10T12:00")).not.toContain("EXAM_EMERGENCY_ADMIT");
    expect(at("2026-12-10T12:01")).toContain("EXAM_EMERGENCY_ADMIT");
  });
  it("phân biệt thời gian cấp cứu thực tế với tổng thời gian nằm viện", () => {
    const stay = withStay("2026-12-11T08:00"); // nằm 24 giờ
    // khoa cấp cứu chỉ 3 giờ → ngoại lệ, PASS dù tổng > 4 giờ
    const short = ER({ ...stay, order_at: "2026-12-10T08:00", result_at: "2026-12-10T11:00" });
    expect(rules([exam(stay), short])).not.toContain("EXAM_EMERGENCY_ADMIT");
    // khoa cấp cứu 6 giờ → REVIEW, mô tả nêu thời gian khoa cấp cứu
    const long = ER({ ...stay, order_at: "2026-12-10T08:00", result_at: "2026-12-10T14:00" });
    const f = run([exam(stay), long]).filter((x) => x.rule_code === "EXAM_EMERGENCY_ADMIT");
    expect(f).toHaveLength(1); expect(f[0].description).toContain("thời gian khoa cấp cứu 360 phút");
    // tổng > 4 giờ và không có giờ riêng khoa cấp cứu → vẫn REVIEW (không suy cấp cứu ≤ 4 giờ), mô tả nói rõ chưa có giờ riêng
    const g = run([exam(stay), ER(stay)]).filter((x) => x.rule_code === "EXAM_EMERGENCY_ADMIT");
    expect(g[0].description).toContain("chưa có giờ riêng của khoa cấp cứu");
    // hai dòng khoa cấp cứu chồng giờ chỉ đếm một lần
    const o1 = ER({ ...stay, order_at: "2026-12-10T08:00", result_at: "2026-12-10T10:00" }), o2 = ER({ ...stay, order_at: "2026-12-10T09:00", result_at: "2026-12-10T11:30" });
    expect(rules([exam(stay), o1, o2])).not.toContain("EXAM_EMERGENCY_ADMIT"); // hợp 210 phút ≤ 240
  });
  it("thiếu giờ → insufficient, KHÔNG phát finding, KHÔNG PASS; thiếu ngày/ngoài phạm vi không tính applicable", () => {
    const { f, e } = evOf([exam(withStay()), ER(withStay())], "EXAM_EMERGENCY_ADMIT");
    expect(f).toHaveLength(0);
    expect(e).toMatchObject({ applicable: 1, evaluated: 0, insufficient: 1, failed: 0, passed: 0 });
    const out = evOf([exam({ order_date: "2026-12-12", ...withStay("2026-12-10T20:00") }), ER(withStay("2026-12-10T20:00"))], "EXAM_EMERGENCY_ADMIT");
    expect(out.e.applicable).toBe(0); expect(out.f).toHaveLength(0);
  });
  it("bất biến bộ đếm bằng chứng với mọi tổ hợp tiền khám (không failed > evaluated, applicable = evaluated + insufficient + reference_missing)", () => {
    const cases: object[][] = [
      [exam(withStay("2026-12-10T10:00")), ER(withStay("2026-12-10T10:00"))],
      [exam(withStay("2026-12-10T20:00")), ER(withStay("2026-12-10T20:00"))],
      [exam(withStay()), ER(withStay())],
      [exam({ department: null }), bed({ department: "Khoa Nội" })],
      [exam({ department: "Khoa Nội", order_date: "2026-12-11" }), bed({ department: "Khoa Nội", admit_at: "2026-12-10T08:00" })],
      [exam({ department: "Khoa Khám bệnh" }), bed({ department: "Khoa Nội" })],
    ];
    for (const lines of cases) {
      const R = new EvidenceRecorder(); const f = runInpatientChecks(lines as never, {} as never, R); const ev = R.finalize(f);
      for (const code of ["EXAM_EMERGENCY_ADMIT", "EXAM_IN_INPATIENT_WARD"]) expect(validateEvidence(ev[code]), code).toBeNull();
    }
  });
  it("công khám tại khoa nội trú hoặc sau giờ vào nội trú: CAO, tiền = THANH_TIEN_BH × MUC_HUONG; khám KKB trước giờ vào nội trú hợp lệ", () => {
    const kkb = new Set(["khoa khám bệnh"]);
    const ctx = { examDepartments: kkb };
    const ex = (o: object) => exam({ group_code: "13", visit_type: "03", amount_basis: "BH", amount: 40000, benefit_rate: 80, ...o });
    const b = bed({ visit_type: "03", admit_at: "2026-12-10T10:00", exec_department_raw: "K05", exec_department: "khoa nội" });
    const at = (raw: string, dept: string, t: string) => ({ exec_department_raw: raw, exec_department: dept, order_at: t });
    // khám tại Khoa Khám bệnh trước giờ vào nội trú → hợp lệ
    expect(rules([ex(at("K01", "khoa khám bệnh", "2026-12-10T08:00")), b], ctx)).not.toContain("EXAM_IN_INPATIENT_WARD");
    // khám tại khoa nội trú → CAO, tiền 32.000
    const w = run([ex(at("K05", "khoa nội", "2026-12-10T11:00")), b], ctx).filter((x) => x.rule_code === "EXAM_IN_INPATIENT_WARD");
    expect(w).toHaveLength(1); expect(w[0].risk_level).toBe("HIGH"); expect(w[0].amount_at_risk).toBe(32000);
    // khám tại KKB nhưng sau giờ vào nội trú → vẫn gắn cờ
    expect(rules([ex(at("K01", "khoa khám bệnh", "2026-12-10T11:00")), b], ctx)).toContain("EXAM_IN_INPATIENT_WARD");
    // NGAY_VAO_NOI_TRU được ưu tiên hơn NGAY_VAO
    expect(rules([ex(at("K01", "khoa khám bệnh", "2026-12-10T11:00")), { ...b, inpatient_admit_at: "2026-12-10T12:00" }], ctx)).not.toContain("EXAM_IN_INPATIENT_WARD");
    // chưa cấu hình Khoa Khám bệnh / thiếu MA_KHOA / thiếu giờ → không kết luận
    const ev = (lines: object[], c: object) => { const R = new EvidenceRecorder(); const f = runInpatientChecks(lines as never, c as never, R); return { f: f.filter((x) => x.rule_code === "EXAM_IN_INPATIENT_WARD"), e: R.finalize(f).EXAM_IN_INPATIENT_WARD }; };
    expect(ev([ex(at("K05", "khoa nội", "2026-12-10T11:00")), b], {}).e).toMatchObject({ reference_missing: 1 });
    expect(ev([ex(at("", "", "2026-12-10T11:00")), b], ctx).e).toMatchObject({ insufficient: 1 });
    expect(ev([ex({ ...at("K05", "khoa nội", "2026-12-10T11:00"), order_at: null }), b], ctx).f).toHaveLength(0);
    // hồ sơ ngoại trú (MA_LOAI_KCB 01) không xét
    expect(rules([ex({ ...at("K05", "khoa nội", "2026-12-10T11:00"), visit_type: "01" }), bed({ visit_type: "01", admit_at: "2026-12-10T10:00" })], ctx)).not.toContain("EXAM_IN_INPATIENT_WARD");
  });
  it("IX.3: khám ngoại trú tại K01 lúc 08:00, làm CLS, nhập nội trú K05 lúc 10:00 (MA_LOAI_KCB '01;03') → không gắn EXAM_IN_INPATIENT_WARD", () => {
    const kinds = "01;03";
    const lines = [
      exam({ group_code: "13", visit_type: kinds, exec_department_raw: "K01", exec_department: "khoa khám bệnh", order_at: "2026-12-10T08:00", amount_basis: "BH", benefit_rate: 80 }),
      L({ item_code: "23.0001.0001", item_name: "Định lượng Glucose", group_code: "1", visit_type: kinds, exec_department_raw: "K01", exec_department: "khoa khám bệnh", order_at: "2026-12-10T08:30" }),
      bed({ visit_type: kinds, admit_at: "2026-12-10T10:00", inpatient_admit_at: "2026-12-10T10:00", exec_department_raw: "K05", exec_department: "khoa nội" }),
    ];
    const R = new EvidenceRecorder(); const f = runInpatientChecks(lines as never, { examDepartments: new Set(["khoa khám bệnh"]) } as never, R);
    expect(f.map((x) => x.rule_code)).not.toContain("EXAM_IN_INPATIENT_WARD");
    expect(R.finalize(f).EXAM_IN_INPATIENT_WARD).toMatchObject({ evaluated: 1, passed: 1, failed: 0 });
  });
  it("không cộng trùng với cấp cứu: dòng đã gắn EXAM_EMERGENCY_ADMIT thì bỏ qua", () => {
    const both = [exam({ department: "Khoa Hồi sức cấp cứu", ...withStay("2026-12-10T20:00") }), ER(withStay("2026-12-10T20:00"))];
    expect(rules(both)).toEqual(["EXAM_EMERGENCY_ADMIT"]);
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
});

describe("tích hợp", () => {
  it("mọi quy tắc có hướng dẫn xử lý", () => { for (const k of Object.keys(INPATIENT_RULE_LABEL)) expect(caseGuide(k)).not.toBeNull(); });
  it("route gọi bộ quy tắc và nạp số giường", () => {
    const r = importRouteSource();
    expect(r).toContain("runInpatientChecks(normLines, { examDepartments: ctxData.examDepartments, bedsByDept, bedsAt");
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
