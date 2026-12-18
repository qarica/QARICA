import { describe, expect, it } from "vitest";
import { parseXmlExtras, runXmlStandardChecks } from "./bhyt-xml-standard";
import { runDataQualityChecks } from "./bhyt-data-quality";
import { runDvktChecks } from "./bhyt-dvkt-rules";

// Bộ quy tắc QARICA v2.1 (kỳ 2027): 3 quy tắc mới theo QĐ 3556.

describe("XML_TOTAL_DRUG_VTYT_NOT_NULL — T_THUOC/T_VTYT ở XML1 phải để null (QĐ 3556)", () => {
  const hdr = ["MA_LK", "MA_BN", "T_THUOC", "T_VTYT"];
  const run = (rows: unknown[][], standard: "3556" | "3176" = "3556") => runXmlStandardChecks(parseXmlExtras([hdr, ...rows], 0), { standard }).filter((f) => f.rule_code === "XML_TOTAL_DRUG_VTYT_NOT_NULL");
  it("có giá trị (kể cả 0) → cảnh báo, không tính tiền; để trống → không", () => {
    const f = run([["A", "BN1", 120000, ""]]);
    expect(f).toHaveLength(1);
    expect(f[0].description).toContain("T_THUOC = 120000");
    expect(f[0].amount_at_risk ?? null).toBeNull();
    expect(run([["B", "BN2", "", 0]])).toHaveLength(1);
    expect(run([["C", "BN3", "", ""]])).toEqual([]);
  });
  it("chuẩn cũ 3176 không áp dụng quy tắc này", () => {
    expect(run([["A", "BN1", 120000, 5000]], "3176")).toEqual([]);
  });
});

describe("XML_OUTPATIENT_TO_INPATIENT_RATE — khám ngoại trú có CLS rồi nhập nội trú (QĐ 3556)", () => {
  const base = { case_ref: "LK1", patient_code: "BN1", department: null, icd: null, quantity: 1, unit_price: 100, amount: 100, ordering_staff: null, performing_staff: null };
  const exam = (o: object = {}) => ({ ...base, item_code: "K1", item_name: "Khám nội", group_code: "13", order_date: "2026-12-10", benefit_rate: 40, ...o });
  const lab = (o: object = {}) => ({ ...base, item_code: "X1", item_name: "Tổng phân tích tế bào máu", group_code: "1", order_date: "2026-12-10", benefit_rate: 40, ...o });
  const bed = (o: object = {}) => ({ ...base, item_code: "G1", item_name: "Ngày giường nội khoa", group_code: "15", order_date: "2026-12-11", benefit_rate: 40, ...o });
  const codes = (l: object[]) => runDataQualityChecks(l as never).filter((f) => f.rule_code === "XML_OUTPATIENT_TO_INPATIENT_RATE");
  it("MA_LOAI_KCB chỉ ghi một mã nội trú dù có phần ngoại trú trước ngày giường đầu tiên → cảnh báo", () => {
    const f = codes([exam({ visit_type: "03" }), lab({ visit_type: "03" }), bed({ visit_type: "03" })]);
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk ?? null).toBeNull();
  });
  it("ghi đủ 01;03 nhưng mọi dòng cùng mức hưởng ≤ 50% → cảnh báo; mức hưởng khác nhau hoặc > 50% → không", () => {
    expect(codes([exam({ visit_type: "01;03" }), bed({ visit_type: "01;03" })])).toHaveLength(1);
    expect(codes([exam({ visit_type: "01;03", benefit_rate: 100 }), bed({ visit_type: "01;03", benefit_rate: 40 })])).toEqual([]);
    expect(codes([exam({ visit_type: "01;03", benefit_rate: 80 }), bed({ visit_type: "01;03", benefit_rate: 80 })])).toEqual([]);
  });
  it("không có phần ngoại trú trước nội trú, không có giường hoặc thiếu MA_LOAI_KCB → không kết luận", () => {
    expect(codes([exam({ visit_type: "03", order_date: "2026-12-11" }), bed({ visit_type: "03" })])).toEqual([]);
    expect(codes([exam({ visit_type: "03" }), lab({ visit_type: "03" })])).toEqual([]);
    expect(codes([exam(), bed()])).toEqual([]);
  });
});

describe("DVKT_TRANSFER_CLS_CODE_FORMAT — mã chuyển gửi CLS (.K.) / nhận chuyển giao (.C.)", () => {
  const L = (code: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: code, item_name: "Xét nghiệm gửi ngoài", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10", ordering_staff: null, performing_staff: null, group_code: "1", ...o });
  const f = (code: string, o: object = {}) => runDvktChecks([L(code, o)] as never).filter((x) => x.rule_code === "DVKT_TRANSFER_CLS_CODE_FORMAT");
  it("đúng cấu trúc XX.YYYY.ZZZZ.K|C.WWWWW → không báo", () => {
    expect(f("23.0001.1234.K.79001")).toEqual([]);
    expect(f("03.3216.0399.C.01002")).toEqual([]);
  });
  it("sai cấu trúc (thiếu mã cơ sở, mã cơ sở 4 ký tự, nhóm số sai độ dài) → cảnh báo, không tính tiền", () => {
    for (const c of ["23.0001.1234.K.", "23.0001.1234.K.7900", "23.001.1234.C.79001"]) {
      const r = f(c);
      expect(r, c).toHaveLength(1);
      expect(r[0].amount_at_risk ?? null, c).toBeNull();
    }
  });
  it("mã không có hậu tố .K./.C. hoặc dòng thuốc/VTYT → không xét", () => {
    expect(f("23.0001.1234")).toEqual([]);
    expect(f("40.1.K.X", { group_code: "4" })).toEqual([]);
  });
});
