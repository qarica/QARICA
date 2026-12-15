import { describe, expect, it } from "vitest";
import { runDataQualityChecks, DATA_QUALITY_LABEL } from "./bhyt-data-quality";
import { parseReviewLines } from "./bhyt-review-engine";
import { caseGuide } from "./bhyt-explain";
import { readFileSync } from "node:fs";

const base = { case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: "X", item_name: "Dịch vụ", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", ordering_staff: null, performing_staff: null };
const rules = (l: object[]) => runDataQualityChecks(l as never).map((f) => f.rule_code);

describe("kiểm tra chất lượng dữ liệu XML", () => {
  it("kết quả có trước y lệnh (đến phút)", () => {
    expect(rules([{ ...base, order_at: "2026-12-10T10:00", result_at: "2026-12-10T09:30" }])).toEqual(["DQ_RESULT_BEFORE_ORDER"]);
    expect(rules([{ ...base, order_at: "2026-12-10T10:00", result_at: "2026-12-10T10:00" }])).toEqual([]);
  });
  it("chỉ có ngày thì không kết luận khi cùng ngày", () => {
    expect(rules([{ ...base, order_at: "2026-12-10", result_at: "2026-12-10" }])).toEqual([]);
    expect(rules([{ ...base, order_at: "2026-12-10", result_at: "2026-12-09" }])).toEqual(["DQ_RESULT_BEFORE_ORDER"]);
  });
  it("kết quả sau ra viện và y lệnh ngoài đợt", () => {
    const r = rules([{ ...base, order_at: "2026-12-12T08:00", result_at: "2026-12-12T09:00", admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T10:00" }]);
    expect(r).toContain("DQ_RESULT_AFTER_DISCHARGE");
    expect(r).toContain("DQ_ORDER_OUTSIDE_STAY");
  });
  it("ngày vào sau ngày ra", () => {
    expect(rules([{ ...base, admit_at: "2026-12-11T08:00", discharge_at: "2026-12-10T08:00" }])).toContain("DQ_ADMIT_AFTER_DISCHARGE");
  });
  it("CLS không có ngày kết quả chỉ khi file có cột kết quả", () => {
    const l1 = { ...base, group_code: "1", result_at: "2026-12-10T11:00", order_at: "2026-12-10T10:00" };
    const l2 = { ...base, item_code: "Y", group_code: "2" };
    expect(rules([l1, l2])).toEqual(["DQ_CLS_NO_RESULT_DATE"]);
    expect(rules([l2])).toEqual([]);
    expect(rules([l1, { ...base, item_code: "Z", group_code: "15" }])).toEqual([]);
  });
  it("giới tính sai mã", () => {
    expect(rules([{ ...base, gender: "4" }])).toEqual(["DQ_INVALID_GENDER"]);
    expect(rules([{ ...base, gender: "2" }, { ...base, case_ref: "LK2", gender: "Nam" }])).toEqual([]);
  });
  it("số ngày điều trị bằng 0 khi nằm từ 4 giờ trở lên", () => {
    const stay = { admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T13:00" };
    expect(rules([{ ...base, ...stay, treat_days: 0, visit_type: "03" }])).toEqual(["DQ_ZERO_TREAT_DAYS"]);
    expect(rules([{ ...base, admit_at: "2026-12-10T08:00", discharge_at: "2026-12-10T10:00", treat_days: 0, visit_type: "03" }])).toEqual([]);
    expect(rules([{ ...base, ...stay, treat_days: 1, visit_type: "03" }])).toEqual([]);
    // Thiếu MA_LOAI_KCB hoặc loại 01 (SO_NGAY_DTRI chuẩn = 0): không kết luận
    expect(rules([{ ...base, ...stay, treat_days: 0 }])).toEqual([]);
    expect(rules([{ ...base, ...stay, treat_days: 0, visit_type: "01" }])).toEqual([]);
    expect(rules([{ ...base, ...stay, treat_days: 0, visit_type: "09" }])).toEqual([]);
  });
  it("nội trú: số ngày điều trị lệch và y lệnh cuối xa ngày ra", () => {
    const st = { ...base, visit_type: "03", admit_at: "2026-12-01T08:00", discharge_at: "2026-12-05T08:00", order_at: "2026-12-02T09:00" };
    expect(rules([{ ...st, treat_days: 7 }])).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(rules([{ ...st, treat_days: 5 }])).not.toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(rules([{ ...st, treat_days: 3 }])).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(rules([{ ...st, treat_days: 0, visit_type: "01" }])).not.toContain("DQ_TREAT_DAYS_MISMATCH"); // 01: chuẩn 3176 = 0, không so với khoảng ngày
    const far = { ...st, treat_days: 12, discharge_at: "2026-12-12T08:00", order_at: "2026-12-02T09:00" };
    expect(rules([far])).toContain("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE");
    expect(rules([far, { ...far, item_code: "Q", order_at: "2026-12-10T09:00" }])).not.toContain("DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE");
  });
  it("khám sau tử vong, tính theo mã người bệnh, mỗi ca một cảnh báo", () => {
    const dead = { ...base, case_ref: "LK1", treat_result: "5", discharge_at: "2026-12-10T09:00" };
    const later = { ...base, case_ref: "LK2", order_at: "2026-12-15T09:00", order_date: "2026-12-15", amount: 50 };
    const out = runDataQualityChecks([dead, later, { ...later, item_code: "Y" }, { ...base, case_ref: "LK3", patient_code: "BN2", order_date: "2026-12-20" }] as never);
    expect(out.map((f) => f.rule_code)).toEqual(["DQ_EXAM_AFTER_DEATH"]);
    expect(out[0].case_ref).toBe("LK2");
    expect(out[0].amount_at_risk).toBeNull();
  });
  it("bất thường thời gian và thiếu NGAY_KQ chỉ là cảnh báo không tiền", () => {
    const out = runDataQualityChecks([
      { ...base, order_at: "2026-12-12T08:00", result_at: "2026-12-12T07:00", admit_at: "2026-12-10T08:00", discharge_at: "2026-12-11T10:00" },
      { ...base, item_code: "Y", group_code: "1" },
    ] as never);
    expect(out.map(f => f.rule_code)).toEqual(expect.arrayContaining(["DQ_RESULT_BEFORE_ORDER", "DQ_RESULT_AFTER_DISCHARGE", "DQ_ORDER_OUTSIDE_STAY", "DQ_CLS_NO_RESULT_DATE"]));
    expect(out.every(f => f.amount_at_risk === null)).toBe(true);
  });
  it("mọi mã quy tắc đều có nhãn và hướng dẫn xử lý", () => {
    for (const k of Object.keys(DATA_QUALITY_LABEL)) expect(caseGuide(k)).not.toBeNull();
  });
  it("đọc file có cột XML rồi chạy được từ đầu đến cuối", () => {
    const rows = [["Mã LK", "Mã BN", "Mã dịch vụ", "Giới tính", "Ngày vào", "Ngày ra", "Số ngày ĐTRI", "Ngày y lệnh", "Ngày KQ", "Mã loại KCB"],
      ["LK1", "BN1", "22.0001", "5", "202612100800", "202612101300", 0, "202612101000", "202612100930", "03"]];
    const p = parseReviewLines(rows);
    const r = rules(p.lines);
    expect(r).toEqual(expect.arrayContaining(["DQ_RESULT_BEFORE_ORDER", "DQ_INVALID_GENDER", "DQ_ZERO_TREAT_DAYS"]));
  });
  it("route gọi bộ kiểm tra này", () => {
    expect(readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8")).toContain("runDataQualityChecks(normLines, {");
  });
});
