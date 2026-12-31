import { describe, expect, it } from "vitest";
import { DRUG_TT20_ICD_EXCLUDE, DRUG_TT20_ICD_INCLUDE } from "./bhyt-drug-tt20-icd.generated";
import { ICD_GUIDANCE } from "./bhyt-icd-guidance.generated";
import { DRUG_PAY_ITEMS } from "./bhyt-drug-pay-conditions.generated";
import { buildDrugCatalogIndex, LAB_DRUG_RULE_CODES, LAB_DRUG_RULE_GUIDE, runLabDrugChecks, type InteractionCatalogItem } from "./bhyt-lab-drug-rules";
import type { ReviewLine } from "./bhyt-review-engine";

const CODE = "DRUG_INDIC_TT20_ICD";
const item = (code: string, active: string, route: string, his_code?: string): InteractionCatalogItem => ({ kind: "DRUG_CATALOG", code, attrs: { variants: [{ active_ingredient: active, route, his_code }] } });
const line = (code: string, name: string, icd: string | null, extra: Partial<ReviewLine> = {}): ReviewLine => ({
  case_ref: "CASE-1", item_code: code, item_name: name, department: null, icd, quantity: 1, unit_price: 1000, amount: 1000, order_date: "2026-10-01", group_code: "4", ...extra,
});
const run = (lines: ReviewLine[], items: InteractionCatalogItem[]) => runLabDrugChecks(lines, undefined, items).filter((f) => f.rule_code === CODE);
const catalog = [item("40.400", "Bosentan", "Uống", "TRACLEER62"), item("40.900", "Pentoxifyllin", "Uống", "PENTO400"), item("40.549", "Atorvastatin", "Uống", "LIP100925"), item("40.123", "Rituximab", "Tiêm", "MABTH")];

describe("thuốc có điều kiện thanh toán theo nhóm bệnh (TT 20/2022)", () => {
  it("bảng sinh khớp file của phòng và ghi chú văn bản", () => {
    const sheet = ICD_GUIDANCE.filter((g) => g.kind === "THUOC" && g.sheet === "Thuốc có điều kiện thanh toán");
    expect(DRUG_TT20_ICD_INCLUDE.length + DRUG_TT20_ICD_EXCLUDE.length).toBe(sheet.length);
    for (const [stt, icd] of DRUG_TT20_ICD_INCLUDE) {
      const g = sheet.find((x) => x.stt === stt)!;
      expect(g.icd).toEqual([...icd]);
      expect(g.condDiff).toBeFalsy();
      expect(DRUG_PAY_ITEMS.some((d) => d.list === "TT20" && d.stt === stt)).toBe(true);
    }
    // Ghi chú chỉ dành cho trạm y tế xã/phòng khám (statin, insulin) không áp cho bệnh viện.
    const excluded = new Set(DRUG_TT20_ICD_EXCLUDE.map(([s]) => s));
    for (const s of [573, 578, 584, 786, 755]) expect(excluded.has(s)).toBe(true);
    expect(LAB_DRUG_RULE_CODES[CODE]).toBeTruthy();
    expect(LAB_DRUG_RULE_GUIDE[CODE].todo).toContain("không tự xác định tiền");
  });
  it("nhận biệt dược theo mã HIS → hoạt chất và báo khi ICD ngoài nhóm", () => {
    const f = run([line("TRACLEER62", "Tracleer 62,5mg", "I10")], catalog);
    expect(f).toHaveLength(1);
    expect(f[0].amount_at_risk).toBeNull();
    expect(f[0].description).toContain("STT 586");
    expect(f[0].description).toContain("I27.0");
  });
  it("không báo khi ICD thuộc nhóm được thanh toán", () => {
    expect(run([line("TRACLEER62", "Tracleer 62,5mg", "I27.0")], catalog)).toHaveLength(0);
    expect(run([line("PENTO400", "Pentoxifylline 400mg", "I73.9")], catalog)).toHaveLength(0);
  });
  it("không áp ghi chú chỉ dành cho trạm y tế xã", () => {
    expect(run([line("LIP100925", "Lipvar 20mg", "I10")], catalog)).toHaveLength(0);
  });
  it("thuốc đã có quy tắc viết riêng không bị báo hai lần", () => {
    const f = runLabDrugChecks([line("MABTH", "Mabthera 500mg", "I10")], undefined, catalog);
    expect(f.filter((x) => x.rule_code === CODE)).toHaveLength(0);
    expect(f.filter((x) => x.rule_code === "DRUG_INDIC_RITUXIMAB_NOT_NHL")).toHaveLength(1);
  });
  it("thuốc đã có quy tắc chỉ định LAB_NEED không bị báo hai lần", () => {
    const f = runLabDrugChecks([line("X2", "Alpha chymotrypsin 4,2mg uống", "I10")], undefined, []);
    expect(f.filter((x) => x.rule_code === CODE)).toHaveLength(0);
  });
  it("thiếu ICD thì không kết luận", () => {
    expect(run([line("TRACLEER62", "Tracleer 62,5mg", null)], catalog)).toHaveLength(0);
  });
  it("không có danh mục thì vẫn nhận theo tên hoạt chất", () => {
    expect(run([line("X1", "Bosentan 62,5mg", "I10")], [])).toHaveLength(1);
  });
  it("mã có hoạt chất mâu thuẫn thì không suy", () => {
    expect(buildDrugCatalogIndex([item("A", "Bosentan", "Uống"), item("A", "Paracetamol", "Uống")]).get("a")).toBeNull();
  });
});

describe("báo cáo thuốc chưa có quy tắc ICD", () => {
  it("chỉ tính đã có khi Rà soát thật sự kiểm", async () => {
    const { drugIcdCoverage } = await import("./bhyt-lab-drug-rules");
    expect(drugIcdCoverage({ active: "Bosentan", routes: [{ hits: [{ list: "TT20", stt: 586 }] }] })).toBe("RULE");
    expect(drugIcdCoverage({ active: "Rituximab", routes: [{ hits: [{ list: "TT20", stt: 400 }] }] })).toBe("RULE");
    expect(drugIcdCoverage({ active: "Atorvastatin", routes: [{ hits: [{ list: "TT20", stt: 573 }] }] })).toBe("NOT_APPLICABLE");
    expect(drugIcdCoverage({ active: "Ceftazidim + avibactam", routes: [{ hits: [{ list: "TT20", stt: 194 }] }] })).toBe("NONE");
  });
});
