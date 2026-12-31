import { describe, expect, it } from "vitest";
import { adaptContractAppendix, mapAppendixDepts, parseAppendixSchedule, readAppendixDepts } from "./bhyt-staff-contract-appendix";
import { runStaffRegistrationChecks } from "./bhyt-staff-registration";

// DỮ LIỆU GIẢ LẬP theo bố cục Phụ lục 04/HĐ và 02/HĐ của hợp đồng KCB BHYT (mã MO-PHONG, không phải người thật).
const SAVED = [
  { code: "K02", name: "Khoa Hồi sức cấp cứu", kind: "KHOA" }, { code: "K03", name: "Khoa Nội tổng hợp", kind: "KHOA" }, { code: "02.03", name: "Nội tổng hợp", kind: "CHUYEN_KHOA" },
  { code: "K16", name: "Khoa Y học cổ truyền", kind: "KHOA" }, { code: "K19", name: "Khoa Ngoại tổng hợp", kind: "KHOA" }, { code: "K27", name: "Khoa Phụ sản", kind: "KHOA" },
  { code: "K48", name: "Khoa Hồi sức tích cực", kind: "KHOA" }, { code: "K49", name: "Khoa Chống độc", kind: "KHOA" }, { code: "K28", name: "Khoa Tai - Mũi - Họng", kind: "KHOA" },
];
describe("parseAppendixSchedule", () => {
  it("dạng thường gặp trong phụ lục 04", () => {
    expect(parseAppendixSchedule("Từ thứ 2 đến thứ 7\n(7h30-16h30)")?.windows).toEqual([{ weekdays: [1, 2, 3, 4, 5, 6], from: "07:30", to: "16:30" }]);
    expect(parseAppendixSchedule("Thứ 2, 4, 6 (7h30-16h30)")?.windows[0].weekdays).toEqual([1, 3, 5]);
    expect(parseAppendixSchedule("Thứ 2, 4, 6, 7 và Chủ nhật (7h30->16h30)")?.windows[0].weekdays).toEqual([1, 3, 5, 6, 7]);
    expect(parseAppendixSchedule("Thứ 2-Thứ 6 (7h00-17h00); Thứ 7 (7h00-16h30)")?.windows).toEqual([{ weekdays: [1, 2, 3, 4, 5], from: "07:00", to: "17:00" }, { weekdays: [6], from: "07:00", to: "16:30" }]);
    expect(parseAppendixSchedule("Từ thứ 2 đến thứ 7 \n(Sáng: 7h30 - 11h30; Chiều 13h00 - 16h30)")?.windows).toHaveLength(2);
  });
  it("ca qua đêm, trực 24 giờ, giờ đứng trước thứ, dạng viết gọn", () => {
    expect(parseAppendixSchedule("Thứ 2 đến thứ 7: 16h30-07h30\nCN: 07h30-07h30")?.windows).toEqual([{ weekdays: [1, 2, 3, 4, 5, 6], from: "16:30", to: "07:30" }, { weekdays: [7], from: "00:00", to: "23:59" }]);
    expect(parseAppendixSchedule("17h30-21h00 từ thứ 2 đến thứ 7")?.windows).toEqual([{ weekdays: [1, 2, 3, 4, 5, 6], from: "17:30", to: "21:00" }]);
    expect(parseAppendixSchedule("CN0730-2359;T20000-0630")?.windows).toEqual([{ weekdays: [7], from: "07:30", to: "23:59" }, { weekdays: [1], from: "00:00", to: "06:30" }]);
  });
  it("mẫu có 'Từ dd/mm/yyyy' → ngày hiệu lực; không ghi thứ → để trống thứ", () => {
    const r = parseAppendixSchedule("Toàn thời gian\nT2–T7: 07:30–16:30\nTừ 05/01/2026");
    expect(r?.windows).toEqual([{ weekdays: [1, 2, 3, 4, 5, 6], from: "07:30", to: "16:30" }]);
    expect(r?.validFrom).toBe("2026-01-05");
    expect(parseAppendixSchedule("7h30-16h30")?.windows).toEqual([{ weekdays: [], from: "07:30", to: "16:30" }]);
    expect(parseAppendixSchedule("Linh hoạt")).toBeNull();
  });
});
describe("mapAppendixDepts", () => {
  const m = (c: string) => mapAppendixDepts(c, SAVED, []).codes.sort();
  it("tên đầy đủ, tên ngắn, viết tắt, tên ghép, câu chức vụ có tên khoa", () => {
    expect(m("Khoa Nội tổng hợp")).toEqual(["K03"]);
    expect(m("Nội tổng hợp")).toEqual(["02.03", "K03"]);
    expect(m("Khoa Sản")).toEqual(["K27"]);
    expect(m("Khoa Cấp cứu - Lọc thận")).toEqual(["K02"]);
    expect(m("Khoa Đông y")).toEqual(["K16"]);
    expect(m("HSTC-CĐ")).toEqual(["K48", "K49"]);
    expect(m("Khoa Hồi sức tích cực và Chống độc")).toEqual(["K48", "K49"]);
    expect(m("Tổ Nội soi thuộc Khoa Ngoại tổng quát")).toEqual(["K19"]);
    expect(m("Liên chuyên khoa (Tai Mũi Họng, Khoa Bỏng)")).toEqual(["K28"]);
  });
  it("không khớp chắc chắn → không gán", () => { expect(mapAppendixDepts("Trưởng khoa", SAVED, []).codes).toEqual([]); });
  it("chưa có mã đã lưu → dùng mã ở Phụ lục 02", () => {
    const r = mapAppendixDepts("Khoa Dinh dưỡng", SAVED, [{ code: "K45", name: "Khoa Dinh dưỡng", kind: "KHOA" }]);
    expect(r).toMatchObject({ codes: ["K45"], fromSaved: false });
  });
});
describe("adaptContractAppendix (giả lập)", () => {
  const pl2 = { sheet: "PL2 Khoa", rows: [["Phụ lục số 02/HĐ"], ["STT", "Tên khoa/bộ phận chuyên môn", "Mã khoa"], [1, "Khoa Nội tổng hợp", "K03"], [2, "Khoa Dinh dưỡng", "K45"]] };
  const pl4 = { sheet: "PL4 NS", rows: [
    ["Phụ lục số 04/HĐ"],
    ["TT", "Họ tên", "Số CCHN/GPHĐ đã được cấp", "Phạm vi hoạt động chuyên môn", null, "Thời gian đăng ký làm việc tại cơ sở KCB", "Vị trí chuyên môn", null],
    [null, null, null, "Theo chứng chỉ hành nghề", null, null, "Chức danh", "Khoa /phòng chuyên môn"],
    [1, 2, 3, 4, 5, 6, 7, 8],
    [1, "NGƯỜI GIẢ LẬP A", "MO-PHONG/HCM- CCHN", "Nội khoa", null, "Từ thứ 2 đến thứ 7\n(7h30-16h30)", "Bác sĩ", "Khoa Nội tổng hợp"],
    [2, "NGƯỜI GIẢ LẬP B", "MO-PHONG-02/HCM-GPHN", "Dinh dưỡng", null, "Thứ 2, 4, 6 (7h30-16h30)", "Bác sĩ", "Khoa Dinh dưỡng"],
    [3, "NGƯỜI GIẢ LẬP C", "MO-PHONG-03/HCM-CCHN", "Nội khoa", null, "Linh hoạt", "Bác sĩ", "Khoa Nội tổng hợp"],
    [4, "NGƯỜI GIẢ LẬP D", "", "Nội khoa", null, "Từ thứ 2 đến thứ 7", "Bác sĩ", "Khoa Nội tổng hợp"],
  ] };
  const r = adaptContractAppendix([pl2, pl4], { savedDepts: SAVED });
  it("đọc đúng sheet, chỉ giữ số CCHN (bỏ khoảng trắng), không giữ họ tên", () => {
    expect(r.found).toBe(true);
    expect(r.items.map((x) => x.staff_code)).toEqual(["MO-PHONG/HCM-CCHN", "MO-PHONG-02/HCM-GPHN"]);
    expect(JSON.stringify(r.items)).not.toContain("GIẢ LẬP");
    expect(r.items[0]).toMatchObject({ his_dept_code: "K03", weekdays: [1, 2, 3, 4, 5, 6], daily_from: "07:30", daily_to: "16:30" });
    expect(r.items[1].his_dept_code).toBe("K45");
    expect(r.summary).toMatchObject({ people: 2, skipped: 2, deptFromAppendix: 1 });
    expect(readAppendixDepts([pl2])).toHaveLength(2);
  });
  it("ô ánh xạ khai tay được ưu tiên", () => {
    const r2 = adaptContractAppendix([pl4], { savedDepts: SAVED, manualMap: { "Khoa Dinh dưỡng": "K99" } });
    expect(r2.items.find((x) => x.staff_code.startsWith("MO-PHONG-02"))?.his_dept_code).toBe("K99");
  });
  it("dùng được ngay cho quy tắc nhân sự: đúng khoa đúng giờ không bị nêu, Chủ nhật bị nêu ngoài khung", () => {
    const line = (exec: string) => ({ case_ref: "LK1", patient_code: "BN1", department: "K03", performing_staff: "MO-PHONG/HCM-CCHN", exec_at: exec, order_date: exec.slice(0, 10), item_code: "X", item_name: "Khám", quantity: 1, unit_price: 1, amount: 1 });
    const run = (exec: string) => runStaffRegistrationChecks([line(exec)] as never, { registrations: r.items, deptCodeOf: (l: { department?: string }) => l.department ?? null, completeness: "FULL" } as never).findings.map((f) => f.rule_code);
    expect(run("2026-10-26T09:00:00")).toEqual([]);
    expect(run("2026-10-25T09:00:00")).toContain("REF_STAFF_REG_TIME_OUTSIDE");
  });
});
