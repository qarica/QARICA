import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ICD_GUIDANCE } from "./bhyt-icd-guidance.generated";
import { icdHintsForDrug, icdHintsForTech } from "./bhyt-icd-guidance";
import { buildPaySheet } from "./bhyt-pay-sheet";

describe("ICD gợi ý kèm điều kiện thanh toán (file của phòng)", () => {
  it("đủ các sheet của 2 file chính", () => {
    const sheets = new Set(ICD_GUIDANCE.map((g) => g.sheet));
    for (const s of ["DVKT ĐK thanh toán 1", "DVKT ĐK than toán 2", "Chỉ định CLS", "Kiểm tra nội trú", "Danh mục cảnh báo ICD", "CT 1-32 dãy - QĐ 624", "DVKT _ ICD 10 CCĐ - PHCN", "Thuốc có điều kiện thanh toán", "Thuốc YDCT có ĐK thanh toán", "Thuốc CCĐ và CĐ với ICD"]) expect(sheets.has(s), s).toBe(true);
    expect(ICD_GUIDANCE.length).toBeGreaterThan(800);
  });
  it("mục Danh mục 1, 2 TT 35 gắn theo số thứ tự, không theo tên", () => {
    const picco = icdHintsForTech(["Một tên khác"], [{ dm: 2, stt: 1 }]);
    expect(picco.some((h) => h.icd.includes("R57.0"))).toBe(true);
  });
  it("ghép theo tên: xét nghiệm Glucose có ICD đái tháo đường; chụp CLVT sọ não có ICD chấn thương nội sọ", () => {
    expect(icdHintsForTech(["Định lượng Glucose [Máu]"]).some((h) => h.icd.some((p) => p.startsWith("E10")))).toBe(true);
    expect(icdHintsForTech(["Chụp cắt lớp vi tính sọ não không tiêm thuốc cản quang"]).some((h) => h.icd.includes("S06"))).toBe(true);
  });
  it("thuốc: theo số thứ tự TT 20 và theo tên hoạt chất", () => {
    expect(icdHintsForDrug({ code: "x", active: "Fentanyl" }, [40]).some((h) => h.icd.some((p) => p.startsWith("C00")))).toBe(true);
  });
  it("căn cứ đã hết hiệu lực hoặc điều kiện khác nguyên văn: hiện nhưng không dùng để kết luận", () => {
    const old = ICD_GUIDANCE.filter((g) => g.outdated?.some((o) => o.status === "replaced"));
    expect(old.length).toBeGreaterThan(0);
    const fake = { type: "ALLOW" as const, source: "x", icd: ["Z99"], icdText: "Z99", usable: false };
    const s = buildPaySheet({ kind: "DVKT", code: "1", name: "Thử", icd_hints: [fake] }, { icds: ["A00"], itemCodes: ["1"], findings: [] });
    expect(s.checks.find((c) => c.group === "ICD")!.status).not.toBe("FAIL");
  });
  it("gợi ý dùng được thì kết luận theo ca: sai ICD là Không đạt", () => {
    const hint = { type: "ALLOW" as const, source: "x", icd: ["E10~E14"], icdText: "E10.- đến E14.-", usable: true };
    const s = buildPaySheet({ kind: "DVKT", code: "1", name: "HbA1c", icd_hints: [hint] }, { icds: ["J18"], itemCodes: ["1"], findings: [] });
    expect(s.checks.find((c) => c.group === "ICD")!.status).toBe("FAIL");
  });
  it("tra cứu gửi gợi ý ICD; trình duyệt không nạp bảng dữ liệu", () => {
    expect(readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8")).toContain("icdHintsForTech(");
    expect(readFileSync("src/app/api/bhyt-review/lookup/route.ts", "utf8")).toContain("icdHintsForDrug(");
    // Anh Vinh 30/12: phiếu điều kiện đầy đủ chỉ ở Tra cứu; Danh mục kỹ thuật giữ như cũ.
    expect(readFileSync("src/app/api/technique-catalog/route.ts", "utf8")).not.toContain("icdHintsForTech(");
    for (const f of ["src/components/pay-sheet.tsx", "src/lib/bhyt-pay-sheet.ts", "src/components/bhyt-check-case-panel.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src).not.toMatch(/^import \{[^}]*\} from "[^"]*bhyt-icd-guidance(\.generated)?"/m);
    }
  });
});
