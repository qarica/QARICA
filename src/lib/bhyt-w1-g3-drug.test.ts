import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { LEGAL_EXT, LOGIC_CHECK_EXT, LOGIC_REV_EXT } from "./bhyt-rule-ext-g3";
import { legalStatusOfBases } from "./bhyt-rule-legal";
import groups from "../../docs/bhyt/rule-groups.json";

// Nhóm g3 — đợt 1: đối chiếu VBHN 15/VBHN-BYT (đọc ảnh trang gốc 17/12/2026) với logic thuốc.
let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: `C${++n}`, item_name: name, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-01", ...o });
const run = (l: object[], rec?: EvidenceRecorder) => runLabDrugChecks(l as never, rec);
const codes = (l: object[]) => run(l).map((f) => f.rule_code);
const refCodes = (l: object[]) => runReferenceChecks(l as never, { items: [] as never }).map((f) => f.rule_code);

describe("g3 — nhóm ức chế acid: famotidin không có điều kiện thanh toán, giường hồi sức không kết luận (STT 675, 677, 682–685)", () => {
  const code = "DRUG_INDIC_ACID_SUPPRESSION_NO_GI_DX";
  it("pantoprazol với ICD ngoài tiêu hóa vẫn báo; ICD tiêu hóa hợp lệ không báo", () => {
    expect(codes([L("Pantoprazol 40mg tiêm", { icd: "J20" })])).toContain(code);
    expect(codes([L("Pantoprazol 40mg tiêm", { icd: "K29" })])).not.toContain(code);
  });
  it("famotidin không còn bị báo vì VBHN 15 STT 675 không nêu điều kiện thanh toán", () => {
    expect(codes([L("Famotidin 20mg", { icd: "J20" })])).not.toContain(code);
  });
  it("ca có giường hồi sức: không báo, ghi nhận chưa đánh giá được (dự phòng loét stress)", () => {
    const R = new EvidenceRecorder();
    const f = run([L("Pantoprazol 40mg tiêm", { icd: "J20" }), L("Giường Hồi sức tích cực", { group_code: "15" })], R).map((x) => x.rule_code);
    expect(f).not.toContain(code);
    const ev = R.finalize([])[code];
    expect(ev.insufficient).toBe(1);
    expect(ev.evaluated).toBe(0);
    expect(ev.reasons.join(" ")).toContain("Ca có giường hồi sức");
  });
  it("thiếu ICD: chưa đánh giá được, không báo", () => {
    expect(codes([L("Omeprazol 40mg")])).not.toContain(code);
  });
});

describe("g3 — chỉ định bổ sung theo VBHN 15", () => {
  it("Ginkgo STT 946: giảm thính lực H90 hợp lệ; ICD không liên quan báo", () => {
    expect(codes([L("Ginkgo biloba 120mg", { icd: "H90.3" })])).not.toContain("DRUG_INDIC_GINKGO_OUT_OF_SCOPE");
    expect(codes([L("Ginkgo biloba 120mg", { icd: "J20" })])).toContain("DRUG_INDIC_GINKGO_OUT_OF_SCOPE");
  });
  it("Tacrolimus STT 423: hội chứng thận hư N04, viêm thận lupus N08.5 hợp lệ", () => {
    expect(codes([L("Tacrolimus 1mg", { icd: "N04.1" })])).not.toContain("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE");
    expect(codes([L("Tacrolimus 1mg", { icd: "N08.5" })])).not.toContain("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE");
    expect(codes([L("Tacrolimus 1mg", { icd: "J20" })])).toContain("DRUG_INDIC_TACROLIMUS_OUT_OF_SCOPE");
  });
  it("Albumin STT 463: albumin máu ≤ 2,5 g/dl (kể cả g/L) thỏa điều kiện, không báo thiếu sốc/ARDS; lab > 2,5 vẫn báo", () => {
    const code = "DRUG_INDIC_ALBUMIN_NOT_SHOCK_ARDS";
    const inf = (o: object = {}) => L("Human Albumin 20% 100ml", { icd: "J20", group_code: "4", pay_ratio: 70, ...o });
    expect(codes([inf()])).toContain(code);
    expect(codes([L("Định lượng Albumin [Máu]", { result_value: 2.1, group_code: "1" }), inf()])).not.toContain(code);
    expect(codes([L("Định lượng Albumin [Máu]", { result_value: 21, group_code: "1" }), inf()])).not.toContain(code);
    expect(codes([L("Định lượng Albumin [Máu]", { result_value: 3.1, group_code: "1" }), inf()])).toContain(code);
    expect(codes([inf({ icd: "R57.2" })])).not.toContain(code);
  });
});

describe("g3 — tỷ lệ thanh toán: oxycodon 50% (STT 55) và lưu ý chuyển tiếp Điều 8 khoản 2", () => {
  const drug = (name: string, ratio: number, icd: string | null) => L(name, { icd, group_code: "4", pay_ratio: ratio });
  const f = (ls: object[]) => run(ls).filter((x) => x.rule_code === "DRUG_PAY_RATIO_OVER_CAP");
  it("oxycodon uống 100% vượt 50%; đúng 50% và 30% không báo (biên)", () => {
    expect(f([drug("Oxycodone 10mg uống", 100, "C34")]).length).toBe(1);
    expect(f([drug("Oxycodone 10mg uống", 50, "C34")]).length).toBe(0);
    expect(f([drug("Oxycodone 10mg uống", 30, "C34")]).length).toBe(0);
  });
  it("erlotinib/gefitinib/sorafenib vượt tỷ lệ: nêu quy định chuyển tiếp (người bệnh dùng trước 01/01/2015) thay vì kết luận chắc chắn", () => {
    const a = f([drug("Erlotinib 150mg", 100, "C34")]);
    expect(a.length).toBe(1);
    expect(a[0].description).toContain("Điều 8 khoản 2");
    expect(a[0].amount_at_risk).toBeNull();
    expect(f([drug("Gefitinib 250mg", 100, "C34")])[0].description).toContain("chuyển tiếp");
    expect(f([drug("Sorafenib 200mg", 100, "C22.0")])[0].description).toContain("01/01/2015");
  });
  it("thuốc ngoài danh sách chuyển tiếp (imatinib) không kèm lưu ý chuyển tiếp", () => {
    const a = f([drug("Imatinib 400mg", 100, "C92.1")]);
    expect(a.length).toBe(1);
    expect(a[0].description).not.toContain("Điều 8 khoản 2");
  });
});

describe("g3 — REF_LAB_ALBUMIN_ABOVE_THRESHOLD: nhánh sốc/ARDS và nhiều kết quả albumin", () => {
  const lab = (v: number, o: object = {}) => L("Định lượng Albumin [Máu]", { result_value: v, group_code: "1", ...o });
  const inf = (o: object = {}) => L("Albumin 20% 100ml", o);
  it("albumin máu > 2,5 không có sốc/ARDS: báo", () => { expect(refCodes([lab(3.1), inf()])).toEqual(["REF_LAB_ALBUMIN_ABOVE_THRESHOLD"]); });
  it("có mã sốc R57 hoặc ARDS J80: không báo (điều kiện thanh toán có nhánh sốc/ARDS)", () => {
    expect(refCodes([lab(3.1, { icd: "R57.2" }), inf({ icd: "R57.2" })])).toEqual([]);
    expect(refCodes([lab(3.1), inf({ icd: "J80" })])).toEqual([]);
  });
  it("nhiều kết quả: chỉ cần một kết quả ≤ 2,5 g/dl thì không báo; mọi kết quả > 2,5 mới báo", () => {
    expect(refCodes([lab(3.4, { order_date: "2026-03-02" }), lab(2.2, { order_date: "2026-03-01" }), inf()])).toEqual([]);
    expect(refCodes([lab(3.4, { order_date: "2026-03-02" }), lab(2.9, { order_date: "2026-03-01" }), inf()])).toEqual(["REF_LAB_ALBUMIN_ABOVE_THRESHOLD"]);
  });
  it("biên đúng 2,5 g/dl (và 25 g/L) không báo; không có kết quả thì không kết luận", () => {
    expect(refCodes([lab(2.5), inf()])).toEqual([]);
    expect(refCodes([lab(25), inf()])).toEqual([]);
    expect(refCodes([inf()])).toEqual([]);
  });
});

describe("g3 — bảng bổ sung chỉ chứa mã của nhóm và nhất quán", () => {
  const mine = new Set<string>((groups as unknown as { groups: Record<string, string[]> }).groups.g3);
  it("mọi khóa thuộc nhóm g3", () => {
    for (const k of [...Object.keys(LEGAL_EXT), ...Object.keys(LOGIC_CHECK_EXT), ...Object.keys(LOGIC_REV_EXT)]) expect(mine.has(k), k).toBe(true);
  });
  it("LOGIC_CHECK chỉ cho quy tắc đã có căn cứ ORIGINAL_READ; FULL không kèm gaps", () => {
    for (const [k, v] of Object.entries(LOGIC_CHECK_EXT)) {
      expect(legalStatusOfBases(LEGAL_EXT[k]), k).toBe("VERIFIED");
      if (v.status === "FULL") expect(v.gaps, k).toBe("");
      else expect(v.gaps.length, k).toBeGreaterThan(10);
    }
  });
});

describe("g3 — REF_GRADE_ZOLEDRONIC: ca có cả di căn xương và loãng xương (STT 93)", () => {
  const prof = (g: string) => [{ kind: "HOSPITAL_PROFILE", code: "GRADE", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: { grade: g } }] as never;
  const rc = (ls: object[], g: string) => runReferenceChecks(ls as never, { items: prof(g) }).map((f) => f.rule_code);
  const z = (icd: string) => L("Acid zoledronic 5mg/100ml", { icd, group_code: "4" });
  it("hạng II: chỉ loãng xương → báo; chỉ di căn xương → không báo; có cả hai → không báo sai", () => {
    expect(rc([z("M81.0")], "II")).toContain("REF_GRADE_ZOLEDRONIC");
    expect(rc([z("C79.5")], "II")).not.toContain("REF_GRADE_ZOLEDRONIC");
    expect(rc([z("C79.5;M81.0")], "II")).not.toContain("REF_GRADE_ZOLEDRONIC");
  });
  it("hạng III: di căn xương vẫn báo (chỉ ĐB/I/II); hạng I loãng xương không báo; thiếu hạng/ICD không kết luận", () => {
    expect(rc([z("C79.5")], "III")).toContain("REF_GRADE_ZOLEDRONIC");
    expect(rc([z("M81.0")], "I")).not.toContain("REF_GRADE_ZOLEDRONIC");
    expect(rc([z("J20")], "III")).not.toContain("REF_GRADE_ZOLEDRONIC");
    expect(runReferenceChecks([z("M81.0")] as never, { items: [] as never }).map((f) => f.rule_code)).not.toContain("REF_GRADE_ZOLEDRONIC");
  });
});
