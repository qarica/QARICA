import { describe, expect, it } from "vitest";
import { expandName, familyKey, parseShortName, rankShortName, variantTraits } from "./technique-shortname";
import { readFileSync } from "node:fs";

const pool = [
  { code: "10.506", name: "Cắt ruột thừa đơn thuần" },
  { code: "27.187", name: "Phẫu thuật nội soi cắt ruột thừa" },
  { code: "27.188", name: "Phẫu thuật nội soi cắt ruột thừa + rửa bụng" },
  { code: "9.1299", name: "Gây mê phẫu thuật nội soi cắt ruột thừa" },
  { code: "15.152", name: "Phẫu thuật xử trí chảy máu sau cắt Amidan (gây mê)" },
  { code: "10.547", name: "Phẫu thuật cắt 1 búi trĩ" },
  { code: "10.761", name: "Phẫu thuật kết hợp xương gãy cổ xương đùi" },
  { code: "10.765", name: "Phẫu thuật kết hợp xương gãy thân xương đùi" },
  { code: "10.762", name: "PT KHX gãy cổ mấu chuyển xương đùi", via: "PT KHX gãy cổ mấu chuyển xương đùi" },
  { code: "3.2179", name: "Phẫu thuật cắt Amidan gây tê hoặc gây mê" },
];

describe("tìm DVKT theo tên vắn tắt trong tường trình", () => {
  it("PTNS cắt RT chỉ ra bản nội soi, không ra dịch vụ gây mê đi kèm", () => {
    const r = rankShortName("PTNS cắt RT", pool).map((x) => x.code);
    expect(r[0]).toBe("27.187");
    expect(r).not.toContain("10.506");
    expect(r).not.toContain("9.1299");
  });
  it("mổ mở cắt RT loại bản nội soi", () => {
    expect(rankShortName("mổ mở cắt RT", pool).map((x) => x.code)).toEqual(["10.506"]);
  });
  it("trĩ có dấu không khớp với 'xử trí'", () => {
    expect(rankShortName("PT cắt trĩ", pool).map((x) => x.code)).toEqual(["10.547"]);
  });
  it("gãy không bị hiểu là gây mê; tên HIS viết tắt cũng khớp", () => {
    expect(parseShortName("PT KHX gãy cổ mấu chuyển").anaes).toEqual([]);
    expect(rankShortName("PT KHX gãy cổ mấu chuyển", pool).map((x) => x.code)).toEqual(["10.762"]);
    expect(rankShortName("mổ KHX cổ xương đùi", pool)[0].code).toBe("10.761");
    expect(expandName("PT KHX gãy")).toBe("phẫu thuật kết hợp xương gãy");
  });
  it("chỉ đưa dịch vụ gây mê lên khi câu tìm có nhắc tới", () => {
    expect(rankShortName("gây mê PTNS cắt RT", pool).map((x) => x.code)).toContain("9.1299");
  });
  it("điểm nhận biết và họ DVKT", () => {
    expect(variantTraits("Phẫu thuật nội soi cắt ruột thừa")).toEqual(["Nội soi"]);
    expect(variantTraits("Phẫu thuật cắt Amidan gây tê hoặc gây mê")).toEqual(["Mổ mở", "Gây tê hoặc gây mê"]);
    expect(variantTraits("Phẫu thuật KHX gãy trật xương gót", "10.0789.0556_GT")).toContain("Gây tê");
    expect(familyKey("Phẫu thuật nội soi cắt ruột thừa")).toBe(familyKey("Cắt ruột thừa"));
    expect(familyKey("Gây mê phẫu thuật nội soi cắt ruột thừa")).toBe("");
  });
  it("tra cứu và danh mục kỹ thuật cùng dùng tìm theo tên vắn tắt", () => {
    const lookup = readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8");
    const catalog = readFileSync("src/app/api/technique-catalog/route.ts", "utf8");
    expect(lookup).toContain("shortNamePl1Codes(");
    expect(lookup).toContain("techniqueVariants(");
    expect(catalog).toContain("shortNamePl1Codes(");
  });
});
