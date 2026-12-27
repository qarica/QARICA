import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { RULE_GUIDE_OVERRIDES, RULE_META, TOPIC_LEGEND } from "./bhyt-rule-meta";

describe("Siêu dữ liệu bộ quy tắc (mã chuyên đề, hướng dẫn)", () => {
  const catalog = buildRuleCatalog();
  const codes = new Set(catalog.map((r) => r.code));
  it("mọi mã trong siêu dữ liệu và bản ghi đè hướng dẫn đều là quy tắc đang chạy", () => {
    expect(Object.keys(RULE_META).filter((c) => !codes.has(c))).toEqual([]);
    expect(Object.keys(RULE_GUIDE_OVERRIDES).filter((c) => !codes.has(c))).toEqual([]);
  });
  it("mọi quy tắc đều có hướng dẫn xử lý; phần lớn có mã chuyên đề", () => {
    expect(catalog.filter((r) => !r.guide.trim()).map((r) => r.code)).toEqual([]);
    expect(catalog.filter((r) => r.topic).length).toBeGreaterThanOrEqual(225);
  });
  it("mã chuyên đề có dạng <loại chi phí>_<loại sai sót> và ký hiệu có trong bảng quy ước", () => {
    const sym = new Set(TOPIC_LEGEND.map((x) => x[1]));
    for (const r of catalog.filter((x) => x.topic)) {
      const [cost, err] = r.topic.split("_");
      expect(sym.has(cost) && sym.has(err), `${r.code} ${r.topic}`).toBe(true);
    }
  });
  it("giao diện: nút bật/tắt được mở; xuất Excel có cột Mã chuyên đề, Ghi chú cấu hình và sheet quy ước", () => {
    expect(readFileSync("src/components/bhyt-review-client.tsx", "utf8")).toMatch(/<BhytRulesPanel [^>]*canManage=\{canManage\} editable[ />]/);
    const panel = readFileSync("src/components/bhyt-rules-panel.tsx", "utf8");
    expect(panel).toContain('"Mã chuyên đề"');
    expect(panel).toContain('"Ghi chú cấu hình"');
    expect(panel).toContain("Quy ước mã chuyên đề");
    expect(panel).toContain("downloadXlsxSheets");
  });
});
