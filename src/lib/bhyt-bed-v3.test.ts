import { describe, expect, it } from "vitest";
import { runInpatientChecks } from "./bhyt-inpatient-rules";
import { bedsAtDay, type BedRow } from "./bhyt-department-codes";

const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa A", icd: null, item_code: "B1", item_name: "Ngày giường bệnh", group_code: "15", quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-10", pay_ratio: 100, ordering_staff: null, performing_staff: null, ...o });
const run = (l: object[], ctx = {}) => runInpatientChecks(l as never, ctx as never);
const rules = (l: object[], ctx = {}) => run(l, ctx).map((f) => f.rule_code);

describe("BED_MULTI_DEPT_DAY_OVER — TT 39/2024 Điều 4c khoản 2", () => {
  it("2 khoa cùng ngày, mỗi khoa tính trọn 1 ngày → vượt; tiền nguy cơ = phần vượt ½(giá cao + giá thấp)", () => {
    const f = run([L({}), L({ department: "Khoa B", unit_price: 100000 })]).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
    expect(f).toHaveLength(2); // một finding cho mỗi dòng giường của ngày
    expect(f.map((x) => x.amount_at_risk)).toEqual([100000, 50000]); // thành tiền − ½ đơn giá từng khoa
    expect(f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0)).toBe(150000); // 300000 − ½(200000+100000)
  });
  it("mỗi khoa 0,5 ngày (hoặc tỷ lệ 50) → hợp lệ", () => {
    expect(rules([L({ quantity: 0.5 }), L({ department: "Khoa B", quantity: 0.5, unit_price: 100000 })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({ pay_ratio: 50 }), L({ department: "Khoa B", pay_ratio: 50, unit_price: 100000 })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
  });
  it("khoa thứ ba số lượng 0 (ba khoa: cao nhất & thấp nhất 0,5) → hợp lệ", () => {
    expect(rules([L({ quantity: 0.5, unit_price: 300000 }), L({ department: "Khoa B", quantity: 0, unit_price: 200000 }), L({ department: "Khoa C", quantity: 0.5, unit_price: 100000 })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
  });
  it("thiếu tỷ lệ/đơn giá, dòng nhiều ngày, một khoa, băng ca → không kết luận", () => {
    expect(rules([L({}), L({ department: "Khoa B", pay_ratio: null })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({}), L({ department: "Khoa B", unit_price: null })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({ quantity: 3 }), L({ department: "Khoa B" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    expect(rules([L({}), L({ order_date: "2026-12-11", department: "Khoa B" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER"); // khác ngày
    expect(rules([L({}), L({ department: "Khoa A", item_code: "B2" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER"); // cùng một khoa
    expect(rules([L({}), L({ department: "Khoa B", bed_code: "K001" })])).not.toContain("BED_MULTI_DEPT_DAY_OVER");
  });
});

describe("công suất giường theo kỳ hiệu lực", () => {
  const rows: BedRow[] = [{ dept: "a", beds: 1, from: null, to: "2026-12-10" }, { dept: "a", beds: 5, from: "2026-12-11", to: null }];
  it("bedsAtDay chọn dòng hiệu lực tại ngày; không có cấu hình → null", () => {
    expect(bedsAtDay(rows, "a", "2026-12-10")).toBe(1);
    expect(bedsAtDay(rows, "a", "2026-12-12")).toBe(5);
    expect(bedsAtDay(rows, "khoa b", "2026-12-12")).toBeNull();
    expect(bedsAtDay([{ dept: "x", beds: 2, from: "2027-01-01", to: null }], "x", "2026-12-01")).toBeNull();
  });
  it("2 người/1 giường vượt công suất ở kỳ cũ nhưng không vượt ở kỳ mới", () => {
    const two = (day: string) => [L({ order_date: day }), L({ order_date: day, case_ref: "LK2", patient_code: "BN2" })];
    const bedsAt = (d: string, day: string) => bedsAtDay(rows, d, day);
    expect(rules(two("2026-12-10"), { bedsAt })).toContain("BED_OVER_CAPACITY");
    expect(rules(two("2026-12-12"), { bedsAt })).not.toContain("BED_OVER_CAPACITY");
    // khoa chưa có cấu hình giường tại ngày đó → không kết luận
    expect(rules([L({ department: "Khoa Z" }), L({ department: "Khoa Z", case_ref: "LK2", patient_code: "BN2" })], { bedsAt })).not.toContain("BED_OVER_CAPACITY");
  });
});

describe("BED_MULTI_DEPT_DAY_OVER — ≥ 3 khoa: chỉ khoa nằm > 4 giờ được xét cao nhất/thấp nhất", () => {
  const T = (dept: string, price: number, from: string, to: string, extra = {}) => L({ department: dept, unit_price: price, quantity: 1, order_at: `2026-12-10T${from}`, result_at: `2026-12-10T${to}`, ...extra });
  const get = (ls: object[]) => run(ls).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
  const sum = (f: { amount_at_risk: number | null }[]) => f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0);
  it("biết giờ: khoa nằm ≤ 4 giờ bị loại khỏi cao nhất/thấp nhất → mức cho phép đúng, tiền nguy cơ chắc chắn", () => {
    // A 300k (06–12 = 6h), B 100k (12–14 = 2h, loại), C 200k (14–24 = 10h) → cho phép ½(300+200)=250k; đề nghị 3 dòng đầy đủ = 600k
    const f = get([T("A", 300000, "06:00", "12:00"), T("B", 100000, "12:00", "14:00"), T("C", 200000, "14:00", "23:59")]);
    expect(f).toHaveLength(3); expect(sum(f)).toBe(350000); expect(f.every((x) => x.risk_level === "MEDIUM" && (x.amount_at_risk ?? 0) > 0)).toBe(true); // tổng đúng theo luật; chia dòng theo tỷ lệ
  });
  it("thiếu giờ: không tính tiền khi mức vượt phụ thuộc khoa nào > 4 giờ (không đủ điều kiện xác định vi phạm chắc chắn)", () => {
    const f = get([L({ department: "A", unit_price: 300000 }), L({ department: "B", unit_price: 200000 }), L({ department: "C", unit_price: 100000 })]);
    // Chưa xác minh được khoa đủ giờ: giữ một cảnh báo cho ngày, không gán tiền về từng dòng.
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ amount_at_risk: null, risk_level: "LOW" });
    expect(f[0].description).toContain("thiếu giờ");
    // đề nghị 300k: vượt mức mặc định (200k) nhưng không vượt mức tối đa có thể (300k) → cần đối chiếu giờ, không tính tiền
    const g = get([L({ department: "A", unit_price: 300000, quantity: 1 }), L({ department: "B", unit_price: 100000, quantity: 0 }), L({ department: "C", unit_price: 100000, quantity: 0 })]);
    expect(g).toHaveLength(1);
    expect(g.every((x) => x.amount_at_risk === null)).toBe(true);
  });
  it("hợp các khoảng trùng theo giờ địa phương: 240 phút bị loại, 241 phút được xét", () => {
    const rows = (end: string) => [
      T("A", 300000, "00:00", "08:00"),
      T("B", 100000, "10:00:00+07:00", end, { quantity: 0.5 }),
      T("B", 100000, "08:00", "11:00", { quantity: 0.5 }),
      T("C", 200000, "12:30", "23:59"),
    ];
    expect(sum(get(rows("12:00:00+07:00")))).toBe(350000);
    expect(sum(get(rows("12:01:00+07:00").reverse()))).toBe(400000);
  });
  it("không coi dòng thiếu khoa là khoa thứ ba", () => {
    expect(get([L({ department: "A" }), L({ department: "B" }), L({ department: null })])).toEqual([]);
  });
  it("hai khoa: không cần điều kiện giờ", () => {
    expect(sum(get([L({ department: "A", unit_price: 300000 }), L({ department: "B", unit_price: 100000 })]))).toBe(200000);
  });
});

describe("BED_SURGICAL_PRICE_OVER_10_DAYS — TT 39/2024 Điều 4c khoản 3", () => {
  const S = (d: string) => L({ item_code: "PT1", item_name: "Phẫu thuật cắt túi mật", group_code: "8", order_date: d, quantity: 1, unit_price: 5000000, amount: 5000000, department: "Ngoại" });
  const B = (d: string, name = "Ngày giường bệnh Ngoại khoa loại 2", dept = "Ngoại") => L({ item_code: "B-NK2", item_name: name, order_date: d, department: dept, order_at: undefined });
  const has = (ls: object[]) => rules(ls).includes("BED_SURGICAL_PRICE_OVER_10_DAYS");
  it("giường ngoại khoa từ ngày mổ + 11 → cảnh báo (cả khi chuyển sang khoa nội); chưa tính tiền", () => {
    expect(has([S("2026-12-01"), B("2026-12-05"), B("2026-12-12")])).toBe(true);
    const f = run([S("2026-12-01"), B("2026-12-12", "Ngày giường bệnh Ngoại khoa loại 2", "Thận tiết niệu")]).filter((x) => x.rule_code === "BED_SURGICAL_PRICE_OVER_10_DAYS");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull(); expect(f[0].risk_level).toBe("LOW");
  });
  it("ưu tiên ngày thực hiện khi chỉ định trước mổ hai ngày", () => {
    const surgery = { ...S("2026-12-01"), exec_date: "2026-12-03" };
    expect(has([surgery, B("2026-12-12")])).toBe(false);
    expect(has([surgery, B("2026-12-14")])).toBe(true);
    expect(rules([surgery, B("2026-12-02")])).toContain("BED_SURGICAL_PRICE_BEFORE_SURGERY");
  });
  it("trong 10 ngày (kể cả ngày mổ + 10: cách đếm không chắc chắn) → không báo", () => {
    expect(has([S("2026-12-01"), B("2026-12-02"), B("2026-12-11")])).toBe(false);
  });
  it("giường nội khoa sau 10 ngày, hoặc không có dòng phẫu thuật (mổ ở cơ sở khác), hoặc phẫu thuật mới → không báo", () => {
    expect(has([S("2026-12-01"), B("2026-12-20", "Ngày giường bệnh Nội khoa loại 2")])).toBe(false);
    expect(has([B("2026-12-20")])).toBe(false);
    expect(has([S("2026-12-01"), S("2026-12-15"), B("2026-12-20")])).toBe(false);
  });
  it("thủ thuật (MA_NHOM 18) hoặc mã nhóm trống KHÔNG được coi là phẫu thuật", () => {
    const T = (g: string | undefined) => L({ item_code: "PT1", item_name: "Phẫu thuật nội soi cắt polyp", group_code: g, order_date: "2026-12-01", quantity: 1, unit_price: 1000000, amount: 1000000, department: "Ngoại" });
    expect(has([T("18"), B("2026-12-20")])).toBe(false);
    expect(has([T(undefined), B("2026-12-20")])).toBe(false);
    expect(has([T("8"), B("2026-12-20")])).toBe(true);
  });
});

describe("BED_SURGICAL_PRICE_BEFORE_SURGERY / NO_PROCEDURE — TT 39/2024 Điều 4c khoản 14, 3", () => {
  const S = (d: string, g = "8") => L({ item_code: "PT1", item_name: "Phẫu thuật cắt túi mật", group_code: g, order_date: d, quantity: 1, unit_price: 5000000, amount: 5000000, department: "Ngoại" });
  const B = (d: string) => L({ item_code: "B-NK2", item_name: "Ngày giường bệnh Ngoại khoa loại 2", group_code: "15", order_date: d, department: "Ngoại", order_at: undefined });
  it("giường ngoại khoa trước ngày mổ → báo (không tính tiền); đúng ngày mổ hoặc sau → không", () => {
    const f = run([S("2026-12-05"), B("2026-12-03"), B("2026-12-05"), B("2026-12-06")]).filter((x) => x.rule_code === "BED_SURGICAL_PRICE_BEFORE_SURGERY");
    expect(f).toHaveLength(1); expect(f[0].amount_at_risk).toBeNull();
    expect(rules([S("2026-12-05"), B("2026-12-05"), B("2026-12-06")])).not.toContain("BED_SURGICAL_PRICE_BEFORE_SURGERY");
  });
  it("thủ thuật (18) không được coi là phẫu thuật cho mốc trước mổ", () => {
    expect(rules([S("2026-12-05", "18"), B("2026-12-03")])).not.toContain("BED_SURGICAL_PRICE_BEFORE_SURGERY");
  });
  it("giường ngoại khoa không có phẫu thuật/thủ thuật (đã phân loại) → báo; có thủ thuật → không; không có mã nhóm → không kết luận", () => {
    expect(rules([B("2026-12-03"), L({ item_code: "X", item_name: "Xét nghiệm công thức máu", group_code: "1", order_date: "2026-12-03" })])).toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
    expect(rules([S("2026-12-03", "18"), B("2026-12-04")])).not.toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
    expect(rules([L({ item_code: "B", item_name: "Ngày giường bệnh Ngoại khoa loại 2", group_code: undefined, order_date: "2026-12-03", department: "Ngoại", order_at: undefined })])).not.toContain("BED_SURGICAL_PRICE_NO_PROCEDURE");
  });
});

describe("BED_MULTI_DEPT_DAY_OVER — qua guard + bằng chứng (3 khoa, đủ giờ)", () => {
  it("tiền theo từng dòng không bị guard xóa, tổng = phần vượt của ngày; bằng chứng hợp lệ", async () => {
    const { guardAmounts } = await import("./bhyt-amount-guard");
    const { EvidenceRecorder, validateEvidence } = await import("./bhyt-rule-evidence");
    const T = (id: string, dept: string, price: number, from: string, to: string) => L({ line_id: id, department: dept, unit_price: price, amount: price, quantity: 1, order_at: `2026-12-10T${from}`, result_at: `2026-12-10T${to}` });
    const ls = [T("1", "A", 300000, "00:00", "08:00"), T("2", "B", 100000, "08:00", "10:00"), T("3", "C", 200000, "10:00", "23:59")];
    const rec = new EvidenceRecorder();
    const f = runInpatientChecks(ls as never, {} as never, rec).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
    const g = guardAmounts(f, ls as never);
    expect(g.exceeded).toBe(0);
    // A 8h, B 2h (loại), C ~14h → cho phép ½(300+200)=250k; đề nghị 600k → vượt 350k
    expect(g.drafts.reduce((n, d) => n + (d.amount_at_risk ?? 0), 0)).toBe(350000);
    const ev = rec.finalize(f)["BED_MULTI_DEPT_DAY_OVER"];
    expect(ev.evaluated).toBe(3); expect(ev.failed).toBe(3);
    expect(validateEvidence(ev)).toBeNull();
  });
});

describe("BED_MULTI_DEPT_DAY_OVER — tổng phần vượt và phân bổ nhất quán (QĐ 3556 TYLE_TT_DV; TT 39/2024 Điều 4c khoản 2)", () => {
  const D = (id: string, dept: string, price: number, qty = 1, ratio = 100, extra = {}) => L({ line_id: id, department: dept, unit_price: price, amount: price * qty * (ratio / 100), quantity: qty, pay_ratio: ratio, ...extra });
  const H = (id: string, dept: string, price: number, from: string, to: string, extra = {}) => D(id, dept, price, 1, 100, { order_at: `2026-12-10T${from}`, result_at: `2026-12-10T${to}`, ...extra });
  const get = (ls: object[]) => run(ls).filter((x) => x.rule_code === "BED_MULTI_DEPT_DAY_OVER");
  const sum = (f: { amount_at_risk: number | null }[]) => f.reduce((n, x) => n + (x.amount_at_risk ?? 0), 0);
  const byId = (f: { line_id?: string | null; amount_at_risk: number | null }[]) => Object.fromEntries(f.map((x) => [x.line_id, x.amount_at_risk]));

  it("trùng định danh dòng trong khoa: không ghi nhận tiền một phần của ngày", () => {
    const f = get([D("1", "A", 200000), D("2", "B", 100000, 0.5), D("2", "B", 100000, 0.5)]);
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
  });
  it("hai khoa cùng giá 200k, số lượng 1 và 0,25 → tổng vượt = 250k − 200k = 50k (không phải 100k)", () => {
    const f = get([D("A", "A", 200000, 1), D("B", "B", 200000, 0.25)]);
    expect(sum(f)).toBe(50000);
    expect(f.every((x) => (x.amount_at_risk ?? 0) <= 200000)).toBe(true);
  });
  it("hai khoa giá và tỷ lệ khác nhau: A 300k ×1 (100%), B 100k ×1 (50%) → đề nghị 350k, tối đa 200k, vượt 150k", () => {
    expect(sum(get([D("A", "A", 300000, 1, 100), D("B", "B", 100000, 1, 50)]))).toBe(150000);
  });
  it("một khoa nhiều dòng giường: A hai dòng 200k×0,5, B 100k×1 → vượt 150k; phần của A chia đều cho hai dòng", () => {
    const f = get([D("A1", "A", 200000, 0.5), D("A2", "A", 200000, 0.5), D("B", "B", 100000, 1)]);
    expect(sum(f)).toBe(150000);
    expect(byId(f)).toEqual({ A1: 50000, A2: 50000, B: 50000 });
  });
  it("mốc 4 giờ: đúng 240 phút bị loại, 241 phút được xét (thành khoa thấp nhất)", () => {
    const base = (toB: string) => [H("A", "A", 300000, "00:00", "08:00"), H("B", "B", 100000, "08:00", toB), H("C", "C", 200000, "12:30", "23:59")];
    expect(sum(get(base("12:00")))).toBe(350000); // B = 240 phút → loại; tối đa ½(300+200)=250k; đề nghị 600k
    expect(sum(get(base("12:01")))).toBe(400000); // B = 241 phút → thấp nhất 100k; tối đa ½(300+100)=200k
  });
  it("thiếu giờ nằm từng khoa: chỉ tính phần chắc chắn; không đủ điều kiện → tiền null, một cảnh báo LOW", () => {
    const f = get([D("A", "A", 300000, 1), D("B", "B", 100000, 0), D("C", "C", 100000, 0)].map((l) => ({ ...l })));
    expect(f.every((x) => x.amount_at_risk === null)).toBe(true);
    expect(f).toHaveLength(1);
  });
  it("sai số làm tròn + đảo thứ tự dòng: tổng đúng, mỗi dòng ≤ thành tiền, kết quả theo line_id không đổi", () => {
    const ls = [H("1", "A", 100001, "00:00", "08:00"), H("2", "B", 100001, "08:00", "16:00"), H("3", "C", 100001, "16:00", "23:59")];
    const f1 = get(ls); const f2 = get([ls[2], ls[0], ls[1]]); const f3 = get([...ls].reverse());
    expect(sum(f1)).toBe(200002); // 300003 − ½(100001+100001)... = 200002
    expect(sum(f1)).toBe(sum(f2)); expect(byId(f1)).toEqual(byId(f2)); expect(byId(f1)).toEqual(byId(f3));
    expect(f1.every((x) => (x.amount_at_risk ?? 0) <= 100001)).toBe(true);
  });
  it("trùng mã giường nhưng khác khoa: không bị gộp (mỗi dòng một phát hiện)", () => {
    const f = get([D("A", "A", 200000), D("B", "B", 200000)]);
    expect(f).toHaveLength(2); expect(f.map((x) => x.item_code)).toEqual(["B1", "B1"]); expect(sum(f)).toBe(200000);
  });
  it("dữ liệu thiếu/mâu thuẫn: thiếu đơn giá, số lượng > 1, tỷ lệ thiếu → không kết luận", () => {
    expect(get([D("A", "A", 200000), { ...D("B", "B", 200000), unit_price: null }])).toHaveLength(0);
    expect(get([D("A", "A", 200000, 2), D("B", "B", 200000)])).toHaveLength(0);
    expect(get([D("A", "A", 200000), { ...D("B", "B", 200000), pay_ratio: null }])).toHaveLength(0);
  });
});

describe("Dữ liệu không nhất quán trong cùng lượt điều trị", () => {
  it("mã kết quả mâu thuẫn hoặc không hợp lệ không làm mất ngưỡng sàng lọc +1", () => {
    const row = (treat_result: string) => L({ admit_at: "2026-12-01T08:00", discharge_at: "2026-12-02T09:00", discharge_type: "1", treat_result });
    for (const pair of [["1", "5"], ["5", "1"], ["9", "9"]]) {
      expect(rules(pair.map(row))).not.toContain("BED_STATISTICAL_EXCESS");
      expect(rules([...pair.map(row), row("1")])).toContain("BED_STATISTICAL_EXCESS");
    }
  });
  it("ngày mổ không hợp lệ không tạo cảnh báo trước mổ hoặc quá 10 ngày", () => {
    const surgery = (order_date: string) => L({ group_code: "8", item_name: "Phẫu thuật cắt túi mật", order_date });
    const bed = L({ item_name: "Ngày giường bệnh Ngoại khoa", order_date: "2026-03-20" });
    const codes = rules([surgery("2026-03-01"), surgery("2026-02-30"), bed]);
    expect(codes).not.toContain("BED_SURGICAL_PRICE_OVER_10_DAYS");
    expect(rules([surgery("2026-13-01"), bed])).not.toContain("BED_SURGICAL_PRICE_BEFORE_SURGERY");
  });
});

describe("Công suất đồng thời theo khoa", () => {
  const row = (case_ref: string, start: string, end: string) => L({ case_ref, patient_code: case_ref, order_at: "2026-12-10T" + start, result_at: "2026-12-10T" + end });
  const check = (ls: object[], cap = 1) => run(ls, { bedsAt: () => cap }).filter(x => x.rule_code === "BED_OVER_CAPACITY");
  const a = row("A", "08:00", "12:00");
  it("trả giường đúng lúc nhận và các dòng trùng lượt không làm vượt công suất", () => {
    expect(check([a, a, row("B", "12:00", "18:00")])).toEqual([]);
  });
  it("trùng giờ chỉ cảnh báo đối chiếu, không trừ tiền", () => {
    expect(check([row("B", "11:59", "18:00"), a])).toMatchObject([{ risk_level: "MEDIUM", amount_at_risk: null }]);
  });
  it("thiếu giờ không khẳng định nằm đồng thời", () => {
    expect(check([a, L({case_ref: "B"})])).toMatchObject([{risk_level: "LOW", amount_at_risk: null}]);
  });
  it("không dùng số giường lẻ", () => {
    expect(check([a, row("B", "09:00", "13:00")], 1.5)).toEqual([]);
  });
});

it("cùng đợt nằm hai ngày, chỉ báo ngày còn hiệu lực một giường", () => {
  const ls = ["A", "B"].map(case_ref => L({ case_ref, patient_code: case_ref, quantity: 2,
    order_at: "2026-12-10T08:00", result_at: "2026-12-11T17:00" }));
  const f = run(ls, { bedsAt: (_dept: string, day: string) => day === "2026-12-10" ? 1 : 2 })
    .filter(x => x.rule_code === "BED_OVER_CAPACITY");
  expect(f).toHaveLength(1);
  expect(f[0].description).toContain("2026-12-10 (2 lượt/1 giường)");
  expect(f[0].description).not.toContain("2026-12-11");
});
