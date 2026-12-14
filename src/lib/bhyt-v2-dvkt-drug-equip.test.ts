import { describe, expect, it } from "vitest";
import { runNoticeChecks } from "./bhyt-notice-rules";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { referenceGaps, runReferenceChecks } from "./bhyt-reference-rules";
import type { ReviewLine } from "./bhyt-review-engine";
import type { ReferenceItem } from "./bhyt-reference-data";

const L = (case_ref: string, item_code: string, item_name: string, order_date: string | null = "2026-03-02", x: Partial<ReviewLine> = {}): ReviewLine => ({
  case_ref, item_code, item_name, order_date, department: null, icd: null, quantity: 1, unit_price: 100000, amount: 100000, ordering_staff: null, performing_staff: null, ...x,
});
const notice = (ls: ReviewLine[]) => runNoticeChecks(ls).map((f) => `${f.rule_code}:${f.risk_level}`);
const lab = (ls: ReviewLine[]) => runLabDrugChecks(ls).map((f) => f.rule_code);

describe("V2 – nội soi / TMH / xoang: chỉ ghép cùng ngày, cùng cơ quan", () => {
  const polypColon = "Nội soi cắt polyp đại trực tràng";
  const polypStomach = "Nội soi can thiệp cắt polyp dạ dày";
  const diag = "Nội soi đại trực tràng ống mềm không sinh thiết";
  it("ENDOSCOPY_DIAG_WITH_INTERVENTION", () => {
    expect(notice([L("A", "1", diag), L("A", "2", polypColon)])).toEqual(["ENDOSCOPY_DIAG_WITH_INTERVENTION:MEDIUM"]);
    expect(notice([L("A", "1", diag, "2026-03-01"), L("A", "2", polypColon, "2026-03-02")])).toEqual([]); // khác ngày
    expect(notice([L("A", "1", diag, null), L("A", "2", polypColon, null)])).toEqual([]); // thiếu ngày
    expect(notice([L("A", "1", diag), L("A", "2", polypStomach)])).toEqual([]); // dạ dày ≠ đại tràng
  });
  it("SINUS_SURGERY_WITH_NASAL_POLYP", () => {
    const s = "Phẫu thuật nội soi mở xoang hàm", p = "Phẫu thuật nội soi cắt polyp mũi";
    expect(notice([L("A", "1", s), L("A", "2", p)])).toEqual(["SINUS_SURGERY_WITH_NASAL_POLYP:MEDIUM"]);
    expect(notice([L("A", "1", s, "2026-03-01"), L("A", "2", p)])).toEqual([]);
    expect(notice([L("A", "1", s, null), L("A", "2", p, null)])).toEqual([]);
  });
  it("ENT_ENDOSCOPY_WITH_EAR_WAX", () => {
    const e = "Nội soi tai mũi họng", w = "Lấy nút biểu bì ống tai ngoài";
    expect(notice([L("A", "1", e), L("A", "2", w)])).toEqual(["ENT_ENDOSCOPY_WITH_EAR_WAX:MEDIUM"]);
    expect(notice([L("A", "1", e, "2026-03-01"), L("A", "2", w)])).toEqual([]);
    expect(notice([L("A", "1", e, null), L("A", "2", w, null)])).toEqual([]);
  });
});

describe("V2 – thuốc: allow/deny độc lập, chỉ áp cho dòng thuốc, thiếu ICD không kết luận", () => {
  const drug = (icd: string | null, name = "Diacerein 50mg", code = "T1") => L("A", code, name, "2026-03-02", { icd, group_code: "3" });
  it("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE", () => {
    expect(lab([drug("M17")])).toEqual([]);                       // trong chỉ định, không chống chỉ định
    expect(lab([drug("M15")])).toContain("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE"); // ngoài allow
    expect(lab([drug("M17;K74")])).toContain("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE"); // trúng deny dù có allow
    expect(lab([drug("K74")])).toContain("DRUG_CONTRA_DIACEREIN_OUT_OF_SCOPE");    // cả hai sai
    expect(lab([drug(null)])).toEqual([]);                        // thiếu ICD → không kết luận
  });
  it("dịch vụ kỹ thuật có tên chứa hoạt chất không bị tính là thuốc", () => {
    expect(lab([drug("M15", "Định lượng metformin trong máu", "02.0123.0001")]).filter((c) => c.startsWith("DRUG_"))).toEqual([]);
    expect(lab([drug("E10.1", "Metformin 500mg")])).toContain("DRUG_CONTRA_METFORMIN_CONTRAINDICATED");
    expect(lab([drug("E10.1", "Metformin 500mg", "02.0123.0001")]).filter((c) => c.startsWith("DRUG_"))).toEqual([]); // mã DVKT
  });
  it("LAB_NEED_* cần ICD: thiếu ICD ≠ không có chỉ định", () => {
    const tro = (icd: string | null) => L("A", "03.1", "Định lượng Troponin T", "2026-03-02", { icd });
    expect(lab([tro(null)])).not.toContain("LAB_NEED_TROPONIN_NO_CARDIAC");
    expect(lab([tro("K29")])).toContain("LAB_NEED_TROPONIN_NO_CARDIAC");
    expect(lab([tro("I21")])).not.toContain("LAB_NEED_TROPONIN_NO_CARDIAC");
  });
});

describe("V2 – thiết bị: hiệu lực theo ngày, bản ghi mâu thuẫn, thiếu tham chiếu", () => {
  const item = (kind: string, code: string, o: Partial<ReferenceItem> = {}): ReferenceItem => ({ kind, code, name: code, name_key: code, period: null, valid_from: null, valid_to: null, attrs: {}, ...o } as ReferenceItem);
  const line = (d: string | null, dev = "M1") => L("A", "02.0001", "Xét nghiệm", d, { device_code: dev });
  const run = (ls: ReviewLine[], items: ReferenceItem[]) => runReferenceChecks(ls, { items }).map((f) => f.rule_code);
  it("mã máy hết hiệu lực / chưa có hiệu lực tại ngày thực hiện", () => {
    const it1 = [item("EQUIPMENT", "M1", { valid_from: "2026-03-01", valid_to: "2026-12-31" })];
    expect(run([line("2026-03-02")], it1)).toEqual([]);
    expect(run([line("2026-02-28")], it1)).toEqual(["REF_EQUIP_UNKNOWN_DEVICE"]);
    expect(run([line("2027-01-01")], it1)).toEqual(["REF_EQUIP_UNKNOWN_DEVICE"]);
    expect(run([line(null)], it1)).toEqual([]); // thiếu ngày → không kết luận
    expect(run([line("2026-03-02", "ZZ")], it1)).toEqual(["REF_EQUIP_UNKNOWN_DEVICE"]); // không có trong danh mục
  });
  it("hai bản ghi cùng hiệu lực mâu thuẫn hạn kiểm định → không chọn tùy tiện", () => {
    const two = [item("EQUIPMENT", "M1", { attrs: { inspection_expiry: "2026-01-01" } }), item("EQUIPMENT", "M1", { attrs: { inspection_expiry: "2030-01-01" } })];
    expect(run([line("2026-03-02")], two)).toEqual([]);
    expect(run([line("2026-03-02")], [item("EQUIPMENT", "M1", { attrs: { inspection_expiry: "2026-01-01" } })])).toEqual(["REF_EQUIP_INSPECTION_EXPIRED"]);
  });
  it("EQUIP_REQUIRED explicit: có danh sách thì thiếu mã máy báo; không có thì không báo và referenceGaps nêu thiếu", () => {
    const noDev = L("A", "02.0001.0001", "Xét nghiệm", "2026-03-02");
    expect(run([noDev], [item("EQUIPMENT", "M1"), item("EQUIP_REQUIRED", "02.0001.0001")])).toEqual(["REF_EQUIP_NO_DEVICE"]);
    expect(run([noDev], [item("EQUIPMENT", "M1")])).toEqual([]);
    const gaps = referenceGaps([noDev], { items: [item("EQUIPMENT", "M1")] });
    expect(gaps.some((g) => g.rule_codes.includes("REF_EQUIP_NO_DEVICE"))).toBe(true);
    expect(referenceGaps([line("2026-03-02")], { items: [] }).some((g) => g.rule_codes.includes("REF_EQUIP_UNKNOWN_DEVICE"))).toBe(true);
  });
});
