import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { applyRuleSettings, buildRuleCatalog } from "./bhyt-rule-catalog";

const d = (rule_code: string, risk_level = "MEDIUM") => ({ case_ref: "A", rule_code, risk_level, item_code: "X" }) as never;

describe("danh mục quy tắc rà soát BHYT", () => {
  const cat = buildRuleCatalog();
  it("không trùng mã, mọi dòng có nhãn và nhóm, gồm các quy tắc mới", () => {
    expect(new Set(cat.map((r) => r.code)).size).toBe(cat.length);
    expect(cat.every((r) => r.label && r.group)).toBe(true);
    const codes = new Set(cat.map((r) => r.code));
    for (const c of ["PRICE_ABOVE_NQ", "XML_TOTAL_BALANCE", "BED_SHARED_UNDERPAID_RATIO", "XML_TOTAL_DRUG_VTYT_NOT_NULL", "XML_OUTPATIENT_TO_INPATIENT_RATE", "DVKT_TRANSFER_CLS_CODE_FORMAT", "VTYT_TOTAL_OVER_45_SALARY", "DQ_TREAT_DAYS_MISMATCH", "ADMIN_DRUG_DAYS_OVER_LIMIT"]) expect(codes.has(c)).toBe(true);
    expect(cat.length).toBeGreaterThan(100);
  });
  it("v2.1 + bộ chuyên đề v4: 30 quy tắc thuần HDSD tắt mặc định (7 quy tắc thuốc bật lại theo 27 chuyên đề BV); 32 quy tắc đã xoá không còn (KT64 khôi phục)", () => {
    const keep = ["DRUG_AGE_COLISTIN_UNDER_2_MONTHS", "DRUG_CONTRA_CALCIUM_VITAMIN_D_CONTRAINDICATED", "DRUG_CONTRA_CODEINE_ASTHMA_CONTRAINDICATED", "DRUG_CONTRA_CORYOL_CONTRAINDICATED", "DRUG_CONTRA_ETORICOXIB_CONTRAINDICATED", "DRUG_CONTRA_FLUOROQUINOLONE_EPILEPSY_CONTRAINDICATED", "DRUG_CONTRA_GELACTIVE_FORT_CONTRAINDICATED", "DRUG_CONTRA_GLICLAZIDE_METFORMIN_CONTRAINDICATED", "DRUG_CONTRA_IVABRADINE_CONTRAINDICATED", "DRUG_CONTRA_MELANOV_RENAL_CONTRAINDICATED", "DRUG_CONTRA_METFORMIN_CONTRAINDICATED", "DRUG_CONTRA_PHALINTOP_DIABETES_CONTRAINDICATED", "DRUG_CONTRA_TIOGA_CONTRAINDICATED", "DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED", "DRUG_CONTRA_URSODEOXYCHOLIC_CONTRAINDICATED", "DRUG_CONTRA_VITAMIN_3B_IN_MALIGNANCY", "DRUG_INDIC_ALFUZOSIN_NOT_BPH", "DRUG_INDIC_AMINOLEBAN_NOT_HEPATIC_ENCEPHALOPATHY", "DRUG_INDIC_AMPICILLIN_SULBACTAM_NO_INFECTION", "DRUG_INDIC_CALCIUM_SUPPLEMENT_NO_DEFICIENCY_DX", "DRUG_INDIC_CEFOTAXIME_GOLDCEFO_NO_INFECTION", "DRUG_INDIC_COMPOUND_NUTRITION_RENAL_ORAL", "DRUG_INDIC_GALANMER_NOT_B12_ANEMIA", "DRUG_INDIC_ITOPRIDE_NOT_GASTRITIS", "DRUG_INDIC_MECLOFENOXATE_OUT_OF_SCOPE", "DRUG_INDIC_OBIKITON_NOT_MALNUTRITION", "DRUG_INDIC_PROSTATE_HERBAL_NOT_BPH", "DRUG_MEGLUMIN_SUCCINATE_OVER_11_DAYS", "DRUG_P0_SOURCE_REVIEW", "REF_LAB_METFORMIN_LOW_EGFR"];
    const gone = ["DQ_LAST_ORDER_FAR_BEFORE_DISCHARGE", "BED_DAILY_TURNOVER_OVER_6", "EXAM_CHRONIC_UNDER_3W", "DRUG_AGE_MAX_DIACEREIN", "DRUG_ANTIBIOTIC_OUTPATIENT_MULTI_EPISODE", "DRUG_INDIC_ESOMEPRAZOLE_PAYMENT_CONDITION", "DRUG_INDIC_MYCOPHENOLATE_NOT_TRANSPLANT", "LAB_INTERVAL_LIVER_ENZYME_90D_CHRONIC", "LAB_INTERVAL_UACR_90D", "REF_DRUG_WRONG_GRADE", "REF_GRADE_ZOLEDRONIC", "REF_LAB_ALBUMIN_ABOVE_THRESHOLD", "ADMIN_EXAM_OVER_65_PER_DESK", "ADMIN_SARS_COV2_UNNAMED", "DVKT_BLADDER_RECORD", "DVKT_BRAF_RECORD", "DVKT_CHEST_DRAIN_REPEAT", "DVKT_COMPLEX_RF_RECORD", "DVKT_CORONARY_SUPPORT", "DVKT_EGFR_RECORD", "DVKT_KRAS_RECORD", "DVKT_LAB_OUTPATIENT_REPEAT", "DVKT_LUNG_SUPPORT", "DVKT_OUTPATIENT_REPEAT", "DVKT_SLEEP_SUPPORT", "DVKT_SWALLOW_SUPPORT", "DENGUE_NS1_AND_ANTIBODY", "ENDOSCOPY_DIAG_WITH_INTERVENTION", "HD_AND_HDF_SAME_MONTH", "TOPIC_CANDIDATE_REVIEW", "UTEROTONIC_WITH_NORMAL_DELIVERY", "REF_FILM_OVER_STOCK"];
    const by = new Map(cat.map((r) => [r.code, r]));
    expect(keep).toHaveLength(30);
    expect(gone).toHaveLength(32);
    for (const c of keep) expect(by.get(c)?.default_enabled, c).toBe(false);
    for (const c of gone) expect(by.has(c), c).toBe(false);
    for (const c of ["DRUG_CONTRA_DICLOFENAC_CONTRAINDICATED", "DRUG_DOSE_OVER_LABEL_MAX", "DRUG_INDIC_GABAPENTIN_PREGABALIN_OUT_OF_SCOPE", "DRUG_INDIC_SGLT2_NOT_DM_CKD_HF", "DRUG_INDIC_SILYMARIN_NOT_LIVER", "DRUG_SAFETY_AGE", "DRUG_SAFETY_ICD", "DVKT_BIOPSY_WITHOUT_PATHOLOGY", "DRUG_CLAVULANIC_OVER_200MG", "DRUG_SR_XR_MR_SPLIT_DOSE"]) expect(by.get(c)?.default_enabled, c).toBe(true);
    expect(cat.filter((r) => !r.default_enabled).map((r) => r.code).sort()).toEqual([...keep].sort());
  });
  it("quy tắc có hướng dẫn thì hiện hướng dẫn", () => {
    expect(cat.find((r) => r.code === "BED_SHARED_UNDERPAID_RATIO")?.guide).toContain("50");
  });
});

describe("áp cấu hình quy tắc theo tổ chức", () => {
  it("không có cấu hình thì giữ nguyên", () => {
    const x = [d("A"), d("B")];
    expect(applyRuleSettings(x, [])).toEqual(x);
  });
  it("quy tắc tắt mặc định bị loại khi chưa có cấu hình; tổ chức bật lại thì giữ", () => {
    const x = [d("A"), d("DRUG_AGE_COLISTIN_UNDER_2_MONTHS")];
    expect(applyRuleSettings(x, []).map((f) => f.rule_code)).toEqual(["A"]);
    expect(applyRuleSettings(x, [{ rule_code: "DRUG_AGE_COLISTIN_UNDER_2_MONTHS", enabled: true, risk_override: null }]).map((f) => f.rule_code)).toEqual(["A", "DRUG_AGE_COLISTIN_UNDER_2_MONTHS"]);
  });
  it("tắt quy tắc loại phát hiện, đổi mức nguy cơ, quy tắc khác giữ nguyên", () => {
    const out = applyRuleSettings([d("A"), d("B"), d("C", "LOW")], [{ rule_code: "A", enabled: false, risk_override: null }, { rule_code: "B", enabled: true, risk_override: "HIGH" }]);
    expect(out.map((f) => `${f.rule_code}:${f.risk_level}`)).toEqual(["B:HIGH", "C:LOW"]);
  });
});

describe("ranh giới quyền route cấu hình quy tắc", () => {
  const src = readFileSync("src/app/api/bhyt-review/rule-settings/route.ts", "utf8");
  it("đọc dùng bhyt_review.view, ghi dùng bhyt_review.manage", () => {
    const get = src.slice(src.indexOf("export async function GET"), src.indexOf("export async function PUT"));
    const put = src.slice(src.indexOf("export async function PUT"));
    expect(get).toContain('bhytApiContext("bhyt_review.view")');
    expect(put).toContain('bhytApiContext("bhyt_review.manage")');
  });
});

describe("nhóm quy tắc", () => {
  it("không nhóm nào trống (nhóm cụ thể đứng trước nhóm DVKT chung)", () => {
    const n: Record<string, number> = {};
    for (const r of buildRuleCatalog()) n[r.group] = (n[r.group] ?? 0) + 1;
    for (const g of ["labdrug", "pttt", "ref", "admin", "dvkt", "notice"]) expect(n[g] ?? 0).toBeGreaterThan(0);
  });
});
