import { describe, expect, it } from "vitest";
import { adaptRosterRows, parseDeptMapText, parseVnDate, parseVnSchedule } from "./bhyt-staff-roster-adapter";
import { parseStaffRegistrationRows, runStaffRegistrationChecks } from "./bhyt-staff-registration";

// DỮ LIỆU GIẢ LẬP cho môi trường kiểm thử (mã MO-PHONG, không phải người thật). Không nạp vào Production.
const HEAD = ["STT", "Họ và tên", "Khoa / Phòng", "Thời gian đăng ký hành nghề", "Chức danh chuyên môn", "Số CCHN / GPHN", "Ngày cấp CCHN / GPHN", "Ngày gia hạn lần 1", "Ngày gia hạn lần 2", "Ngày gia hạn lần 5", "Ngày hết hiệu lực theo hồ sơ", "Tình trạng làm việc", "Ghi chú"];
const SCH = "Thứ Hai–Thứ Sáu: 07:30–11:30; 13:00–17:00";
const row = (o: Record<string, string>) => HEAD.map((h) => o[h] ?? "");
const MAP = { "Khoa Nội": "K01", "khoa ngoại": "K02", "Khoa Phụ sản": "K03" };

describe("parseVnSchedule", () => {
  it("khoảng thứ + hai khung giờ → hai cửa sổ", () => {
    expect(parseVnSchedule(SCH)).toEqual([{ weekdays: [1, 2, 3, 4, 5], from: "07:30", to: "11:30" }, { weekdays: [1, 2, 3, 4, 5], from: "13:00", to: "17:00" }]);
  });
  it("liệt kê thứ, CN, hằng ngày, định dạng 8h-12h", () => {
    expect(parseVnSchedule("T2, T4, T6: 8h-12h")).toEqual([{ weekdays: [1, 3, 5], from: "08:00", to: "12:00" }]);
    expect(parseVnSchedule("Thứ Bảy, Chủ nhật: 07:00-12:00")?.[0].weekdays).toEqual([6, 7]);
    expect(parseVnSchedule("Hằng ngày: 00:00–24:00")?.[0].weekdays).toHaveLength(7);
  });
  it("không đọc chắc chắn → null (không suy diễn)", () => {
    for (const bad of ["", "Linh hoạt", "Thứ Sáu–Thứ Hai: 07:00–12:00", "Thứ Hai: 07:00", "Thứ Hai: 07:00–07:00", "Thứ Hai: 25:00–26:00"]) expect(parseVnSchedule(bad)).toBeNull();
  });
});
describe("parseVnDate", () => {
  it("ngày thật", () => { expect(parseVnDate("15/06/2016")).toBe("2016-06-15"); expect(parseVnDate("2026-01-05")).toBe("2026-01-05"); });
  it("ngày không tồn tại/ sai định dạng → null", () => { expect(parseVnDate("31/02/2020")).toBeNull(); expect(parseVnDate("abc")).toBeNull(); expect(parseVnDate("")).toBeNull(); });
});
describe("adaptRosterRows (dữ liệu giả lập)", () => {
  const rows = [["QUẢN LÝ NGƯỜI HÀNH NGHỀ"], HEAD,
    row({ "Họ và tên": "NGƯỜI GIẢ LẬP A", "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "MO-PHONG-CCHN-001", "Ngày cấp CCHN / GPHN": "15/06/2016", "Tình trạng làm việc": "Đang làm việc", "Ghi chú": "Đăng ký tại cơ sở từ 05/01/2026." }),
    row({ "Họ và tên": "B", "Khoa / Phòng": "Khoa Ngoại", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "MO-PHONG-CCHN-002", "Ngày hết hiệu lực theo hồ sơ": "30/06/2026", "Tình trạng làm việc": "Đang làm việc" }),
    row({ "Khoa / Phòng": "Khoa Lạ", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "MO-PHONG-CCHN-003", "Tình trạng làm việc": "Đang làm việc" }),
    row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": "Linh hoạt", "Số CCHN / GPHN": "MO-PHONG-CCHN-004" }),
    row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "MO-PHONG-CCHN-005", "Tình trạng làm việc": "Đã nghỉ việc" }),
    row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "" }),
    row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "MO-PHONG-CCHN-007", "Ngày cấp CCHN / GPHN": "01/01/2020", "Ngày hết hiệu lực theo hồ sơ": "01/01/2019" }),
  ];
  const r = adaptRosterRows(rows, { deptMap: MAP, asOf: "2026-10-30" });
  it("nạp dòng hợp lệ, tách hai khung giờ, bỏ dòng sai có lý do, không nạp họ tên", () => {
    expect(r.headerFound).toBe(true);
    expect(r.items.filter((x) => x.staff_code === "MO-PHONG-CCHN-001")).toHaveLength(2);
    expect(r.items.every((x) => !JSON.stringify(x).includes("GIẢ LẬP"))).toBe(true);
    expect(r.items.find((x) => x.staff_code === "MO-PHONG-CCHN-001")).toMatchObject({ his_dept_code: "K01", valid_from: "2026-01-05", valid_to: null, scope_code: null });
    expect(r.unmappedDepts).toEqual(["Khoa Lạ"]);
    expect(r.issues.filter((i) => i.severity === "SKIP").map((i) => i.row).sort()).toEqual([5, 6, 7, 8, 9]);
    expect(r.summary).toMatchObject({ rows: 7, imported: 2, skipped: 5, windows: 4 });
  });
  it("ô hết hiệu lực trống → cảnh báo, không suy từ ngày cấp; giấy phép hết hạn → cảnh báo", () => {
    expect(r.issues.some((i) => i.severity === "WARN" && /Chưa có ngày hết hiệu lực/.test(i.reason))).toBe(true);
    const exp = adaptRosterRows(rows.slice(0, 2).concat([row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "X1", "Ngày hết hiệu lực theo hồ sơ": "01/01/2026" })]), { deptMap: MAP, asOf: "2026-10-30" });
    expect(exp.issues.some((i) => /hết hiệu lực 2026-01-01/.test(i.reason))).toBe(true);
  });
  it("file không phải mẫu người hành nghề → headerFound=false", () => { expect(adaptRosterRows([["a", "b"], ["1", "2"]], { deptMap: MAP }).headerFound).toBe(false); });
  it("cảnh báo một người đăng ký hai khoa trùng giờ", () => {
    const two = adaptRosterRows([HEAD,
      row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "P1", "Tình trạng làm việc": "Đang làm việc" }),
      row({ "Khoa / Phòng": "Khoa Ngoại", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "P1", "Tình trạng làm việc": "Đang làm việc" })], { deptMap: MAP });
    expect(two.issues.some((i) => /trùng thứ và giờ/.test(i.reason))).toBe(true);
  });
  it("importer cũ (cột HIS) không bị ảnh hưởng: mẫu người hành nghề không có MA_KHOA nên parseStaffRegistrationRows → headerFound=false", () => {
    expect(parseStaffRegistrationRows(rows).headerFound).toBe(false);
  });
});
describe("parseDeptMapText", () => {
  it("đọc 'Tên khoa = MÃ', bỏ dòng sai", () => { expect(parseDeptMapText("Khoa Nội = K01\nKhoa Ngoại: K02\nrác\n")).toEqual({ "Khoa Nội": "K01", "Khoa Ngoại": "K02" }); });
});

describe("kết nối với engine đối chiếu nhân sự (dữ liệu giả lập)", () => {
  const { items } = adaptRosterRows([HEAD, row({ "Khoa / Phòng": "Khoa Nội", "Thời gian đăng ký hành nghề": SCH, "Số CCHN / GPHN": "MO-PHONG-CCHN-001", "Tình trạng làm việc": "Đang làm việc" })], { deptMap: MAP });
  const line = (exec: string) => ({ case_ref: "LK1", patient_code: "BN1", department: "K01", performing_staff: "MO-PHONG-CCHN-001", exec_at: exec, order_date: exec.slice(0, 10), item_code: "X", item_name: "Khám", quantity: 1, unit_price: 1, amount: 1 });
  const run = (exec: string) => runStaffRegistrationChecks([line(exec)] as never, { registrations: items, deptCodeOf: (l: { department?: string }) => l.department ?? null, completeness: "FULL" } as never).findings.map((f) => f.rule_code);
  it("trong giờ (thứ Hai 08:00) → không báo; giờ nghỉ trưa (12:00) và Chủ nhật → báo ngoài khung; hai khung đều được chấp nhận", () => {
    expect(run("2026-10-26T08:00:00")).toEqual([]);
    expect(run("2026-10-26T14:00:00")).toEqual([]);
    expect(run("2026-10-26T12:00:00")).toContain("REF_STAFF_REG_TIME_OUTSIDE");
    expect(run("2026-10-25T09:00:00")).toContain("REF_STAFF_REG_TIME_OUTSIDE");
  });
});
