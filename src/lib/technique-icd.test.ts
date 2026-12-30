import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { groupTechniqueIcd, splitCodes, type IcdRuleRow } from "./technique-icd";

const row = (p: Partial<IcdRuleRow>): IcdRuleRow => ({ item_code: null, item_name: null, item_name_key: null, rule_type: "ALLOW", icd_prefix: "I10", note: null, ...p });

describe("ICD theo quy tắc BHYT trên Danh mục kỹ thuật", () => {
  it("khớp theo mã tương đương (không phân biệt hoa thường) hoặc theo khóa tên, tách chỉ định / chống chỉ định, bỏ trùng", () => {
    const rows = [
      row({ item_code: "01.0175.0196", icd_prefix: "N18", note: "Suy thận mạn" }),
      row({ item_code: "01.0175.0196", icd_prefix: "N18", note: "Suy thận mạn" }),
      row({ item_name_key: "dien tim", icd_prefix: "I10~I15" }),
      row({ item_code: "01.0175.0196", rule_type: "DENY", icd_prefix: "Z94.0" }),
      row({ item_code: "99.9999.9999", icd_prefix: "E11" }),
      row({ item_code: "01.0175.0196", rule_type: "OTHER", icd_prefix: "A00" }),
      row({ item_code: "01.0175.0196", icd_prefix: null }),
    ];
    const g = groupTechniqueIcd(rows, ["01.0175.0196".toUpperCase()], ["dien tim"]);
    expect(g.allow.map((r) => r.icd)).toEqual(["N18", "I10~I15"]);
    expect(g.deny.map((r) => r.icd)).toEqual(["Z94.0"]);
  });
  it("không có quy tắc thì trả danh sách rỗng", () => {
    expect(groupTechniqueIcd([], ["x"], [])).toEqual({ allow: [], deny: [] });
  });
  it("tách chuỗi nhiều mã", () => {
    expect(splitCodes("01.0001.0001, 01.0002.0002;03.0003.0003")).toEqual(["01.0001.0001", "01.0002.0002", "03.0003.0003"]);
    expect(splitCodes(null)).toEqual([]);
  });
  it("Danh mục kỹ thuật và Tra cứu TT23 đều đọc ICD; không đưa căn cứ phác đồ (cột basis) vào danh mục kỹ thuật", () => {
    for (const f of ["src/app/api/technique-catalog/route.ts", "src/app/api/technique-catalog/tt23/route.ts"]) expect(readFileSync(f, "utf8"), f).toContain("loadTechniqueIcd(");
    expect(readFileSync("src/components/technique-catalog-client.tsx", "utf8")).toContain("icd_allow: it.icd?.allow ?? []");
    expect(readFileSync("src/components/technique-tt23-lookup-client.tsx", "utf8")).toContain("<IcdDisclosure icd={r.icd} />");
    expect(readFileSync("src/lib/technique-icd-server.ts", "utf8")).not.toContain("basis");
  });
});
