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
    const imp = readFileSync("src/app/api/bhyt-review/import/route.ts", "utf8");
    expect(imp.match(/loadDeptCodeMap\(/g)?.length).toBe(2);
    expect(imp).toContain("translateDeptCode(");
  });
});
