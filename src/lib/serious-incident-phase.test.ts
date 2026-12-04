import { describe, expect, it } from "vitest";
import { seriousIncidentPhase } from "./serious-incident-phase";

const now = Date.parse("2026-12-04T00:00:00Z");
describe("seriousIncidentPhase", () => {
  it("ignores non-serious and closed incidents", () => {
    expect(seriousIncidentPhase({ serious_event_flag: false, reported_at: "2026-12-03T00:00:00Z" }, now)).toBeNull();
    expect(seriousIncidentPhase({ serious_event_flag: true, workflow_status: "CLOSED", reported_at: "2026-12-03T00:00:00Z" }, now)).toBeNull();
  });
  it("flags NEW then RCA_OVERDUE after 72h", () => {
    expect(seriousIncidentPhase({ serious_event_flag: true, reported_at: "2026-12-03T00:00:00Z" }, now)).toBe("NEW");
    expect(seriousIncidentPhase({ serious_event_flag: true, reported_at: "2026-11-30T00:00:00Z" }, now)).toBe("RCA_OVERDUE");
  });
});
