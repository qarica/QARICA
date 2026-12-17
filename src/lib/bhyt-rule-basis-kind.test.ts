import { describe, expect, it } from "vitest";
import { ruleAssurance, ruleBasisKind } from "./bhyt-rule-assurance";
import { buildRuleCatalog } from "./bhyt-rule-catalog";

describe("loại căn cứ quy tắc thuốc: chống chỉ định ≠ khuyến cáo liều ≠ điều kiện thanh toán", () => {
  it("phân loại đúng và không trộn", () => {
    expect(ruleBasisKind("DRUG_AGE_COLISTIN_UNDER_2_MONTHS")).toBe("CONTRAINDICATION_SAFETY");
    expect(ruleBasisKind("DRUG_CONTRA_TIOGA_CONTRAINDICATED")).toBe("CONTRAINDICATION_SAFETY");
    expect(ruleBasisKind("DRUG_SAFETY_PAIR")).toBe("CONTRAINDICATION_SAFETY");
    expect(ruleBasisKind("LAB_INTERVAL_PALONOSETRON_7D")).toBe("DOSING_GUIDANCE");
    expect(ruleBasisKind("LAB_INTERVAL_RANIBIZUMAB_28D")).toBe("DOSING_GUIDANCE");
    expect(ruleBasisKind("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS")).toBe("DOSING_GUIDANCE");
    expect(ruleBasisKind("DRUG_DOSE_OVER_LABEL_MAX")).toBe("DOSING_GUIDANCE");
    expect(ruleBasisKind("DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS")).toBe("PAYMENT_CONDITION");
    expect(ruleBasisKind("DRUG_PAY_RATIO_OVER_CAP")).toBe("PAYMENT_CONDITION");
    expect(ruleBasisKind("REF_DRUG_GRADE_CONDITION")).toBe("PAYMENT_CONDITION");
    expect(ruleBasisKind("BED_SHORT_STAY")).toBeNull();
  });
  it("ghi chú nêu rõ khuyến cáo/chống chỉ định không phải điều kiện thanh toán; vẫn là REVIEW_REQUIRED", () => {
    for (const c of ["DRUG_AGE_COLISTIN_UNDER_2_MONTHS", "LAB_INTERVAL_RANIBIZUMAB_28D"]) {
      const a = ruleAssurance(c); expect(a.outcome).toBe("REVIEW_REQUIRED"); expect(a.note).toContain("KHÔNG phải điều kiện thanh toán BHYT");
    }
    expect(ruleAssurance("DRUG_INDIC_ALENDRONATE_NOT_OSTEOPOROSIS").note).not.toContain("KHÔNG phải điều kiện thanh toán BHYT");
  });
  it("mọi quy tắc DRUG_CONTRA_/DRUG_DOSE_ trong catalog đều được phân loại (không bị bỏ sót)", () => {
    for (const r of buildRuleCatalog().filter((x) => /^(DRUG_CONTRA_|DRUG_DOSE_|DRUG_AGE_)/.test(x.code))) expect(ruleBasisKind(r.code), r.code).not.toBeNull();
  });
});
