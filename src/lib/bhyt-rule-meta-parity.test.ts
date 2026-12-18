import { describe, expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { RULE_META } from "./bhyt-rule-meta";

describe("runtime rule catalog metadata parity", () => {
  it("has metadata for every runtime rule and no orphan metadata", () => {
    const codes = buildRuleCatalog().map(r => r.code).sort();
    expect(Object.keys(RULE_META).sort()).toEqual(codes);
    expect(codes).toHaveLength(372);
    for (const code of codes) {
      expect(RULE_META[code].topic).not.toBe("");
      expect(RULE_META[code].config).not.toBe("");
    }
  });
  it("keeps the three generated radiography pairs", () => {
    const codes = new Set(buildRuleCatalog().map(r => r.code));
    for (const site of ["CHEST", "KNEE", "SHOULDER"]) expect(codes.has(`DVKT_PAIR_XRAY_${site}_TWO_VIEWS`)).toBe(true);
  });
});
