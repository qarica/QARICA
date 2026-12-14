import { describe, expect, it } from "vitest";
import { TOPIC_RULE_MAP } from "./bhyt-topic-rule-map";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

describe("ánh xạ chuyên đề MISSING_RULE → quy tắc", () => {
  const codes = new Set(buildRuleCatalog().map((r) => r.code));
  it("không trùng chuyên đề; mọi mã quy tắc tham chiếu đều tồn tại trong catalog", () => {
    expect(new Set(TOPIC_RULE_MAP.map((t) => t.topic)).size).toBe(TOPIC_RULE_MAP.length);
    for (const t of TOPIC_RULE_MAP) for (const r of t.rules) expect(codes.has(r), `${t.topic} → ${r}`).toBe(true);
  });
  it("nhất quán trạng thái: IMPLEMENTED/PARTIAL/CONFIG có quy tắc; NEEDS_REFERENCE không có quy tắc hình thức và nêu rõ dữ liệu cần", () => {
    for (const t of TOPIC_RULE_MAP) {
      if (t.status === "NEEDS_REFERENCE") { expect(t.rules, t.topic).toEqual([]); expect(t.need, t.topic).toBeTruthy(); }
      else expect(t.rules.length, t.topic).toBeGreaterThan(0);
      if (t.status === "PARTIAL") expect(t.need, t.topic).toBeTruthy();
    }
  });
  it("chuyên đề CONFIG_ICD chưa nạp danh mục → REFERENCE_MISSING chứ không PASS", async () => {
    const { EvidenceRecorder } = await import("./bhyt-rule-evidence");
    const { runChecks } = await import("./bhyt-review-engine");
    const R = new EvidenceRecorder();
    runChecks([{ case_ref: "A", patient_code: "P", department: "K", icd: "J20", item_code: "X", item_name: "Nội soi", quantity: 1, unit_price: 1, amount: 1, order_date: "2026-03-01" } as never], { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() }, R);
    const e = R.finalize([]);
    for (const c of ["ICD_MISSING", "ICD_MISMATCH", "ICD_CONTRAINDICATED"]) expect(e[c]).toMatchObject({ reference_missing: 1, evaluated: 0 });
  });
  it("thống kê: số chuyên đề theo trạng thái", () => {
    const by = (s: string) => TOPIC_RULE_MAP.filter((t) => t.status === s).length;
    console.log(`[topic-map] total=${TOPIC_RULE_MAP.length} IMPLEMENTED=${by("IMPLEMENTED")} PARTIAL=${by("PARTIAL")} CONFIG_ICD=${by("CONFIG_ICD")} CONFIG_EXCL=${by("CONFIG_EXCLUSION")} CONFIG_LIMIT=${by("CONFIG_LIMIT")} NEEDS_REFERENCE=${by("NEEDS_REFERENCE")}`);
    expect(TOPIC_RULE_MAP.length).toBeGreaterThan(40);
  });
});
