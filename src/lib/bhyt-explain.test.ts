import { describe, expect, it } from "vitest";
import { caseGuide } from "./bhyt-explain";

describe("caseGuide", () => {
  it("diễn giải mã BHXH kèm sheet và file nguồn", () => {
    const g = caseGuide("BHXH_TH72_RESULTS", "THUOC_CDDT_Q3.xlsx")!;
    expect(g.title).toContain("TH72");
    expect(g.todo).toContain("THUOC_CDDT_Q3.xlsx");
    expect(caseGuide("BHXH_KT32")!.title).toContain("KT32");
  });
  it("có hướng dẫn cho quy tắc nội bộ và có mặc định cho mã lạ", () => {
    expect(caseGuide("DUPLICATE_ITEM")!.todo).toContain("HIS");
    expect(caseGuide("RULE_MOI")!.title).toBe("RULE_MOI");
    expect(caseGuide(null)).toBeNull();
  });
});
