import { describe, expect, it } from "vitest";
import { isoWeekday, parseClock, parseStaffRegistrationRows, parseTimeWindow, parseWeekdays, runStaffRegistrationChecks, type StaffRegistration } from "./bhyt-staff-registration";

// Dữ liệu TỔNG HỢP (không phải nhân sự thật).
const reg = (o: Partial<StaffRegistration> = {}): StaffRegistration => ({ staff_code: "NV001", license_number: "000001/XX-CCHN", his_dept_code: "K99", scope_code: "109", daily_from: "07:30", daily_to: "16:30", weekdays: [1, 2, 3, 4, 5, 6], valid_from: "2026-01-01", valid_to: null, ...o });
const L = (o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa giả", icd: null, item_code: "X", item_name: "Dịch vụ", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-09", order_at: "2026-12-09T09:00", performing_staff: "NV001", ordering_staff: null, ...o });
const run = (lines: object[], regs: StaffRegistration[], dept: string | null = "K99") => runStaffRegistrationChecks(lines as never, { registrations: regs, deptCodeOf: () => dept });
const rules = (lines: object[], regs: StaffRegistration[], dept: string | null = "K99") => run(lines, regs, dept).findings.map((f) => f.rule_code);

describe("đọc khung giờ/thứ", () => {
  it("0730-1630, T2…T7, CN", () => {
    expect(parseClock("0730")).toBe(450); expect(parseClock("07:30")).toBe(450); expect(parseClock("2560")).toBeNull();
    expect(parseTimeWindow("0730-1630")).toEqual({ from: 450, to: 990 }); expect(parseTimeWindow("abc")).toBeNull();
    expect(parseWeekdays("T2T3T4T5T6T7")).toEqual([1, 2, 3, 4, 5, 6]); expect(parseWeekdays("T2,CN")).toEqual([1, 7]); expect(parseWeekdays("")).toBeNull();
    expect(isoWeekday("2026-12-09")).toBe(3); // thứ tư
  });
});
describe("kiểm tra đăng ký KCB BHYT của người thực hiện", () => {
  it("đúng khoa, trong khung → không báo", () => { expect(rules([L()], [reg()])).toEqual([]); });
  it("không có trong danh sách → REVIEW; hết hiệu lực → báo; chưa hiệu lực → báo", () => {
    expect(rules([L({ performing_staff: "NV999" })], [reg()])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
    expect(rules([L({ order_date: "2025-12-09", order_at: "2025-12-09T09:00" })], [reg()])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
    expect(rules([L()], [reg({ valid_to: "2026-06-30" })])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
  });
  it("tra theo số CCHN khi mã nhân sự không khớp", () => { expect(rules([L({ performing_staff: "000001/XX-CCHN" })], [reg()])).toEqual([]); });
  it("sai khoa → REF_STAFF_REG_DEPT_MISMATCH; khoa không xác định → không kết luận", () => {
    expect(rules([L()], [reg()], "K03")).toContain("REF_STAFF_REG_DEPT_MISMATCH");
    const r = run([L()], [reg()], null);
    expect(r.findings).toEqual([]); expect(r.coverage.byReason.DEPT_UNRESOLVED).toBe(1);
  });
  it("ngoài giờ/ngoài thứ → báo mức thấp; thiếu giờ thực hiện → không kết luận", () => {
    expect(rules([L({ order_at: "2026-12-09T20:00" })], [reg()])).toContain("REF_STAFF_REG_TIME_OUTSIDE");
    expect(rules([L({ order_date: "2026-12-13", order_at: "2026-12-13T09:00" })], [reg()])).toContain("REF_STAFF_REG_TIME_OUTSIDE"); // chủ nhật
    const r = run([L({ order_at: null })], [reg()]);
    expect(r.findings).toEqual([]); expect(r.coverage.byReason.TIME_UNKNOWN).toBe(1);
  });
  it("hai đăng ký cùng khoa: chỉ cần một khung hợp lệ", () => {
    expect(rules([L({ order_at: "2026-12-09T20:00" })], [reg(), reg({ daily_from: "18:00", daily_to: "23:00" })])).toEqual([]);
  });
  it("chưa nạp danh sách → không kết luận và nêu rõ (không phải 'không đăng ký')", () => {
    const r = run([L()], []);
    expect(r.findings).toEqual([]); expect(r.coverage).toMatchObject({ considered: 1, assessed: 0, noRegistrationData: true });
  });
  it("thiếu ngày thực hiện → không kết luận; dòng không có người thực hiện không xét", () => {
    expect(run([L({ order_date: null, order_at: null })], [reg()]).coverage.byReason.SERVICE_DATE_MISSING).toBe(1);
    expect(run([L({ performing_staff: null })], [reg()]).coverage.considered).toBe(0);
  });
});
describe("đọc file danh sách nhân sự (chỉ mã định danh nghề nghiệp)", () => {
  it("lấy mã khoa, mã BHXH, CCHN, phạm vi, khung giờ, thứ, hiệu lực; không lấy họ tên", () => {
    const { items, skipped, headerFound } = parseStaffRegistrationRows([
      ["STT", "MA_KHOA", "TEN_KHOA", "MA_BHXH", "HO_TEN", "MACCHN", "PHAMVI_CMCB", "THOIGIAN_NGAY", "THOIGIAN_TUAN", "TU_NGAY"],
      [1, "K99", "Khoa giả", "NV001", "Nguyễn Văn Giả", "000001/XX-CCHN", "109", "0730-1630", "T2T3T4T5T6T7", "20210510"],
      [2, "", "x", "NV002", "Ai Đó", "", "", "", "", ""],
      [3, "K99", "Khoa giả", "NV003", "Ai Đó", "", "", "xx", "", ""],
    ]);
    expect(headerFound).toBe(true);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ staff_code: "NV001", his_dept_code: "K99", daily_from: "07:30", daily_to: "16:30", weekdays: [1, 2, 3, 4, 5, 6], valid_from: "2021-05-10" });
    expect(JSON.stringify(items)).not.toContain("Nguyễn");
    expect(skipped.map((s) => s.row)).toEqual([3, 4]);
    expect(parseStaffRegistrationRows([["a", "b"]]).headerFound).toBe(false);
  });
});
