import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { departmentColumns, parseReviewLines } from "./bhyt-review-engine";
import { deptCodeKey, translateDeptCode } from "./bhyt-department-codes";
import { pruneUnusedColumns } from "./bhyt-file-read";
import { importRouteSource } from "./bhyt-import-route-source";

const header = ["MA_LK", "MA_DICH_VU", "TEN_DICH_VU", "TEN_KHOA", "MA_KHOA", "MA_KHOA_XML1", "TEN_KHOA_XML1"];
describe("nhiều cột khoa (TEN_KHOA, MA_KHOA, MA_KHOA_XML1)", () => {
  it("nhận đủ các cột khoa, tên khoa trước rồi tới mã khoa", () => {
    expect(departmentColumns(header)).toEqual([3, 4, 5, 6]);
  });
  it("cột chính trống thì vẫn giữ giá trị các cột khoa khác để máy chủ chọn mã nhận dạng được", () => {
    const r = parseReviewLines([header, ["L1", "01.0001.0001", "Dịch vụ", "", "02.03", "", ""], ["L2", "01.0001.0001", "Dịch vụ", "Khoa Nội", "K03", "", ""]]);
    expect(r.lines[0].department).toBeNull(); expect(r.lines[0].department_alt).toEqual(["02.03"]);
    expect(r.lines[1].department).toBe("Khoa Nội"); expect(r.lines[1].department_alt).toEqual(["K03"]);
  });
  it("lược cột phía trình duyệt vẫn giữ mọi cột khoa", () => {
    const rows = [[...header, "COT_THUA_1", "COT_THUA_2"], ["L1", "01.0001.0001", "DV", "", "02.03", "", "", "x", "y"]];
    const out = pruneUnusedColumns(rows);
    expect(out[0]).toEqual(expect.arrayContaining(["TEN_KHOA", "MA_KHOA", "MA_KHOA_XML1", "TEN_KHOA_XML1"])); expect(out[0]).not.toContain("COT_THUA_1");
  });
  it("mã khoa mất số 0 đầu (ô số Excel) vẫn khớp mã đã cấu hình", () => {
    const m = new Map([["02.03", "khoa noi"], ["k03", "khoa ngoai"], ["10.19", "khoa x"]]);
    expect(deptCodeKey("02.03")).toBe("2.3"); expect(deptCodeKey("K03")).toBe("k3");
    expect(translateDeptCode("2.03", m)).toBe("khoa noi"); expect(translateDeptCode("02.03", m)).toBe("khoa noi");
    expect(translateDeptCode("K3", m)).toBe("khoa ngoai"); expect(translateDeptCode("10.19", m)).toBe("khoa x");
    expect(translateDeptCode("Khoa Nội", m)).toBe("Khoa Nội"); // tên khoa không bị coi là mã
  });
  it("máy chủ chọn giá trị khoa nhận dạng được", () => {
    const api = importRouteSource();
    expect(api).toContain("department_alt"); expect(api).toContain("cands.find((c) => resolveDept(c, l.order_date))");
  });
});
