import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { equivToPl1 } from "@/lib/bhyt-review-engine";

describe("tìm kỹ thuật theo mã đầy đủ", () => {
  it("mã tương đương suy ra đúng mã PL1 của danh mục", () => {
    expect(equivToPl1("02.0085.1778")).toBe("2.85");
    expect(equivToPl1("21.0014.1778")).toBe("21.14");
  });
  it("Tra cứu / Kiểm một ca và Danh mục kỹ thuật đều tìm qua mã tương đương, mã HIS", () => {
    for (const f of ["src/app/api/bhyt-review/lookup/route.ts", "src/app/api/technique-catalog/route.ts"]) expect(readFileSync(f, "utf8")).toContain("pl1CodesForQuery(");
    const helper = readFileSync("src/lib/technique-code-search-server.ts", "utf8");
    expect(helper).toContain("technique_shared_codes");
    expect(helper).toContain('eq("source", "HIS")');
    // mã HIS chỉ có chữ và dấu gạch (DO-ECG) vẫn được tìm
    expect(helper).toContain("[\\d._-]");
    // mã HIS trỏ tới mã tương đương, phải đổi tiếp sang PL1
    expect(helper).toContain('.in("ma_dich_vu", hisRefs)');
  });
});
