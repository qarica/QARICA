import { describe, expect, it } from "vitest";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { runLabDrugChecks } from "./bhyt-lab-drug-rules";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { runVtytTenderChecks } from "./bhyt-vtyt-tender-rules";
import type { CatalogRow } from "./bhyt-vtyt-catalog";
import { LEGAL_EXT, LOGIC_CHECK_EXT } from "./bhyt-rule-ext-g4";
import groups from "../../docs/bhyt/rule-groups.json";

// Nhóm g4 — VTYT/TBYT (VBHN 14/VBHN-BYT, TT 24/2025/TT-BYT, TT 15/2023/TT-BYT). Dữ liệu tổng hợp, không có dữ liệu người bệnh thật.
let n = 0;
const L = (name: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: "K", icd: null, item_code: `V${++n}`, item_name: name, group_code: "10", quantity: 1, unit_price: 100, amount: 100, order_date: "2025-10-01", discharge_date: "2025-10-03", admit_date: "2025-10-01", visit_type: "03", ...o });
const lab = (l: object[]) => { const R = new EvidenceRecorder(); const f = runLabDrugChecks(l as never, R); return { f, ev: R.finalize(f as never) }; };
const item = (kind: string, code: string, attrs: object = {}) => ({ kind, code, name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs }) as never;
const ref = (l: object[], items: object[]) => runReferenceChecks(l as never, { items: items as never, staff: undefined as never }).map((f) => f.rule_code);

describe("BLOOD_PRICE_OVER_MAX — TT 15/2023 Điều 3 và QĐ 3833/2024", () => {
  const blood = (o: object) => lab([L("Khối hồng cầu 250 ml", { group_code: "13", unit_price: 1_000_000, amount: 1_000_000, ...o })]);
  it("trước 19/12/2024: vượt giá tối đa + cộng thêm → cảnh báo, không quy tiền (khoản 10d/11 không giới hạn)", () => {
    const r = blood({ order_date: "2024-10-01" }); const f = r.f.find((x) => x.rule_code === "BLOOD_PRICE_OVER_MAX");
    expect(f).toBeTruthy(); expect(f?.amount_at_risk).toBeNull();
  });
  it("biên: đúng 658.000 + 244.000 = 902.000 không báo; 902.001 báo", () => {
    expect(blood({ order_date: "2024-10-01", unit_price: 902_000, amount: 902_000 }).f.map((x) => x.rule_code)).not.toContain("BLOOD_PRICE_OVER_MAX");
    expect(blood({ order_date: "2024-10-01", unit_price: 902_001, amount: 902_001 }).f.map((x) => x.rule_code)).toContain("BLOOD_PRICE_OVER_MAX");
  });
  it("từ 19/12/2024 (QĐ 3833 thay bảng giá, chưa đọc bản gốc) → không kết luận, ghi thiếu tham chiếu", () => {
    const r = blood({ order_date: "2024-12-19" });
    expect(r.f.map((x) => x.rule_code)).not.toContain("BLOOD_PRICE_OVER_MAX");
    expect(r.ev["BLOOD_PRICE_OVER_MAX"]).toMatchObject({ reference_missing: 1, failed: 0 });
  });
  it("trước hiệu lực 15/9/2023 không áp; thiếu ngày → thiếu dữ liệu", () => {
    expect(blood({ order_date: "2023-09-14" }).f.map((x) => x.rule_code)).not.toContain("BLOOD_PRICE_OVER_MAX");
    const r = blood({ order_date: null, discharge_date: null });
    expect(r.ev["BLOOD_PRICE_OVER_MAX"]).toMatchObject({ insufficient: 1 });
  });
});

describe("VTYT_IOL_OVER_PRICE_CAP — chỉ so số quỹ thanh toán (STT 153: 3.000.000 đ/cái)", () => {
  const iol = (o: object) => lab([L("Thủy tinh thể nhân tạo mềm", o)]);
  it("giá bệnh viện 5 triệu: không phải sai phạm (người bệnh chi trả chênh), ghi thiếu dữ liệu", () => {
    const r = iol({ unit_price: 5_000_000, amount: 5_000_000, unit_price_basis: "BV" });
    expect(r.f.map((x) => x.rule_code)).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
    expect(r.ev["VTYT_IOL_OVER_PRICE_CAP"]).toMatchObject({ insufficient: 1 });
  });
  it("quỹ thanh toán 4 triệu/cái x2 → báo, tiền = (4-3) x 2 triệu; đúng 3 triệu không báo", () => {
    const f = iol({ quantity: 2, fund_paid: 8_000_000, unit_price: 5_000_000, amount: 10_000_000 }).f.find((x) => x.rule_code === "VTYT_IOL_OVER_PRICE_CAP");
    expect(f?.amount_at_risk).toBe(2_000_000);
    expect(iol({ quantity: 2, fund_paid: 6_000_000 }).f.map((x) => x.rule_code)).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
  });
  it("ra viện trước 01/9/2025: không áp", () => {
    expect(iol({ fund_paid: 4_000_000, order_date: "2025-08-20", admit_date: "2025-08-20", discharge_date: "2025-08-25" }).f.map((x) => x.rule_code)).not.toContain("VTYT_IOL_OVER_PRICE_CAP");
  });
});

describe("VTYT_STENT_MULTI_PAYMENT — cận trên theo trần từng stent (TT 24/2025 Điều 1 khoản 3 điểm b)", () => {
  const stent = (q: number, paid: number | null, o: object = {}) => lab([L("Stent mạch vành phủ thuốc", { quantity: q, fund_paid: paid, unit_price: 36_000_000, amount: 36_000_000 * q, ...o })]);
  it("3 stent cùng ngày, quỹ trả 108 triệu > 66 triệu → báo MEDIUM, tiền vượt 42 triệu", () => {
    const f = stent(3, 108_000_000).f.find((x) => x.rule_code === "VTYT_STENT_MULTI_PAYMENT");
    expect(f?.risk_level).toBe("MEDIUM"); expect(f?.amount_at_risk).toBe(42_000_000);
  });
  it("biên: 2 stent quỹ trả đúng 54 triệu không báo; 5 stent trần 78 triệu (stent 5 không trả)", () => {
    expect(stent(2, 54_000_000).f.map((x) => x.rule_code)).not.toContain("VTYT_STENT_MULTI_PAYMENT");
    expect(stent(5, 78_000_000).f.map((x) => x.rule_code)).not.toContain("VTYT_STENT_MULTI_PAYMENT");
    expect(stent(5, 90_000_000).f.find((x) => x.rule_code === "VTYT_STENT_MULTI_PAYMENT")?.amount_at_risk).toBe(12_000_000);
  });
  it("thiếu số quỹ thanh toán → chỉ cảnh báo đối chiếu, không tiền, ghi thiếu dữ liệu", () => {
    const r = stent(2, null); const f = r.f.find((x) => x.rule_code === "VTYT_STENT_MULTI_PAYMENT");
    expect(f?.risk_level).toBe("LOW"); expect(f?.amount_at_risk).toBeNull();
    expect(r.ev["VTYT_STENT_MULTI_PAYMENT"]).toMatchObject({ insufficient: 1 });
  });
  it("hai lần can thiệp khác ngày, mỗi lần 1 stent 36 triệu: không báo vượt", () => {
    const r = lab([L("Stent mạch vành phủ thuốc", { order_date: "2025-10-01", fund_paid: 36_000_000 }), L("Stent mạch vành phủ thuốc", { order_date: "2025-10-02", fund_paid: 36_000_000 })]);
    expect(r.f.map((x) => x.rule_code)).not.toContain("VTYT_STENT_MULTI_PAYMENT");
  });
});

describe("VTYT_TOTAL_OVER_45_SALARY — tính theo mức cột 5, loại thiết bị có tỷ lệ (Y-90)", () => {
  const f45 = (l: object[]) => lab(l).f.filter((x) => x.rule_code === "VTYT_TOTAL_OVER_45_SALARY");
  it("stent phủ thuốc giá mua 40 triệu: chỉ tính mức 36 triệu → 36 + 60 = 96 < 105,3 triệu không báo", () => {
    expect(f45([L("Stent mạch vành phủ thuốc", { unit_price: 40_000_000, amount: 40_000_000 }), L("Bộ vật tư khác", { amount: 60_000_000 })])).toEqual([]);
  });
  it("3 stent phủ thuốc + vật tư 50 triệu: chỉ 1 stent vào tổng (điểm c) → 86 triệu không báo", () => {
    expect(f45([L("Stent mạch vành phủ thuốc", { quantity: 3, unit_price: 40_000_000, amount: 120_000_000 }), L("Vật tư khác", { amount: 50_000_000 })])).toEqual([]);
  });
  it("hạt vi cầu Y-90 (tỷ lệ 40%) không tính vào trần; vượt thật vẫn báo", () => {
    expect(f45([L("Hạt vi cầu gắn đồng vị phóng xạ Y-90", { amount: 380_000_000 })])).toEqual([]);
    expect(f45([L("Van tim cơ học", { amount: 110_000_000 })]).length).toBe(1);
  });
});

describe("REF_VTYT_OVER_LIMIT — tổng số lượng cùng mã trong ca (VBHN 14 Điều 4 khoản 3)", () => {
  const items = [item("VTYT_CATALOG", "V9", { max_per_case: 2 })];
  it("hai dòng cùng mã, mỗi dòng 2 (tổng 4 > 2) → báo một lần, không quy tiền", () => {
    const r = runReferenceChecks([L("Chỉ", { item_code: "V9", quantity: 2 }), L("Chỉ", { item_code: "V9", quantity: 2 })] as never, { items: items as never, staff: undefined as never });
    expect(r.filter((f) => f.rule_code === "REF_VTYT_OVER_LIMIT").length).toBe(1);
    expect(r.find((f) => f.rule_code === "REF_VTYT_OVER_LIMIT")?.amount_at_risk).toBeNull();
  });
  it("biên: tổng đúng 2 không báo; ca khác không cộng dồn", () => {
    expect(ref([L("Chỉ", { item_code: "V9", quantity: 1 }), L("Chỉ", { item_code: "V9", quantity: 1 })], items)).not.toContain("REF_VTYT_OVER_LIMIT");
    expect(ref([L("Chỉ", { item_code: "V9", quantity: 2 }), L("Chỉ", { item_code: "V9", quantity: 2, case_ref: "LK2" })], items)).not.toContain("REF_VTYT_OVER_LIMIT");
  });
});

describe("VTYT_OVER_DON_GIA_BH — chỉ so khi biết đơn giá là giá BHYT", () => {
  const row = (o: Partial<CatalogRow> = {}) => ({ ma_cskcb: "F1", ma_cskcb_nguon: null, ma_vat_tu: "VT1", nhom_vat_tu: null, ten_nhom_vat_tu: null, ten_vat_tu: "VT", ma_hieu: null, quy_cach: null, hang_sx: null, nuoc_sx: null, don_vi_tinh: null, don_gia: 100, don_gia_bh: 100, tu_ngay: "2025-01-01", den_ngay: "2027-01-01", ...o }) as unknown as CatalogRow;
  const line = (o: object) => L("Vật tư", { item_code: "VT1", order_date: "2026-06-01", ...o }) as never;
  it("basis không xác định → không báo, ghi thiếu dữ liệu; basis BH vượt → báo", () => {
    const R = new EvidenceRecorder();
    expect(runVtytTenderChecks([line({ unit_price: 150 })], [row()], R)).toEqual([]);
    expect(R.finalize([])["VTYT_OVER_DON_GIA_BH"]).toMatchObject({ insufficient: 1 });
    expect(runVtytTenderChecks([line({ unit_price: 150, unit_price_basis: "BH" })], [row()]).map((x) => x.rule_code)).toEqual(["VTYT_OVER_DON_GIA_BH"]);
  });
});

describe("bảng ext g4 — khóa thuộc nhóm", () => {
  it("mọi khóa là mã quy tắc của g4", () => {
    const g4 = new Set((groups as { groups: Record<string, string[]> }).groups.g4);
    for (const k of [...Object.keys(LEGAL_EXT), ...Object.keys(LOGIC_CHECK_EXT)]) expect(g4.has(k), k).toBe(true);
  });
});
