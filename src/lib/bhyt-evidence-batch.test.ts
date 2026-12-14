import { describe, expect, it } from "vitest";
import { signEvidencePart, verifyAndMergeParts } from "./bhyt-evidence-token";
import { compactEvidence } from "./bhyt-rule-evidence";
import { E } from "./bhyt-rule-evidence-fixture";

const secret = "test-only";
const org = "org-a";
function part(batch: string | undefined, k = 0, t = 1, s: "local" | "cross" | "all" = "local") {
  const e = compactEvidence({ RULE_ONE: E({ applicable: 1, evaluated: 1, passed: 1 }) });
  const by_rule = { RULE_ONE: 0 };
  return { ...signEvidencePart(secret, { org, meta: { b: batch, k, t, s, l: 1, c: "config" }, e, by_rule }), e, by_rule };
}

describe("batch-scoped evidence", () => {
  it("accepts the intended batch only", () => {
    const p = part("batch-a");
    expect(verifyAndMergeParts(secret, org, [p], "batch-a").localComplete).toBe(true);
    const replay = verifyAndMergeParts(secret, org, [p], "batch-b");
    expect(replay.rejected).toBe(1);
    expect(replay.localComplete).toBe(false);
    expect(replay.evidence).toEqual({});
  });
  it("rejects tampering and unbound preview evidence", () => {
    const p = part("batch-a");
    expect(verifyAndMergeParts(secret, org, [{ ...p, meta: { ...p.meta, b: "batch-b" } }], "batch-b").rejected).toBe(1);
    expect(verifyAndMergeParts(secret, org, [part(undefined)], "batch-a").rejected).toBe(1);
  });
  it("never adds a second independently signed part at the same index", () => {
    const result = verifyAndMergeParts(secret, org, [part("batch-a"), part("batch-a")], "batch-a");
    expect(result.rejected).toBe(1);
    expect(result.evidence.RULE_ONE.applicable).toBe(1);
    expect(result.lines).toBe(1);
  });
  it("rejects incompatible totals and out-of-range indices", () => {
    expect(verifyAndMergeParts(secret, org, [part("batch-a", 0, 2), part("batch-a", 1, 3)], "batch-a").rejected).toBe(1);
    expect(verifyAndMergeParts(secret, org, [part("batch-a", 1, 1)], "batch-a").rejected).toBe(1);
  });
  it("requires signed cross evidence for local-only processing", () => {
    const result = verifyAndMergeParts(secret, org, [part("batch-a", 0, 2), part("batch-a", 1, 2)], "batch-a");
    expect(result.localComplete).toBe(true);
    expect(result.crossComplete).toBe(false);
  });
  it("accepts one all-scope part without a separate cross part", () => {
    const result = verifyAndMergeParts(secret, org, [part("batch-a", 0, 1, "all")], "batch-a");
    expect(result.localComplete && result.crossComplete).toBe(true);
  });
  it("rejects mixtures of all-scope and separate cross parts regardless of order", () => {
    const all = part("batch-a", 0, 1, "all");
    const cross = part("batch-a", 0, 1, "cross");
    for (const parts of [[all, cross], [cross, all]]) {
      expect(verifyAndMergeParts(secret, org, parts, "batch-a").rejected).toBe(1);
    }
  });
  it("allows the same index in separate local and cross scopes", () => {
    const result = verifyAndMergeParts(secret, org, [part("batch-a"), part("batch-a", 0, 1, "cross")], "batch-a");
    expect(result.rejected).toBe(0);
    expect(result.localComplete && result.crossComplete).toBe(true);
  });
});
