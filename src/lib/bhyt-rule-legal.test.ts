import { describe, expect, it } from "vitest";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { legallyVerifiedRuleCount, RULE_LEGAL } from "./bhyt-rule-legal";

describe("căn cứ pháp lý đã đối chiếu (Rule Master)", () => {
  const codes = new Set(buildRuleCatalog().map((r) => r.code));
  it("mọi mã trong bảng căn cứ đều là quy tắc có thật trong catalog", () => {
    expect(Object.keys(RULE_LEGAL).filter((c) => !codes.has(c))).toEqual([]);
  });
  it("mỗi căn cứ nêu văn bản, điều/khoản; căn cứ 'đã đọc bản gốc' phải có ngày hiệu lực", () => {
    for (const [code, list] of Object.entries(RULE_LEGAL)) {
      expect(list.length, code).toBeGreaterThan(0);
      for (const b of list) {
        expect(b.source.trim(), code).not.toBe(""); expect(b.clause.trim(), code).not.toBe("");
        if (b.verification === "ORIGINAL_READ") expect(b.effective_from, code).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        else expect(b.note?.trim(), `${code}: căn cứ một phần phải giải thích phần còn thiếu`).toBeTruthy();
      }
    }
  });
  it("số quy tắc xác minh là số thật, không phải mọi quy tắc", () => {
    expect(legallyVerifiedRuleCount()).toBeGreaterThan(0);
    expect(legallyVerifiedRuleCount()).toBeLessThan(codes.size);
  });
});

describe("trạng thái pháp lý VERIFIED chỉ khi MỌI căn cứ đã đọc bản gốc", () => {
  it("một căn cứ PARTIAL → PARTIAL; không căn cứ → UNVERIFIED; số VERIFIED khớp helper", async () => {
    const { legalStatusOfBases, legalStatusOf } = await import("./bhyt-rule-legal");
    const orig = { kind: "LAW", verification: "ORIGINAL_READ", source: "s", clause: "c", effective_from: "2025-01-01" } as const;
    const part = { ...orig, verification: "PARTIAL", note: "chưa đọc văn bản dẫn chiếu" } as const;
    expect(legalStatusOfBases([orig, orig])).toBe("VERIFIED");
    expect(legalStatusOfBases([orig, part])).toBe("PARTIAL");
    expect(legalStatusOfBases([part])).toBe("PARTIAL");
    expect(legalStatusOfBases([])).toBe("UNVERIFIED");
    expect(legalStatusOfBases(undefined)).toBe("UNVERIFIED");
    expect(Object.keys(RULE_LEGAL).filter((c) => legalStatusOf(c) === "VERIFIED")).toHaveLength(legallyVerifiedRuleCount());
  });
});
