import { describe, expect, it } from "vitest";
import { leadingDeptCode, translateDeptCode } from "./bhyt-department-codes";

const map = new Map([["k03", "khoa nội tổng quát"], ["k48", "khoa hồi sức tích cực chống độc"], ["k33", "khoa ung bướu"]]);
describe("mã khoa HIS", () => {
  it("nhận mã đứng một mình hoặc đứng đầu ô", () => {
    expect(leadingDeptCode("K03")).toBe("k03");
    expect(leadingDeptCode("k33 - Khoa Ung bướu")).toBe("k33");
    expect(leadingDeptCode("K48: HSTC")).toBe("k48");
    expect(leadingDeptCode("Khoa Nội")).toBeNull();
    expect(leadingDeptCode("")).toBeNull();
  });
  it("đổi sang tên khoa đã cấu hình, mã lạ/tên khoa giữ nguyên", () => {
    expect(translateDeptCode("K03", map)).toBe("khoa nội tổng quát");
    expect(translateDeptCode("K48 - Hồi sức", map)).toBe("khoa hồi sức tích cực chống độc");
    expect(translateDeptCode("K99", map)).toBe("K99");
    expect(translateDeptCode("Khoa Mắt", map)).toBe("Khoa Mắt");
    expect(translateDeptCode(null, map)).toBeNull();
  });
});

import { readFileSync } from "node:fs";
describe("API mã khoa", () => {
  it("đọc dùng bhyt_review.view, ghi dùng bhyt_review.manage, và nhập file dịch mã khoa ở cả hai luồng", () => {
    const api = readFileSync("src/app/api/bhyt-review/department-codes/route.ts", "utf8");
    expect(api).toContain('GET() {\n  const ctx = await bhytApiContext("bhyt_review.view")');
    expect(api).toContain('PUT(request: Request) {\n  const ctx = await bhytApiContext("bhyt_review.manage")');
    const imp = importRouteSource();
    expect(imp.match(/loadDeptCode(Map|Rows)\(/g)?.length).toBe(2);
    expect(imp).toContain("translateDeptCode(");
  });
});

import { parseFacilityDepartments, suggestDepartment } from "./bhyt-department-codes";
import { importRouteSource } from "./bhyt-import-route-source";
describe("Mẫu 01 hồ sơ cơ sở", () => {
  const rows = [["STT", "MA_KHOA", "TEN_KHOA", "BAN_KHAM", "GIUONG_PD", "GIUONG_TK", "GIUONG_HSTC", "GIUONG_HSCC", "TU_NGAY", "DEN_NGAY", "MA_CSKCB"],
    ["1", "K02", "Khoa Hồi sức cấp cứu", "0", "15", "15", "0", "5", "20250101", "", "79463"],
    ["2", "02.03", "Nội tổng hợp", "2", "", "", "", "", "", "", "79463"],
    ["3", "K02", "Trùng", "", "", "", "", "", "", "", ""]];
  it("đọc mã khoa, giường, ngày hiệu lực; bỏ mã trùng; phân loại khoa/chuyên khoa", () => {
    const r = parseFacilityDepartments(rows);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ his_code: "K02", kind: "KHOA", beds_approved: 15, beds_hscc: 5, effective_from: "2025-01-01", facility_code: "79463" });
    expect(r[1]).toMatchObject({ his_code: "02.03", kind: "CHUYEN_KHOA", exam_tables: 2, beds_approved: null });
    expect(parseFacilityDepartments([["a", "b"]])).toEqual([]);
  });
  it("gợi ý khoa theo tên khi khớp duy nhất", () => {
    const deps = [{ id: "1", name: "Khoa Nhi" }, { id: "2", name: "Khoa Ung bướu" }, { id: "3", name: "Khoa Nội tổng quát" }];
    expect(suggestDepartment("Khoa Ung bướu", deps)).toBe("2");
    expect(suggestDepartment("Ung buou", deps)).toBe("2");
    expect(suggestDepartment("Khoa Nội tổng hợp", deps)).toBeNull();
  });
});
