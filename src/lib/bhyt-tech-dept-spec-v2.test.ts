import { describe, expect, it } from "vitest";
import { runChecks, type ReviewLine } from "./bhyt-review-engine";
import { normDeptCode, parseStaffDepts, runStaffRegistrationChecks, type StaffRegistration } from "./bhyt-staff-registration";
import { parsePractitionerIds, execDeptOf, tier1Amount } from "./bhyt-technique-dept";
import { deptCodeKey, translateDeptCode } from "./bhyt-department-codes";
import { runInpatientChecks, isBed } from "./bhyt-inpatient-rules";
import { runSharedBedChecks } from "./bhyt-shared-bed";
import { physicalBedKey } from "./bhyt-bed-code";

// Đặc tả "Bàn và kỹ thuật & pseudo-code đầy đủ (v2)", 18/12/2026. Dữ liệu tổng hợp, không có người bệnh/nhân sự thật.

describe("I. Hàm dùng chung", () => {
  it("norm_dept: chữ hoa, bỏ số 0 đầu từng đoạn (K03 → K3, 02.03 → 2.3)", () => {
    expect(normDeptCode("k03")).toBe("K3");
    expect(normDeptCode("K01")).toBe("K1");
    expect(normDeptCode("02.03")).toBe("2.3");
    expect(normDeptCode(" K10 ")).toBe("K10");
    expect(parseStaffDepts("K01;K03")).toEqual(["K1", "K3"]);
    expect(deptCodeKey("K01")).toBe(deptCodeKey("K1"));
  });
  it("parse_practitioner_ids: .HD./.CG. và GPHN.CCCD 12 số → đoạn đầu; còn lại giữ nguyên; nhiều người cách ';'", () => {
    expect(parsePractitionerIds("000123/HCM-GPHN.HD.79001")).toEqual(["000123/hcm-gphn"]);
    expect(parsePractitionerIds("G1.CG.12345")).toEqual(["g1"]);
    expect(parsePractitionerIds("G1.079123456789")).toEqual(["g1"]);
    expect(parsePractitionerIds("G1.0791234")).toEqual(["g1.0791234"]);
    expect(parsePractitionerIds("NV01; NV02")).toEqual(["nv01", "nv02"]);
  });
  it("get_exec_dept_xml3: khoa thực hiện lấy từ MA_KHOA của XML3, không lấy khoa XML1", () => {
    const l = { department: "khoa xml1", exec_department_raw: "K05", exec_department: "khoa noi" } as ReviewLine;
    expect(execDeptOf(l)).toEqual({ dept: "khoa noi", raw: "K05" });
    expect(execDeptOf({ ...l, exec_department_raw: null, exec_department: null })).toEqual({ dept: null, raw: null });
  });
  it("tiền tầng 1 = THANH_TIEN_BH × MUC_HUONG/100; thiếu cột BH hoặc mức hưởng thì không tính", () => {
    expect(tier1Amount({ amount: 100000, amount_basis: "BH", benefit_rate: 80 } as ReviewLine)).toBe(80000);
    expect(tier1Amount({ amount: 100000, amount_basis: "BV", benefit_rate: 80 } as ReviewLine)).toBeNull();
    expect(tier1Amount({ amount: 100000, amount_basis: "BH", benefit_rate: null } as ReviewLine)).toBeNull();
  });
});

const reg = (o: Partial<StaffRegistration> = {}): StaffRegistration => ({ staff_code: "NV1", license_number: null, his_dept_code: "K20", scope_code: null, daily_from: null, daily_to: null, weekdays: [], valid_from: "2026-01-01", valid_to: null, ...o });
const line = (o: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref: "LK1", patient_code: "BN1", department: "khoa kham benh", icd: null, item_code: "23.0001.0001", item_name: "Định lượng Glucose", quantity: 1, unit_price: 30000, amount: 30000, amount_basis: "BH", benefit_rate: 80, order_date: "2026-12-10", order_at: "2026-12-10T08:30", exec_date: "2026-12-10", exec_at: "2026-12-10T09:00", group_code: "1", performing_staff: "NV1", ordering_staff: "BS1", ...o } as ReviewLine);

describe("IX. Bốn kiểm thử bắt buộc", () => {
  it("IX.1: CLS chỉ định ở K01, HIS xuất XML3.MA_KHOA='K01' → không có TECHNIQUE_NOT_APPROVED_FOR_DEPT/REF_STAFF_REG_DEPT_MISMATCH có tiền; chỉ XML_DEPT_MAPPING_WARNING, tiền 0", () => {
    const l = line({ exec_department_raw: "K01", exec_department: "khoa kham benh" });
    const tech = runChecks([l], { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map([["23.0001.0001", new Set(["khoa xet nghiem"])]]), examDepartments: new Set(["khoa kham benh"]), staffDepartments: new Map([["nv1", new Set(["khoa xet nghiem"])]]) });
    const staff = runStaffRegistrationChecks([l], { registrations: [reg()], deptCodeOf: (x) => x.exec_department_raw ?? null, examDeptCodes: new Set(["K1"]), completeness: "FULL" }).findings;
    const all = [...tech, ...staff];
    expect(all.filter((f) => (f.rule_code === "TECHNIQUE_NOT_APPROVED_FOR_DEPT" || f.rule_code === "REF_STAFF_REG_DEPT_MISMATCH"))).toEqual([]);
    expect(all.length).toBeGreaterThan(0);
    for (const f of all) { expect(f.rule_code).toBe("XML_DEPT_MAPPING_WARNING"); expect(f.amount_at_risk).toBe(0); }
  });
  it("IX.2: thủ thuật làm tại K01, khai trong Mẫu 05 cho khoa 'K1' → norm_dept('K01') == 'K1', đạt", () => {
    expect(normDeptCode("K01")).toBe(normDeptCode("K1"));
    const codeToName = new Map([["k1", "khoa kham benh"]]);
    const dept = translateDeptCode("K01", codeToName);
    expect(dept).toBe("khoa kham benh");
    const l = line({ item_code: "02.0100.0001", item_name: "Thủ thuật", group_code: "18", exec_department_raw: "K01", exec_department: dept });
    const f = runChecks([l], { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map([["02.0100.0001", new Set(["khoa kham benh"])]]), examDepartments: new Set(["khoa kham benh"]) });
    expect(f.map((x) => x.rule_code)).not.toContain("TECHNIQUE_NOT_APPROVED_FOR_DEPT");
    expect(f.map((x) => x.rule_code)).not.toContain("XML_DEPT_MAPPING_WARNING");
  });
  it("IX.4: MA_GIUONG='H.4.020.K03', XML3.MA_KHOA='K05' → vượt giường và nằm ghép đếm ở K03; nhiều khoa/ngày vẫn tính theo K05", () => {
    const B = (id: string, o: Partial<ReviewLine> = {}): ReviewLine => ({ line_id: id, case_ref: "A", patient_code: "PA", department: "khoa noi", bed_code: "H.4.020", item_code: "BED", item_name: "Ngày giường bệnh", group_code: "15", icd: null, quantity: 1, unit_price: 200000, amount: 200000, order_date: "2026-12-10", order_at: "2026-12-10T00:00", result_at: "2026-12-10T23:00", pay_ratio: 100, benefit_rate: 80, ...o } as ReviewLine);
    // A nằm nhờ giường của K03 (khoa ngoai) dù khoa tính giá là K05 (khoa noi).
    const a = B("A1", { bed_code: "H.4.020.K03", bed_department: "khoa ngoai" });
    expect(physicalBedKey(a.bed_code, a.department, a.bed_department)).toBe(physicalBedKey("H.4.020", "khoa ngoai"));
    // Nằm ghép: A và B cùng giường vật lý H.4.020 của K03, cả hai tỷ lệ 100% → báo.
    const b = B("B1", { case_ref: "B", patient_code: "PB", department: "khoa ngoai", bed_department: "khoa ngoai" });
    expect(runSharedBedChecks([a, b], isBed).map((f) => f.rule_code)).toContain("BED_SHARED_UNDERPAID_RATIO");
    // Nếu không tách theo hậu tố MA_GIUONG (giường tính về K05) thì không cùng giường.
    expect(runSharedBedChecks([{ ...a, bed_department: "khoa noi" }, b], isBed).map((f) => f.rule_code)).not.toContain("BED_SHARED_UNDERPAID_RATIO");
    // Vượt số giường: K03 có 2 giường; A (nằm nhờ) + B + C ở K03 → 3 người → báo ở K03.
    const c = B("C1", { case_ref: "C", patient_code: "PC", department: "khoa ngoai", bed_code: "H.4.021", bed_department: "khoa ngoai" });
    const cap = { bedsByDept: new Map([["ngoai", 2], ["noi", 5]]) };
    const over = runInpatientChecks([a, b, c], cap as never).filter((f) => f.rule_code === "BED_OVER_CAPACITY");
    expect(over.length).toBeGreaterThan(0);
    expect(runInpatientChecks([{ ...a, bed_department: "khoa noi" }, b, c], cap as never).map((f) => f.rule_code)).not.toContain("BED_OVER_CAPACITY");
    // Nhiều khoa/ngày: hai dòng giường cùng ngày, cùng khoa tính giá K05, chỉ khác khoa đặt giường → KHÔNG tính là hai khoa.
    const a2 = B("A2", { bed_code: "H.4.030", bed_department: "khoa noi", order_at: "2026-12-10T12:00", result_at: "2026-12-10T23:00" });
    const a1 = { ...a, result_at: "2026-12-10T12:00" };
    expect(runInpatientChecks([a1, a2]).map((f) => f.rule_code)).not.toContain("BED_MULTI_DEPT_DAY_OVER");
    // Ngược lại hai khoa tính giá khác nhau trong ngày thì vẫn xét theo XML3.MA_KHOA.
    const a3 = { ...a2, department: "khoa ngoai", bed_department: "khoa ngoai" };
    expect(runInpatientChecks([a1, a3]).map((f) => f.rule_code)).toContain("BED_MULTI_DEPT_DAY_OVER");
  });
});

describe("III/V/VII người thực hiện theo Mẫu 02", () => {
  const run = (l: ReviewLine, regs: StaffRegistration[], examDeptCodes = new Set<string>()) => runStaffRegistrationChecks([l], { registrations: regs, deptCodeOf: (x) => x.exec_department_raw ?? null, examDeptCodes, completeness: "FULL" }).findings;
  it("khoa đăng ký K03 so với XML3.MA_KHOA K3 → khớp sau chuẩn hoá; nhiều khoa cách ';'", () => {
    expect(run(line({ group_code: "18", exec_department_raw: "K3" }), [reg({ his_dept_code: "K03" })])).toEqual([]);
    expect(run(line({ group_code: "18", exec_department_raw: "K20" }), [reg({ his_dept_code: "K03;K20" })])).toEqual([]);
    const f = run(line({ group_code: "18", exec_department_raw: "K05" }), [reg({ his_dept_code: "K03" })]);
    expect(f.map((x) => x.rule_code)).toEqual(["REF_STAFF_REG_DEPT_MISMATCH"]); expect(f[0].amount_at_risk).toBe(0);
  });
  it("mã chuyển gửi .K. không xét người thực hiện tại cơ sở", () => {
    expect(run(line({ item_code: "23.0001.0001.K.79001", exec_department_raw: "K05" }), [reg({ staff_code: "KHAC" })])).toEqual([]);
  });
  it("cấp cứu (MA_DOITUONG_KCB = 2) không xét khung giờ đăng ký", () => {
    const r = reg({ his_dept_code: "K20", daily_from: "07:30", daily_to: "16:30", weekdays: [1, 2, 3, 4, 5, 6, 7] });
    const night = line({ exec_department_raw: "K20", exec_at: "2026-12-10T22:00" });
    expect(run(night, [r]).map((x) => x.rule_code)).toContain("REF_STAFF_REG_TIME_OUTSIDE");
    expect(run({ ...night, kcb_object_code: "2" }, [r]).map((x) => x.rule_code)).not.toContain("REF_STAFF_REG_TIME_OUTSIDE");
  });
});
