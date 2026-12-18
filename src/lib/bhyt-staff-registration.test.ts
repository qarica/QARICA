import { describe, expect, it } from "vitest";
import { isoWeekday, parseClock, parseRegKind, parseStaffRegistrationRows, parseTimeWindow, parseWeekdays, runStaffRegistrationChecks, type StaffRegistration } from "./bhyt-staff-registration";

// Dữ liệu TỔNG HỢP (không phải nhân sự thật).
const reg = (o: Partial<StaffRegistration> = {}): StaffRegistration => ({ staff_code: "NV001", license_number: "000001/XX-CCHN", his_dept_code: "K99", scope_code: "109", daily_from: "07:30", daily_to: "16:30", weekdays: [1, 2, 3, 4, 5, 6], valid_from: "2026-01-01", valid_to: null, ...o });
const L = (o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "Khoa giả", icd: null, item_code: "X", item_name: "Dịch vụ", quantity: 1, unit_price: 100, amount: 100, order_date: "2026-12-09", order_at: "2026-12-09T09:00", exec_date: "2026-12-09", exec_at: "2026-12-09T09:00", performing_staff: "NV001", ordering_staff: null, ...o });
const run = (lines: object[], regs: StaffRegistration[], dept: string | null = "K99", completeness: "FULL" | "PARTIAL" | "UNKNOWN" = "FULL") => runStaffRegistrationChecks(lines as never, { registrations: regs, deptCodeOf: () => dept, completeness });
const rules = (lines: object[], regs: StaffRegistration[], dept: string | null = "K99", completeness: "FULL" | "PARTIAL" | "UNKNOWN" = "FULL") => run(lines, regs, dept, completeness).findings.map((f) => f.rule_code);

describe("đọc khung giờ/thứ", () => {
  it("0730-1630, T2…T7, CN", () => {
    expect(parseClock("0730")).toBe(450); expect(parseClock("07:30")).toBe(450); expect(parseClock("2560")).toBeNull();
    expect(parseTimeWindow("0730-1630")).toEqual({ from: 450, to: 990 }); expect(parseTimeWindow("abc")).toBeNull();
    expect(parseWeekdays("T2T3T4T5T6T7")).toEqual([1, 2, 3, 4, 5, 6]); expect(parseWeekdays("T2,CN")).toEqual([1, 7]); expect(parseWeekdays("")).toBeNull();
    expect(isoWeekday("2026-12-09")).toBe(3); // thứ tư
  });
});
describe("kiểm tra đăng ký KCB BHYT của người thực hiện", () => {
  it("đúng khoa, trong khung theo giờ THỰC HIỆN → không báo", () => { expect(rules([L()], [reg()])).toEqual([]); });
  it("danh sách ĐẦY ĐỦ: không có trong danh sách / hết hiệu lực / chưa hiệu lực → báo", () => {
    expect(rules([L()], [reg({ staff_code: "NV999", license_number: null })])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
    expect(rules([L()], [reg({ valid_to: "2026-06-30" })])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
    expect(rules([L()], [reg({ valid_from: "2027-01-01" })])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
  });
  it("danh sách CHƯA ĐẦY ĐỦ (PARTIAL/UNKNOWN): thiếu tên ≠ chưa đăng ký → không báo, ghi LIST_INCOMPLETE; sai khoa/ngoài giờ vẫn xét vì người đó có trong danh sách", () => {
    for (const c of ["PARTIAL", "UNKNOWN"] as const) {
      const r = run([L()], [reg({ staff_code: "NV999", license_number: null })], "K99", c);
      expect(r.findings).toEqual([]); expect(r.coverage.byReason.LIST_INCOMPLETE).toBe(1);
    }
    expect(rules([L()], [reg({ his_dept_code: "K01" })], "K99", "PARTIAL")).toContain("REF_STAFF_REG_DEPT_MISMATCH");
    expect(rules([L({ exec_at: "2026-12-09T20:00" })], [reg()], "K99", "PARTIAL")).toContain("REF_STAFF_REG_TIME_OUTSIDE");
  });
  it("sai khoa → REF_STAFF_REG_DEPT_MISMATCH (danh sách đủ); khoa không xác định → không kết luận", () => {
    expect(rules([L()], [reg({ his_dept_code: "K01" })])).toContain("REF_STAFF_REG_DEPT_MISMATCH");
    const r = run([L()], [reg()], null); expect(r.findings).toEqual([]); expect(r.coverage.byReason.DEPT_UNRESOLVED).toBe(1);
  });
  it("ngoài giờ/ngoài thứ theo thời điểm THỰC HIỆN → báo mức thấp", () => {
    expect(rules([L({ exec_at: "2026-12-09T20:00" })], [reg()])).toContain("REF_STAFF_REG_TIME_OUTSIDE");
    expect(rules([L({ exec_date: "2026-12-13", exec_at: "2026-12-13T09:00", order_date: "2026-12-13" })], [reg()])).toContain("REF_STAFF_REG_TIME_OUTSIDE"); // Chủ nhật
  });
  it("giờ CHỈ ĐỊNH không được dùng làm giờ thực hiện: thiếu exec_at → TIME_UNKNOWN, kể cả khi giờ chỉ định nằm ngoài khung", () => {
    const r = run([L({ exec_at: null, exec_date: null, order_at: "2026-12-09T22:00" })], [reg()]);
    expect(r.findings).toEqual([]); expect(r.coverage.byReason.TIME_UNKNOWN).toBe(1);
    // chỉ có ngày thực hiện (không có giờ) với đăng ký có khung giờ → không kết luận
    expect(run([L({ exec_at: "2026-12-09" })], [reg()]).coverage.byReason.TIME_UNKNOWN).toBe(1);
  });
  it("không có ngày thực hiện: lấy ngày y lệnh (NGAY_YL) để xét hiệu lực đăng ký; không có cả hai thì không kết luận hiệu lực", () => {
    const miss = { exec_at: null, exec_date: null };
    expect(rules([L(miss)], [reg({ staff_code: "NV999", license_number: null })])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
    expect(rules([L(miss)], [reg({ valid_to: "2026-06-30" })])).toContain("REF_STAFF_NOT_BHYT_REGISTERED");
    const r = run([L({ ...miss, order_at: null, order_date: null })], [reg({ valid_to: "2026-06-30" })]);
    expect(r.findings.filter((f) => f.rule_code === "REF_STAFF_NOT_BHYT_REGISTERED")).toEqual([]);
  });
  it("ngoại lệ trực/tăng cường/luân chuyển do bệnh viện khai: thay thế đăng ký khoa/giờ, được ghi nhận số lần áp dụng", () => {
    const base = [reg({ his_dept_code: "K01" })]; // đăng ký thường xuyên ở khoa khác
    expect(rules([L()], base)).toContain("REF_STAFF_REG_DEPT_MISMATCH");
    for (const kind of ["ON_CALL", "REINFORCE", "ROTATION"] as const) {
      const r = run([L()], [...base, reg({ kind, his_dept_code: "K99", daily_from: null, daily_to: null, weekdays: [], valid_from: "2026-12-01", valid_to: "2026-12-31" })]);
      expect(r.findings).toEqual([]); expect(r.coverage.exceptionApplied).toBe(1);
    }
    // ngoại lệ hết hiệu lực vào ngày thực hiện → không có tác dụng
    expect(rules([L()], [...base, reg({ kind: "ON_CALL", his_dept_code: "K99", daily_from: null, daily_to: null, weekdays: [], valid_from: "2026-11-01", valid_to: "2026-11-30" })])).toContain("REF_STAFF_REG_DEPT_MISMATCH");
    // trực có khung giờ riêng: ngoài khung vẫn báo
    expect(rules([L({ exec_at: "2026-12-09T23:00" })], [reg({ kind: "ON_CALL", daily_from: "17:00", daily_to: "22:00", weekdays: [] })])).toContain("REF_STAFF_REG_TIME_OUTSIDE");
  });
  it("tra theo số CCHN khi mã nhân sự không khớp", () => { expect(rules([L({ performing_staff: "000001/XX-CCHN" })], [reg()])).toEqual([]); });
  it("hai đăng ký cùng khoa: chỉ cần một khung hợp lệ", () => {
    expect(rules([L({ exec_at: "2026-12-09T20:00" })], [reg(), reg({ daily_from: "18:00", daily_to: "22:00" })])).toEqual([]);
  });
  it("chưa nạp danh sách → không kết luận và nêu rõ (không phải 'không đăng ký')", () => {
    const r = run([L()], []); expect(r.findings).toEqual([]); expect(r.coverage.noRegistrationData).toBe(true); expect(r.coverage.byReason.NO_REGISTRATION_DATA).toBe(1);
  });
  it("thiếu ngày thực hiện lẫn ngày chỉ định → không kết luận; dòng không có người thực hiện không xét", () => {
    const r = run([L({ exec_at: null, exec_date: null, order_at: null, order_date: null }), L({ performing_staff: null })], [reg()]);
    expect(r.findings).toEqual([]); expect(r.coverage.byReason.SERVICE_DATE_MISSING).toBe(1); expect(r.coverage.considered).toBe(1);
  });
});
describe("loại đăng ký ngoại lệ (cột LOAI_DANG_KY)", () => {
  it("nhận Trực / Tăng cường / Luân chuyển; mặc định đăng ký thường xuyên", () => {
    expect(parseRegKind("Trực")).toBe("ON_CALL"); expect(parseRegKind("TĂNG CƯỜNG")).toBe("REINFORCE"); expect(parseRegKind("Luân chuyển")).toBe("ROTATION"); expect(parseRegKind("")).toBe("REGISTERED"); expect(parseRegKind("Thường xuyên")).toBe("REGISTERED");
    const { items } = parseStaffRegistrationRows([["MA_KHOA", "MA_BHXH", "LOAI_DANG_KY", "TU_NGAY", "DEN_NGAY"], ["K99", "NV001", "Tăng cường", "20261201", "20261231"]]);
    expect(items[0].kind).toBe("REINFORCE");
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
