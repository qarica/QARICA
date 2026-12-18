import { describe, expect, it } from "vitest";
import { countDeathUnassessable, runDataQualityChecks, treatDaysRule, visitKind } from "./bhyt-data-quality";
import { countStaffSameTimeUnassessable, runAdminChecks } from "./bhyt-admin-rules";
import { countIntervalUnassessable, runIntervalChecks, type IntervalTopic } from "./bhyt-interval-rules";
import { runExamFeeChecks } from "./bhyt-exam-fee-rules";

// Dữ liệu tổng hợp (không phải người bệnh thật).
const base = { case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: "X", item_name: "Dịch vụ", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-10" };
const dq = (l: object[]) => runDataQualityChecks(l as never).map((f) => f.rule_code);

describe("MA_LOAI_KCB: một nơi phân loại", () => {
  it("chỉ phân loại mã có căn cứ; mã khác UNKNOWN; không có → MISSING; số 0 đầu được chuẩn hóa", () => {
    expect([visitKind("03"), visitKind("3"), visitKind(" 02 "), visitKind("1"), visitKind("09")]).toEqual(["INPATIENT", "INPATIENT", "OUTPATIENT", "EXAM", "INPATIENT_UNDER_4H"]);
    expect([visitKind("04"), visitKind("05"), visitKind("06"), visitKind("07"), visitKind("08")]).toEqual(["DAY_INPATIENT", "CHRONIC_VISIT", "TYT_STAY", "MEDICATION_ONLY", "CHRONIC_SERVICE"]);
    expect([visitKind("zz"), visitKind("zz2"), visitKind(null), visitKind(""), visitKind("01;03"), visitKind("03;03")]).toEqual(["UNKNOWN", "UNKNOWN", "MISSING", "MISSING", "MULTI", "INPATIENT"]);
  });
  it("QĐ 1804 PL01: mã 10–16 là loại khác (không suy số ngày); mã 17 không tồn tại", () => {
    for (const c of ["10", "11", "12", "13", "14", "15", "16"]) expect(visitKind(c)).toBe("OTHER_VISIT");
    expect(visitKind("17")).toBe("UNKNOWN");
  });
  it("treatDaysRule theo hai chuẩn dữ liệu", () => {
    expect([treatDaysRule("EXAM"), treatDaysRule("OUTPATIENT"), treatDaysRule("INPATIENT_UNDER_4H"), treatDaysRule("CHRONIC_VISIT"), treatDaysRule("OTHER_VISIT")]).toEqual(["ZERO", "SPAN", "ZERO", "OTHER", "NONE"]);
    expect([treatDaysRule("OUTPATIENT", "3556"), treatDaysRule("EXAM", "3556"), treatDaysRule("INPATIENT", "3556"), treatDaysRule("MEDICATION_ONLY", "3556")]).toEqual(["OTHER", "NONE", "SPAN", "OTHER"]);
  });
  it("QĐ 3556: ngoại trú 02 là số ngày có DVKT nên không so với khoảng ngày; loại 09 ghi > 0 bị cảnh báo", () => {
    const l = { ...base, admit_date: "2026-12-01", discharge_date: "2026-12-03", treat_days: 9 };
    const q = (o: object, std: "3176" | "3556") => runDataQualityChecks([{ ...l, ...o }] as never, { standard: std }).map((f) => f.rule_code);
    expect(q({ visit_type: "02" }, "3176")).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(q({ visit_type: "02" }, "3556")).not.toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(q({ visit_type: "03" }, "3556")).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(q({ visit_type: "09", treat_days: 2 }, "3556")).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(q({ visit_type: "01", treat_days: 2 }, "3176")).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(q({ visit_type: "01", treat_days: 2 }, "3556")).not.toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(q({ visit_type: "09", treat_days: 0 }, "3556")).not.toContain("DQ_TREAT_DAYS_MISMATCH");
  });
  it("DQ_TREAT_DAYS_MISMATCH: '3' như '03'; mã khác hoặc thiếu loại KCB không kết luận", () => {
    const l = { ...base, admit_date: "2026-12-01", discharge_date: "2026-12-03", treat_days: 9 };
    expect(dq([{ ...l, visit_type: "03" }])).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(dq([{ ...l, visit_type: "3" }])).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(dq([{ ...l, visit_type: "07" }])).toContain("DQ_TREAT_DAYS_MISMATCH"); // 07 chuẩn 3176 phải = 0
    // 05 = số ngày dùng thuốc, 08 = số ngày thực tế dùng DVKT → không đánh đồng với khoảng ngày vào–ra
    expect(dq([{ ...l, visit_type: "05" }])).not.toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(dq([{ ...l, visit_type: "08" }])).not.toContain("DQ_TREAT_DAYS_MISMATCH");
    // v2.1: nhiều mã (01;03) tính theo mã hình thức điều trị cuối của đợt (03)
    expect(dq([{ ...l, visit_type: "01;03" }])).toContain("DQ_TREAT_DAYS_MISMATCH");
    // 02, 04, 06 cùng công thức ra − vào + 1
    for (const t of ["02", "04", "06"]) expect(dq([{ ...l, visit_type: t }])).toContain("DQ_TREAT_DAYS_MISMATCH");
    expect(dq([l])).not.toContain("DQ_TREAT_DAYS_MISMATCH");
  });
  it("DQ_ZERO_TREAT_DAYS: loại 09 và mã không rõ không kết luận; thiếu ngày không kết luận", () => {
    const l = { ...base, admit_date: "2026-12-01", discharge_date: "2026-12-03", treat_days: 0 };
    expect(dq([{ ...l, visit_type: "03" }])).toContain("DQ_ZERO_TREAT_DAYS");
    for (const t of ["01", "05", "07", "08", "09"]) expect(dq([{ ...l, visit_type: t }])).not.toContain("DQ_ZERO_TREAT_DAYS");
    expect(dq([{ ...l, visit_type: "01;03" }])).toContain("DQ_ZERO_TREAT_DAYS"); // v2.1: tính theo mã cuối 03
    for (const t of ["02", "04", "06"]) expect(dq([{ ...l, visit_type: t }])).toContain("DQ_ZERO_TREAT_DAYS");
    expect(dq([l])).not.toContain("DQ_ZERO_TREAT_DAYS");
    expect(dq([{ ...l, visit_type: "03", admit_date: null }])).not.toContain("DQ_ZERO_TREAT_DAYS");
  });
});

describe("DQ_EXAM_AFTER_DEATH", () => {
  const death = { ...base, case_ref: "LKD", treat_result: "5", discharge_date: "2026-12-05", order_date: "2026-12-04" };
  const later = { ...base, case_ref: "LKL", order_date: "2026-12-09" };
  it("có kết quả tử vong + ngày ra viện, chi phí đợt khác sau đó → cảnh báo", () => {
    expect(dq([death, later])).toContain("DQ_EXAM_AFTER_DEATH");
  });
  it("thiếu ngày ra viện: không dùng ngày y lệnh thay thế, không kết luận, và được đếm là không đánh giá được", () => {
    const d = { ...death, discharge_date: null };
    expect(dq([d, later])).not.toContain("DQ_EXAM_AFTER_DEATH");
    expect(countDeathUnassessable([d, later] as never)).toBe(1);
  });
  it("thiếu mã người bệnh: không ghép liên hồ sơ", () => {
    expect(dq([{ ...death, patient_code: null }, { ...later, patient_code: null }])).not.toContain("DQ_EXAM_AFTER_DEATH");
  });
  it("đợt khác trước ngày ra viện → không cảnh báo", () => {
    expect(dq([death, { ...later, order_date: "2026-12-05" }])).not.toContain("DQ_EXAM_AFTER_DEATH");
  });
});

describe("ADMIN_OUTPATIENT_EXAM_ONLY", () => {
  const exam = { ...base, item_name: "Khám bệnh", visit_type: "02" };
  const run = (ls: object[]) => runAdminChecks(ls as never).map((f) => f.rule_code);
  it("chỉ có công khám → cảnh báo", () => expect(run([exam])).toContain("ADMIN_OUTPATIENT_EXAM_ONLY"));
  it("có dòng không tên (có thể là thuốc) → không kết luận", () => expect(run([exam, { ...base, item_code: "T1", item_name: null, visit_type: "02" }])).not.toContain("ADMIN_OUTPATIENT_EXAM_ONLY"));
  it("loại KCB khác/thiếu → không kết luận", () => {
    expect(run([{ ...exam, visit_type: "03" }])).not.toContain("ADMIN_OUTPATIENT_EXAM_ONLY");
    expect(run([{ ...exam, visit_type: null }])).not.toContain("ADMIN_OUTPATIENT_EXAM_ONLY");
  });
});

describe("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT: người bệnh khác nhau chỉ theo mã người bệnh", () => {
  const mk = (case_ref: string, patient_code: string | null) => ({ ...base, case_ref, patient_code, item_name: "Khám bệnh", performing_staff: "BS1", exec_at: "2026-12-10T08:00" });
  const run = (ls: object[]) => runAdminChecks(ls as never).map((f) => f.rule_code);
  it("hai người bệnh khác nhau cùng phút → cảnh báo", () => expect(run([mk("A", "P1"), mk("B", "P2")])).toContain("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"));
  it("hai MA_LK cùng một người bệnh → không cảnh báo", () => expect(run([mk("A", "P1"), mk("B", "P1")])).not.toContain("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT"));
  it("thiếu mã người bệnh → không cảnh báo, được đếm không đánh giá được", () => {
    const ls = [mk("A", null), mk("B", null)];
    expect(run(ls)).not.toContain("ADMIN_STAFF_SAME_TIME_MULTI_PATIENT");
    expect(countStaffSameTimeUnassessable(ls as never)).toBe(2);
  });
});

describe("EXAM_WITH_ENT_ENDOSCOPY: ngày thiếu không coi là cùng ngày", () => {
  const exam = { ...base, item_code: "K1", item_name: "Khám Tai Mũi Họng" };
  const endo = { ...base, item_code: "N1", item_name: "Nội soi tai mũi họng" };
  const run = (ls: object[]) => runExamFeeChecks(ls as never).map((f) => f.rule_code);
  it("cùng ngày → cảnh báo; khác ngày hoặc thiếu ngày → không", () => {
    expect(run([exam, endo])).toContain("EXAM_WITH_ENT_ENDOSCOPY");
    expect(run([exam, { ...endo, order_date: "2026-12-11" }])).not.toContain("EXAM_WITH_ENT_ENDOSCOPY");
    expect(run([{ ...exam, order_date: null }, { ...endo, order_date: null }])).not.toContain("EXAM_WITH_ENT_ENDOSCOPY");
  });
});

describe("INTERVAL_* động: khoảng cách giữa các đợt", () => {
  const topic: IntervalTopic = { code: "T1", name: "Chuyên đề thử", cost_codes: ["C1"], min_interval_days: 30 };
  const ln = (case_ref: string, patient_code: string | null, order_date: string | null) => ({ ...base, case_ref, patient_code, order_date, item_code: "C1" });
  const run = (ls: object[]) => runIntervalChecks(ls as never, [topic]);
  it("hai đợt cùng người cách 10 ngày → cảnh báo; đúng ngưỡng 30 và 29 ngày", () => {
    expect(run([ln("A", "P", "2026-01-01"), ln("B", "P", "2026-01-11")])).toHaveLength(1);
    expect(run([ln("A", "P", "2026-01-01"), ln("B", "P", "2026-01-30")])).toHaveLength(1); // 29 ngày < 30
    expect(run([ln("A", "P", "2026-01-01"), ln("B", "P", "2026-01-31")])).toHaveLength(0); // 30 ngày = ngưỡng
    expect(run([ln("A", "P", "2026-01-01"), ln("B", "P", "2026-02-15")])).toHaveLength(0);
  });
  it("khác người → không cảnh báo", () => expect(run([ln("A", "P1", "2026-01-01"), ln("B", "P2", "2026-01-05")])).toHaveLength(0));
  it("thiếu MA_BN → không ghép bằng MA_LK, không cảnh báo, được đếm không đánh giá được", () => {
    const ls = [ln("A", null, "2026-01-01"), ln("B", null, "2026-01-05")];
    expect(run(ls)).toHaveLength(0);
    expect(countIntervalUnassessable(ls as never, [topic])).toBe(2);
  });
  it("thiếu ngày y lệnh → không ghép", () => {
    const ls = [ln("A", "P", null), ln("B", "P", null)];
    expect(run(ls)).toHaveLength(0);
    expect(countIntervalUnassessable(ls as never, [topic])).toBe(2);
  });
  it("so với ngày CUỐI của đợt trước, không phải dòng đầu", () => {
    // Đợt A kéo dài 01→20/01; đợt B ngày 25/01 cách ngày cuối của A 5 ngày (<30) dù cách dòng đầu 24 ngày.
    expect(run([ln("A", "P", "2026-01-01"), ln("A", "P", "2026-01-20"), ln("B", "P", "2026-01-25")])).toHaveLength(1);
  });
  it("ngày có giờ không gây NaN", () => expect(run([ln("A", "P", "2026-01-01T08:00"), ln("B", "P", "2026-01-05T09:00")])).toHaveLength(1));
});
