import { describe, expect, it } from "vitest";
import { PRESETS, loadPresetData, chunk } from "./criteria-presets";

describe("bộ tiêu chí chuẩn đóng gói sẵn", () => {
  for (const meta of PRESETS) {
    it(`${meta.code}: số lượng và toàn vẹn tham chiếu`, async () => {
      const d = await loadPresetData(meta.key);
      expect(d.parents.length).toBe(meta.parent_count);
      expect(d.children.length).toBe(meta.child_count);
      const codes = new Set(d.parents.map(p => p.code));
      expect(codes.size).toBe(meta.parent_count);
      expect(d.children.every(c => codes.has(c.parent))).toBe(true);
      expect(new Set(d.children.map(c => c.code)).size).toBe(meta.child_count);
    });
  }
  it("TCCS: 702/742/582 tiêu chí theo Mức 1/2/3 (10 tiêu chí 4.2.3 STT 5–14 là Mức 2 theo bản chính thức)", async () => {
    const d = await loadPresetData("tccs-01-2026");
    const n = (l: number) => d.children.filter(c => c.level === l).length;
    expect([n(1), n(2), n(3)]).toEqual([702, 742, 582]);
  });
  it("Bộ 2.0: 146/282/427/381/368 theo Mức 1..5, đủ phương pháp + minh chứng", async () => {
    const d = await loadPresetData("bv20-2026");
    const n = (l: number) => d.children.filter(c => c.level === l).length;
    expect([1, 2, 3, 4, 5].map(n)).toEqual([146, 282, 427, 381, 368]);
    expect(d.children.every(c => c.method && c.evidence)).toBe(true);
  });
  it("KSNK/Lao: 15 nhóm, 76 tiểu mục, 27 mục dấu *, không có mức, đủ minh chứng + phương pháp", async () => {
    const d = await loadPresetData("ksnk-lao-2026");
    expect(d.children.filter(c => c.flag === "*").length).toBe(27);
    expect(d.children.every(c => c.level == null && c.method && c.evidence)).toBe(true);
    expect(d.children.filter(c => c.lead).length).toBeGreaterThan(70);
  });
  it("chunk chia đúng", () => { expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]); });
});
