import { describe, expect, it, vi } from "vitest";
import { runStaffScopeChecks } from "./bhyt-staff-scope";
import type { ReviewLine } from "./bhyt-review-engine";

const line = (case_ref: string, item_code = "test-1") => ({
  case_ref, item_code, item_name: "Synthetic technique", performing_staff: "TEST-STAFF",
  amount: 100,
} as ReviewLine);

describe("performer scope regression", () => {
  it("reports every affected case for a repeated technique", async () => {
    const checkScope = vi.fn(async () => [{ technique_id: "t1", status: "OUT_OF_SCOPE" }]);
    const findings = await runStaffScopeChecks([line("a"), line("b")], {
      resolvePractitioner: () => "p1", pl1Of: new Map([["test-1", "pl1"]]),
      catalogId: new Map([["pl1", "t1"]]), checkScope,
    });
    expect(findings.map(f => f.case_ref)).toEqual(["a", "b"]);
    expect(checkScope).toHaveBeenCalledTimes(1);
    expect(findings[0].description).not.toContain("TEST-STAFF");
  });
  it("checks techniques beyond the first 300", async () => {
    const keys = Array.from({ length: 301 }, (_, i) => "test-" + i);
    const checkScope = vi.fn(async (_pid: string, ids: string[]) =>
      ids.map(technique_id => ({ technique_id, status: "OUT_OF_SCOPE" })));
    const findings = await runStaffScopeChecks(keys.map(k => line(k, k)), {
      resolvePractitioner: () => "p1", pl1Of: new Map(keys.map(k => [k, k])),
      catalogId: new Map(keys.map(k => [k, k])), checkScope,
    });
    expect(findings).toHaveLength(301);
    expect(checkScope).toHaveBeenCalledTimes(2);
  });
  it("checks practitioners beyond the first 400", async () => {
    const lines = Array.from({ length: 401 }, (_, i) => ({
      ...line("case-" + i), performing_staff: "synthetic-" + i,
    }));
    const checkScope = vi.fn(async () => [{ technique_id: "t1", status: "OUT_OF_SCOPE" }]);
    const findings = await runStaffScopeChecks(lines, {
      resolvePractitioner: code => code ?? null,
      pl1Of: new Map([["test-1", "pl1"]]),
      catalogId: new Map([["pl1", "t1"]]), checkScope,
    });
    expect(findings).toHaveLength(401);
    expect(checkScope).toHaveBeenCalledTimes(401);
  });
  it("rejects a partial lookup response", async () => {
    await expect(runStaffScopeChecks([line("a"), line("b", "test-2")], {
      resolvePractitioner: () => "p1",
      pl1Of: new Map([["test-1", "pl1"], ["test-2", "pl2"]]),
      catalogId: new Map([["pl1", "t1"], ["pl2", "t2"]]),
      checkScope: async () => [{ technique_id: "t1", status: "OUT_OF_SCOPE" }],
    })).rejects.toThrow("Kết quả tra phạm vi hành nghề chưa đầy đủ");
  });
  it("propagates lookup failure instead of reporting no violations", async () => {
    await expect(runStaffScopeChecks([line("a")], {
      resolvePractitioner: () => "p1", pl1Of: new Map([["test-1", "pl1"]]),
      catalogId: new Map([["pl1", "t1"]]),
      checkScope: async () => { throw new Error("lookup failed"); },
    })).rejects.toThrow("lookup failed");
  });
});
