import { describe, expect, it } from "vitest";
import { classifyBasis, mayAttributeAmount, ruleAssurance, ruleBasis, ruleBasisKind } from "./bhyt-rule-assurance";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { drugRuleSource } from "./bhyt-lab-drug-rules";
import { readFileSync } from "node:fs";

// Loại căn cứ lấy từ NGUỒN THỰC TẾ của từng quy tắc (văn bản trích dẫn + vai trò), không suy từ tiền tố mã.
describe("ruleBasisKind theo nguồn thực tế", () => {
  it("điều kiện thanh toán / chống chỉ định / cảnh báo an toàn / hướng dẫn sử dụng được phân biệt", () => {
    expect(ruleBasisKind("DRUG_SAFETY_PAIR")).toBe("SAFETY_WARNING");
    expect(ruleBasisKind("DRUG_AGE_COLISTIN_UNDER_2_MONTHS")).toBe("CONTRAINDICATION");
    expect(ruleBasisKind("DRUG_SAFETY_ICD")).toBe("CONTRAINDICATION");
    expect(ruleBasisKind("LAB_INTERVAL_PALONOSETRON_7D")).toBe("USAGE_GUIDANCE");
    expect(ruleBasisKind("LAB_INTERVAL_RANIBIZUMAB_28D")).toBe("USAGE_GUIDANCE");
    expect(ruleBasisKind("DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS")).toBe("USAGE_GUIDANCE");
    expect(ruleBasisKind("DRUG_DOSE_OVER_LABEL_MAX")).toBe("USAGE_GUIDANCE");
    expect(ruleBasisKind("DRUG_PAY_RATIO_OVER_CAP")).toBe("PAYMENT_CONDITION");
    expect(ruleBasisKind("DRUG_AGE_MAX_METHYLPHENIDATE")).toBe("PAYMENT_CONDITION");
    expect(ruleBasisKind("REF_DRUG_GRADE_CONDITION")).toBe("PAYMENT_CONDITION");
    expect(ruleBasisKind("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE")).toBe("CONTRAINDICATION"); // CV 5543/QLD-ĐK không phải văn bản thanh toán
    expect(ruleBasisKind("BED_SHORT_STAY")).toBeNull();
  });
  it("KHÔNG suy từ tiền tố: DRUG_INDIC_* dẫn HDSD → hướng dẫn sử dụng; dẫn thông báo giám định → AUDIT_NOTICE; dẫn VBHN 15 → điều kiện thanh toán", () => {
    expect(ruleBasisKind("DRUG_INDIC_ALFUZOSIN_NOT_BPH")).toBe("USAGE_GUIDANCE");
    expect(ruleBasisKind("DRUG_INDIC_GALANMER_NOT_B12_ANEMIA")).toBe("AUDIT_NOTICE");
    expect(ruleBasisKind("DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS")).not.toBe("USAGE_GUIDANCE");
    expect(ruleBasisKind("DRUG_INDIC_GLUCOSAMINE_NOT_KNEE_OA")).toBe("PAYMENT_CONDITION");
    // cùng tiền tố DRUG_INDIC_, nguồn khác nhau → loại khác nhau
    const kinds = new Set(buildRuleCatalog().filter((x) => x.code.startsWith("DRUG_INDIC_")).map((x) => ruleBasisKind(x.code)));
    expect(kinds.size).toBeGreaterThan(1);
  });
  it("classifyBasis: thông báo sau kỳ giám định không bao giờ là điều kiện thanh toán dù có trích TT", () => {
    expect(classifyBasis("Thông báo sau kỳ giám định (Obikiton); TT 30/2018, TT 20/2022", "INDICATION").kind).toBe("AUDIT_NOTICE");
    expect(classifyBasis("Hướng dẫn sử dụng thuốc", "INDICATION").kind).toBe("USAGE_GUIDANCE");
    expect(classifyBasis("VBHN 15/VBHN-BYT STT 79 (ảnh trang gốc đã đối chiếu)", "INDICATION")).toMatchObject({ kind: "PAYMENT_CONDITION", verification: "ORIGINAL_READ" });
    expect(classifyBasis("VBHN 15/VBHN-BYT STT 79 (ảnh trang gốc đã đối chiếu), ICD do QARICA suy", "INDICATION").verification).toBe("PARTIAL");
    expect(classifyBasis("TT 30/2018/TT-BYT, TT 20/2022/TT-BYT", "INDICATION").verification).toBe("NONE");
    expect(classifyBasis("VBHN 15/VBHN-BYT STT 79 (ảnh trang gốc đã đối chiếu)", "CONTRAINDICATION").kind).toBe("CONTRAINDICATION");
  });
  it("chỉ điều kiện thanh toán đã đối chiếu bản chính (không còn ánh xạ/ngoại lệ chưa kiểm) mới được phép gắn tiền", () => {
    expect(mayAttributeAmount(null)).toBe(false);
    expect(mayAttributeAmount(ruleBasis("DRUG_SAFETY_PAIR"))).toBe(false);
    expect(mayAttributeAmount(ruleBasis("LAB_INTERVAL_RANIBIZUMAB_28D"))).toBe(false);
    expect(mayAttributeAmount(ruleBasis("REF_DRUG_GRADE_CONDITION"))).toBe(false); // ngoại lệ chuyên khoa chưa kiểm
    expect(mayAttributeAmount(classifyBasis("VBHN 15/VBHN-BYT STT 79 (ảnh trang gốc đã đối chiếu)", "PAYMENT"))).toBe(true);
  });
  it("ghi chú nêu rõ loại căn cứ; vẫn là REVIEW_REQUIRED", () => {
    for (const c of ["DRUG_AGE_COLISTIN_UNDER_2_MONTHS", "LAB_INTERVAL_RANIBIZUMAB_28D", "DRUG_SAFETY_PAIR"]) {
      const a = ruleAssurance(c); expect(a.outcome).toBe("REVIEW_REQUIRED"); expect(a.note).toContain("KHÔNG phải điều kiện thanh toán BHYT");
    }
    expect(ruleAssurance("DRUG_PAY_RATIO_OVER_CAP").note).not.toContain("KHÔNG phải điều kiện thanh toán BHYT");
  });
  it("mọi quy tắc thuốc có nguồn trong dữ liệu đều được phân loại; quy tắc thuốc không có nguồn khai báo bị liệt kê rõ", () => {
    const drugCodes = buildRuleCatalog().map((x) => x.code).filter((c) => /^(DRUG_|REF_DRUG_|REF_GRADE_)/.test(c));
    const missing = drugCodes.filter((c) => !drugRuleSource(c) && !ruleBasis(c));
    // Chỉ 2 mã không có nguồn văn bản cụ thể: nguồn nội bộ chưa xác minh và đối chiếu danh mục do tổ chức nạp (không phải căn cứ pháp lý)
    expect(missing.sort()).toEqual(["DRUG_P0_SOURCE_REVIEW", "REF_DRUG_NOT_IN_CATALOG"]);
  });
  it("mọi finding thuốc trong lab-drug-rules (trừ giá vượt trần đã tính theo dòng) đều truyền amount = null", () => {
    const src = readFileSync("src/lib/bhyt-lab-drug-rules.ts", "utf8");
    const bad = src.split("\n").filter((l) => /mk\([^)]*"(DRUG_[A-Z0-9_]+)"/.test(l) && !/, null\)/.test(l));
    expect(bad).toEqual([]);
  });
});
