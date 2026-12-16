import { describe, expect, it } from "vitest";
import { assessmentReviewBlockers, assessmentStartBlockers } from "./assessment-blockers";

describe("assessment blockers", () => {
  it("start is blocked only without scope", () => {
    expect(assessmentStartBlockers(0)).toHaveLength(1);
    expect(assessmentStartBlockers(83)).toEqual([]);
  });
  it("review lists every missing condition", () => {
    const r = assessmentReviewBlockers(83, 79, 0);
    expect(r).toHaveLength(2);
    expect(r[0]).toContain("4/83");
    expect(r[1]).toContain("minh chứng");
  });
  it("review is open when all sent and evidence exists", () => {
    expect(assessmentReviewBlockers(83, 83, 1)).toEqual([]);
  });
  it("matches the button condition", () => {
    for (const [scope, sent, ev] of [[0, 0, 0], [5, 5, 0], [5, 4, 2], [5, 5, 3], [5, 6, 1]]) {
      const disabled = sent < scope || ev < 1;
      expect(assessmentReviewBlockers(scope, sent, ev).length > 0).toBe(disabled || scope < 1);
    }
  });
});
