import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("TQM dashboard integration", () => {
  const source = readFileSync("src/app/(app)/dashboard/page.tsx", "utf8");
  it("keeps the unified TQM command center and priority board mounted", () => {
    expect(source).toContain("TqmSmartCommandCenter");
    expect(source).toContain("TqmPriorityBoard");
  });
  it("reuses operational Plan, Indicator, Monitoring, điểm chưa đạt, CAPA and Incident data", () => {
    for (const token of ["vw_program_progress","indicator_measurements","monitoring_rounds","findings","capas","incidents"]) expect(source).toContain(token);
  });
  it("keeps Risk in the Smart Command Center orchestration", () => {
    const smart = readFileSync("src/components/tqm-smart-command-center.tsx", "utf8");
    for (const token of ['from("risks")','href: "/risks"']) {
      expect(smart).toContain(token);
    }
    expect(smart).toContain("riskReviewDue");
  });
  it("scopes the dashboard to the active work year", () => {
    expect(source).toContain("getWorkYear");
    expect(source).toContain('.eq("work_year",year)');
  });
});
