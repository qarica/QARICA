import { describe, it, expect } from "vitest";
import { reviewP0Drug, auditP0Interactions } from "./bhyt-p0-qualified-review";
import { P0_SOURCE } from "./bhyt-p0-source.generated";
import type { ReviewLine } from "./bhyt-review-engine";
const line = (extra: Partial<ReviewLine> = {}): ReviewLine => ({ case_ref:"T", department:null, icd:"G40.0", item_code:"40.229", item_name:"OZANIER 500MG", registration_number:"893615262323", age_years:17, quantity:1, unit_price:100, amount:100, order_date:"2026-01-01", group_code:"4", ...extra });
describe("P0 qualified reference", () => {
  it("preserves source counts", () => { expect(P0_SOURCE.drugIcd).toHaveLength(198); expect(P0_SOURCE.payment).toHaveLength(210); expect(P0_SOURCE.interaction).toHaveLength(60); });
  it("requires registration and product identity; never broadens shared code", () => {
    expect(reviewP0Drug(line({registration_number:null})).sourceRows).toHaveLength(0);
    expect(reviewP0Drug(line({item_name:"Other product"})).sourceRows).toHaveLength(0);
    const result=reviewP0Drug(line()); expect(result.sourceRows.length).toBeGreaterThan(0);
    expect(result.reasons.some(x=>x.includes("ICD trùng"))).toBe(true);
    expect(result.reasons.some(x=>x.includes("Tuổi ngoài"))).toBe(true);
    expect(result.amountAtRisk).toBeNull();
  });
  it("retains payment conditions only for matching route", () => {
    const r=reviewP0Drug(line({item_code:"none",route:"Dán ngoài da"}),"Fentanyl");
    expect(r.paymentRows.some(x=>x.condition.includes("ung thư"))).toBe(true);
    expect(r.amountAtRisk).toBeNull();
    expect(reviewP0Drug(line({item_code:"none",route:null}),"Fentanyl").paymentRows).toHaveLength(0);
  });
  it("reconciles every pair without changing official data", () => { const a=auditP0Interactions(); expect(a).toHaveLength(60); expect(a.every(x=>x.officialIds.length>0)).toBe(true); });
});

import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
it("DRUG_P0_SOURCE_REVIEW is emitted by engine and remains nonfinancial", () => {
  const f = runLabDrugChecks([line()]).filter(x => x.rule_code === "DRUG_P0_SOURCE_REVIEW");
  expect(f).toHaveLength(1);
  expect(f[0].amount_at_risk).toBeNull();
  expect(f[0].risk_level).toBe("LOW");
  expect(runLabDrugChecks([line({registration_number:null})]).filter(x=>x.rule_code==="DRUG_P0_SOURCE_REVIEW")).toHaveLength(0);
  expect(buildRuleCatalog().find(x=>x.code==="DRUG_P0_SOURCE_REVIEW")?.assurance.outcome).toBe("REVIEW_REQUIRED");
});
