import { describe, expect, it } from "vitest";
import { buildInteractionIngredientIndex, runLabDrugChecks, type InteractionCatalogItem } from "./bhyt-lab-drug-rules";
import type { ReviewLine } from "./bhyt-review-engine";

const item = (code: string, ...ingredients: string[]): InteractionCatalogItem => ({
  kind: "DRUG_CATALOG", code, attrs: { variants: ingredients.map(active_ingredient => ({ active_ingredient })) },
});
const line = (code: string, name: string | null, extra: Partial<ReviewLine> = {}): ReviewLine => ({
  case_ref: "CASE-1", item_code: code, item_name: name, department: null, icd: null,
  quantity: 1, unit_price: 1000, amount: 1000, order_date: "2026-10-01", group_code: "4", ...extra,
});
const catalog = [item("HIS-A", "Aceclofenac"), item("HIS-B", "Ketorolac")];
const hits = (lines: ReviewLine[], items = catalog) => runLabDrugChecks(lines, undefined, items).filter(f => f.rule_code === "DRUG_SAFETY_PAIR");
describe("interaction catalogue", () => {
  it("matches two opaque brand names by exact code, with no financial deduction", () => {
    const f = hits([line("HIS-A", "Brand A"), line("HIS-B", "Brand B")]);
    expect(f).toHaveLength(1);
    expect(f[0].risk_level).toBe("HIGH");
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].item_name).toBe("Brand B");
    expect(f[0].description).toContain("5948");
  });
  it("resolves facility code on XML drug row", () => {
    expect(hits([line("BH-A", null, {drug_facility_code: "HIS-A"}), line("BH-B", "Brand B", {drug_facility_code:"HIS-B"})])).toHaveLength(1);
  });
  it("keeps name matching without a catalogue", () => {
    expect(hits([line("A", "Aceclofenac"), line("B", "Ketorolac")], [])).toHaveLength(1);
  });
  it("rejects conflicting ingredient identities", () => {
    const conflicting = [item("HIS-A", "Aceclofenac", "Paracetamol"), catalog[1]];
    expect(buildInteractionIngredientIndex(conflicting).get("his-a")).toBeNull();
    expect(hits([line("HIS-A", "Brand A"), line("HIS-B", "Brand B")], conflicting)).toHaveLength(0);
  });
  it("allows repeated variants of identical normalized ingredient", () => {
    expect(buildInteractionIngredientIndex([item("A", "Aceclofenac", " ACECLOFENAC ")]).get("a")).toBe("aceclofenac");
  });
  it("does not combine different encounters", () => {
    expect(hits([line("HIS-A", "Brand A"), line("HIS-B", "Brand B", {case_ref:"CASE-2"})])).toHaveLength(0);
  });
  it("does not infer simultaneous use without an order date", () => {
    expect(hits([line("HIS-A", "Brand A"), line("HIS-B", "Brand B", {order_date:null})])).toHaveLength(0);
  });
  it("does not match a laboratory line even when its code collides", () => {
    expect(hits([line("HIS-A", "Brand A"), line("HIS-B", "Ketorolac", {group_code:"1"})])).toHaveLength(0);
  });
  it("does not infer overlapping exposure without duration", () => {
    expect(hits([line("HIS-A", "Brand A"), line("HIS-B", "Brand B", {order_date:"2026-10-02"})])).toHaveLength(0);
  });
  it("flags overlapping outpatient prescriptions as potential exposure, no monetary loss", () => {
    const f = hits([line("HIS-A", "Brand A", {visit_type:"02", drug_days:5}), line("HIS-B", "Brand B", {visit_type:"02", order_date:"2026-10-05", drug_days:2})]);
    expect(f).toHaveLength(1);
    expect(f[0].risk_level).toBe("MEDIUM");
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("chưa xác nhận dùng thực tế");
  });
  it("does not flag adjacent outpatient prescriptions without overlap", () => {
    expect(hits([line("HIS-A", "Brand A", {visit_type:"02", drug_days:5}), line("HIS-B", "Brand B", {visit_type:"02", order_date:"2026-10-06", drug_days:2})])).toHaveLength(0);
  });
  it("does not infer inpatient exposure from prescribed days", () => {
    expect(hits([line("HIS-A", "Brand A", {visit_type:"03", drug_days:5}), line("HIS-B", "Brand B", {visit_type:"03", order_date:"2026-10-02", drug_days:2})])).toHaveLength(0);
  });
  it("does not infer overlapping prescriptions from fractional duration", () => {
    expect(hits([line("HIS-A", "Brand A", {visit_type:"02", drug_days:2.5}), line("HIS-B", "Brand B", {visit_type:"02", order_date:"2026-10-02", drug_days:2})])).toHaveLength(0);
  });
  it("keeps condition-dependent interactions at medium risk", () => {
    const f = hits([line("A", "Brand A"), line("B", "Brand B")], [item("A", "Acenocoumarol"), item("B", "Tamoxifen")]);
    expect(f).toHaveLength(1);
    expect(f[0].risk_level).toBe("MEDIUM");
    expect(f[0].amount_at_risk).toBeNull();
  });
});
