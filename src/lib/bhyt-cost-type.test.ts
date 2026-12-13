import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { classifyCostType } from "./bhyt-cost-type";

const lk = { supplyCodes: new Set(["n08.1"]), techniqueCodes: new Set(["03.0001.0001"]) };
describe("tự phân loại loại chi phí theo từng dòng", () => {
  it("ưu tiên cột nhóm chi phí của file", () => {
    // Chỉ các mã có căn cứ (1,2,3 = XN/CĐHA/TDCN). Mã 3 KHÔNG còn bị coi là thuốc; 10 chưa xác minh → rơi xuống tra danh mục theo mã.
    expect(classifyCostType({ group_code: "3", item_code: "x" }, lk)).toBe("TECHNIQUE");
    expect(classifyCostType({ group_code: "10", item_code: "x" }, lk)).toBeNull();
    expect(classifyCostType({ group_code: "10", item_code: "n08.1" }, lk)).toBe("SUPPLY");
    expect(classifyCostType({ group_code: "01", item_code: "x" }, lk)).toBe("TECHNIQUE");
  });
  it("không có nhóm: khớp mã với danh mục VTYT thầu, rồi danh mục kỹ thuật", () => {
    expect(classifyCostType({ item_code: "N08.1" }, lk)).toBe("SUPPLY");
    expect(classifyCostType({ item_code: "03.0001.0001" }, lk)).toBe("TECHNIQUE");
  });
  it("không nhận được thì để trống (dùng loại chi phí mặc định của lô), không đoán", () => {
    expect(classifyCostType({ item_code: "ABC" }, lk)).toBeNull();
    expect(classifyCostType({ group_code: "4", item_code: "ABC" }, lk)).toBeNull();
    expect(classifyCostType({ item_code: "" }, lk)).toBeNull();
  });
});

describe("loại chi phí nối vào nhập file và dashboard", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("cả hai đường nhập (file HIS và file BHXH nêu) ghi cost_type", () => {
    const r = read("src/app/api/bhyt-review/import/route.ts");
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
