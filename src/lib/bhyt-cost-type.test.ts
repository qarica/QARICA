import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { classifyCostType } from "./bhyt-cost-type";
import { importRouteSource } from "./bhyt-import-route-source";

const lk = { supplyCodes: new Set(["n08.1"]), techniqueCodes: new Set(["03.0001.0001"]) };
describe("tự phân loại loại chi phí theo từng dòng", () => {
  it("ưu tiên cột nhóm chi phí của file theo bảng MA_NHOM mặc định (PL3 QĐ 5937)", () => {
    const g = (c: string) => classifyCostType({ group_code: c, item_code: "x" }, lk);
    expect(g("1")).toBe("TECHNIQUE"); expect(g("2")).toBe("TECHNIQUE"); expect(g("3")).toBe("TECHNIQUE"); expect(g("8")).toBe("TECHNIQUE"); expect(g("18")).toBe("TECHNIQUE");
    expect(g("4")).toBe("DRUG"); expect(g("10")).toBe("SUPPLY");
    for (const o of ["7", "17", "12", "13", "14", "15", "16", "19"]) expect(g(o)).toBe("OTHER");
    expect(g("01")).toBe("TECHNIQUE");
    expect(g("9")).toBeNull(); // mã không có trong bảng nguồn → UNKNOWN → tra danh mục theo mã
    expect(classifyCostType({ group_code: "9", item_code: "n08.1" }, lk)).toBe("SUPPLY");
  });
  it("không có nhóm: khớp mã với danh mục VTYT thầu, rồi danh mục kỹ thuật", () => {
    expect(classifyCostType({ item_code: "N08.1" }, lk)).toBe("SUPPLY");
    expect(classifyCostType({ item_code: "03.0001.0001" }, lk)).toBe("TECHNIQUE");
  });
  it("không nhận được thì để trống (dùng loại chi phí mặc định của lô), không đoán", () => {
    expect(classifyCostType({ item_code: "ABC" }, lk)).toBeNull();
    expect(classifyCostType({ group_code: "99", item_code: "ABC" }, lk)).toBeNull();
    expect(classifyCostType({ item_code: "" }, lk)).toBeNull();
  });
});

describe("loại chi phí nối vào nhập file và dashboard", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("cả hai đường nhập (file HIS và file BHXH nêu) ghi cost_type", () => {
    const r = importRouteSource();
    expect(r.match(/cost_type: classifyCostType/g)?.length).toBe(2);
  });
  it("dashboard ưu tiên loại chi phí của dòng, rồi mới tới mặc định của lô", () => {
    expect(read("src/lib/bhyt-dashboard.ts")).toContain("r.cost_type ?? r._batch.object_type");
    expect(read("src/app/api/bhyt-review/dashboard/route.ts")).toContain('select("cost_type,');
  });
  it("nhãn đổi từ Đối tượng thành Loại chi phí", () => {
    expect(read("src/components/bhyt-review-client.tsx")).toContain("Loại chi phí mặc định");
    expect(read("src/components/bhyt-dashboard-panel.tsx")).toContain("Tiền theo loại chi phí");
  });
});
