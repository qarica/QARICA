import { describe, expect, it } from "vitest";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { guardAmounts } from "./bhyt-amount-guard";
import type { ReviewLine } from "./bhyt-review-engine";

const L = (id: string, name: string, day: string | null, amount = 100, item_code = id): ReviewLine => ({
  line_id: id, case_ref: "SYNTHETIC", patient_code: "P", department: null,
  icd: null, item_code, item_name: name, quantity: 1, unit_price: amount,
  amount, order_date: day, admit_date: "2026-03-01", order_at: day ? day + "T08:00:00" : null,
});
const pair = "DVKT_PAIR_DOPPLER_HEART_WITH_CONTRAST_ECHO";
const repeat = "DVKT_OBSTETRIC_MONITOR_REPEAT";
function check(lines: ReviewLine[], code: string) {
  const rec = new EvidenceRecorder();
  const findings = runDvktChecks(lines, rec).filter(f => f.rule_code === code);
  return { findings, evidence: rec.finalize(findings)[code] };
}

describe("DVKT date and money regression", () => {
  it.each([null, "2026-02-30", "2026-13-01"])("missing or invalid counterpart date %s is not a pass", date => {
    const result = check([
      L("A", "Siêu âm tim cản âm", date),
      L("B", "Siêu âm Doppler tim", "2026-03-01"),
    ], pair);
    expect(result.findings).toEqual([]);
    expect(result.evidence).toMatchObject({ insufficient: 1, evaluated: 0 });
  });
  it("known different timestamps do not raise an alert", () => {
    const result = check([
      L("A", "Siêu âm tim cản âm", "2026-03-02"),
      L("B", "Siêu âm Doppler tim", "2026-03-01"),
    ], pair);
    expect(result.findings).toEqual([]);
    expect(result.evidence).toMatchObject({ evaluated: 1, passed: 1 });
  });
  it("a known matching timestamp still raises an alert with another missing date", () => {
    const result = check([
      L("A", "Siêu âm tim cản âm", null),
      L("C", "Siêu âm tim cản âm", "2026-03-01"),
      L("B", "Siêu âm Doppler tim", "2026-03-01"),
    ], pair);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].amount_at_risk).toBeNull();
    expect(result.evidence).toMatchObject({ evaluated: 1, failed: 1 });
  });
  it("does not group invalid calendar dates as one day", () => {
    const rows = ["A", "B"].map(id => L(id, "Monitoring sản khoa", "2026-02-30"));
    const result = check(rows, repeat);
    expect(result.findings).toEqual([]);
    expect(result.evidence).toMatchObject({ insufficient: 2, evaluated: 0 });
  });
  it("keeps two excess lines with the same service code and date", () => {
    const rows = [
      L("A", "Monitoring sản khoa", "2026-03-01", 120, "MON"),
      L("B", "Monitoring sản khoa", "2026-03-01", 100, "MON"),
      L("C", "Monitoring sản khoa", "2026-03-01", 100, "MON"),
    ];
    const result = check(rows, repeat);
    expect(result.findings.map(f => f.line_id).sort()).toEqual(["B", "C"]);
    const guarded = guardAmounts(result.findings, rows);
    expect(guarded.exceeded).toBe(0);
    expect(guarded.drafts.map(f => f.amount_at_risk)).toEqual([null, null]); // W1-g1a: không tiền khi chưa có căn cứ gốc
    expect(result.evidence).toMatchObject({ evaluated: 3, failed: 2 });
  });
});
