import { describe, expect, it } from "vitest";
import { RULE_LOGIC_CHECK } from "./bhyt-rule-logic-check";
import { RULE_LEGAL } from "./bhyt-rule-legal";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

describe("tiến độ xác minh logic tách riêng căn cứ pháp lý", () => {
  const codes = new Set(buildRuleCatalog().map((r) => r.code));
  it("mọi quy tắc đã đối chiếu logic đều tồn tại trong catalog và đã đọc bản gốc", () => {
    for (const [c, v] of Object.entries(RULE_LOGIC_CHECK)) {
      expect(codes.has(c), c).toBe(true);
      expect((RULE_LEGAL[c] ?? []).some((l) => l.verification === "ORIGINAL_READ"), c).toBe(true);
      if (v.status === "PARTIAL") expect(v.gaps.length, c).toBeGreaterThan(0);
    }
  });
});
