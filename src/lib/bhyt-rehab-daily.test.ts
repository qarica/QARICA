import { expect, it } from "vitest";
import { parseReviewLines, type ReviewLine } from "./bhyt-review-engine";
import { runDvktChecks } from "./bhyt-dvkt-rules";
import { EvidenceRecorder } from "./bhyt-rule-evidence";

const code = "DVKT_REHAB_DAILY";
const headers = ["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "SO_LUONG", "DON_VI_TINH", "NGAY_VAO", "NGAY_TH_YL", "NGAY_YL"];
const rows = (ids: number[], day = "2026-05-02", visit = "A") =>
  parseReviewLines([headers, ...ids.map(id => [visit, "BN", "17." + id, "DV " + id, 1, "Lần", "20260501", day, "20260501"])]).lines;
const check = (lines: ReviewLine[]) => {
  const recorder = new EvidenceRecorder();
  const findings = runDvktChecks(lines, recorder).filter(f => f.rule_code === code);
  return { findings, evidence: recorder.finalize(findings)[code] };
};

it("recognizes both A and G with inclusive boundaries and no automatic amount", () => {
  const exact = rows([1, 30, 157, 166, 31, 167]);
  expect(check(exact).evidence).toMatchObject({ evaluated: 1, failed: 0, insufficient: 0 });
  const excess = check(rows([1, 30, 157, 166, 2]));
  expect(excess.findings).toMatchObject([{ risk_level: "LOW", amount_at_risk: null }]);
  expect(excess.findings[0].description).toContain("vật lý trị liệu 5/4");
  expect(check(rows([31, 156, 167])).evidence.failed).toBe(0);
  expect(check(rows([31, 156, 167, 252])).findings[0].description).toContain("kỹ thuật khác 4/3");
});

it("reports only once per execution day and visit even when multiple thresholds are crossed", () => {
  const total = rows([1, 2, 3, 4, 31, 32, 33]);
  const second = rows([1, 2, 3, 4, 5, 31, 32, 33, 34], "2026-05-03");
  const { findings, evidence } = check([...total, ...second]);
  expect(evidence).toMatchObject({ applicable: 2, evaluated: 2, failed: 2 });
  expect(findings).toHaveLength(2);
  expect(findings[0].description).toContain("tổng 7/6");
  expect(findings[1].description).toContain("tổng 9/6, vật lý trị liệu 5/4, kỹ thuật khác 4/3");
  expect(check([...rows([1, 2, 3]), ...rows([4, 5], "2026-05-03"), ...rows([6, 7], "2026-05-02", "B")]).findings).toEqual([]);
});

it("counts distinct normalized codes and does not infer a pass from repetitions", () => {
  const lines = rows([1, 2, 3, 4, 5]);
  lines[4].item_code = "17.0001.0001";
  expect(check(lines).evidence).toMatchObject({ insufficient: 1, evaluated: 0, failed: 0 });
  lines[4].item_code = "17.0005.0001";
  expect(check(lines).evidence.failed).toBe(1);
  expect(check(lines.reverse()).findings[0].item_code).toBe("17.1");
});

it.each([
  { quantity: null }, { quantity: 0 }, { quantity: -1 }, { quantity: 2 }, { unit_name: "ngày" },
  { exec_date: null }, { exec_date: "2026-02-30" }, { exec_date: "2028-01-01" }, { admit_date: "2024-12-31" },
  { visit_id: null }, { item_code: "BS_17.253" }, { item_code: "17.254" }, { discharge_date: "2026-04-01" },
])("keeps uncertain cases out of automatic findings %j", (patch) => {
  const result = check([{ ...rows([1])[0], ...patch }]);
  expect(result.evidence).toMatchObject({ insufficient: 1, evaluated: 0 });
  expect(result.findings).toEqual([]);
});

it("ignores codes from a drug column and conflicting patients never produce an excess", () => {
  const lines = rows([1, 2, 3, 4, 5]);
  expect(check(lines.map(l => ({ ...l, group_code: "4" }))).evidence.applicable).toBe(0);
  expect(check(lines.map(l => ({ ...l, service_code_column: false }))).evidence.applicable).toBe(0);
  lines[0].patient_code = "BN2";
  expect(check(lines).evidence).toMatchObject({ insufficient: 1, failed: 0 });
});
