import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { applyRuleSettings, buildRuleCatalog } from "./bhyt-rule-catalog";
import { RESPONSIBILITY_GROUPS, RULE_OWNER } from "./bhyt-rule-owner";
import { runDvktSuffixChecks, runEquipDeadlineChecks, runVtytTenderChecks, TENDER_RULE_CODES } from "./bhyt-vtyt-tender-rules";
import type { CatalogRow } from "./bhyt-vtyt-catalog";
import type { ReviewLine } from "./bhyt-review-engine";
import { importRouteSource } from "./bhyt-import-route-source";

const line = (o: Partial<ReviewLine>): ReviewLine => ({ case_ref: "C1", department: "K", icd: null, item_code: "VT1", item_name: "Vật tư", quantity: 1, unit_price: 100, amount: null, order_date: "2026-06-01", group_code: "10", ...o });
const row = (o: Partial<CatalogRow>): CatalogRow => ({ ma_cskcb: "F1", ma_cskcb_nguon: null, ma_vat_tu: "VT1", nhom_vat_tu: null, ten_nhom_vat_tu: null, ten_vat_tu: "VT", ma_hieu: null, quy_cach: null, hang_sx: null, nuoc_sx: null, don_vi_tinh: null, don_gia: 100, don_gia_bh: 100, tyle_tt_bh: 100, nha_thau: "A", tt_thau: null, so_qd_thau: "1/QĐ", tu_ngay: "2026-01-01", den_ngay: "2026-12-31", dvkt_codes: [], quy_dinh_thanh_toan: null, is_expired: false, ...o });
const codes = (d: { rule_code: string }[]) => d.map((x) => x.rule_code).sort();

describe("danh mục quy tắc v3: 6 quy tắc mới và phân nhóm trách nhiệm", () => {
  const cat = buildRuleCatalog();
  it("6 quy tắc mới có trong danh mục, đúng nhóm hiển thị, đúng mã chuyên đề, có hướng dẫn", () => {
    const by = new Map(cat.map((r) => [r.code, r]));
    expect(cat.length).toBe(404);
    expect(by.get("VTYT_TENDER_EXPIRED_AT_ORDER")).toMatchObject({ group: "labdrug", topic: "VT_DM" });
    expect(by.get("VTYT_OVER_DON_GIA_BH")).toMatchObject({ group: "labdrug", topic: "VT_AG" });
    expect(by.get("VTYT_OVERLAP_TENDER_MULTI_PRICE")).toMatchObject({ group: "labdrug", topic: "VT_AG" });
    expect(by.get("VTYT_DVKT_LINK_MISMATCH")).toMatchObject({ group: "core", topic: "VT_CC" });
    expect(by.get("DVKT_SUFFIX_CODE_CHECK")).toMatchObject({ group: "dq", topic: "DV_DL" });
    expect(by.get("EQUIP_INSPECTION_DEADLINE_2026")).toMatchObject({ group: "ref", topic: "DV_SQ" });
    for (const c of Object.keys(TENDER_RULE_CODES)) expect(by.get(c)?.guide.trim(), c).toBeTruthy();
  });
  it("mọi quy tắc trong danh mục đều có phân nhóm trách nhiệm hợp lệ, và không có nhóm thừa", () => {
    const ids = new Set<string>(RESPONSIBILITY_GROUPS.map((g) => g.id));
    expect(cat.filter((r) => !r.owner || !ids.has(r.owner)).map((r) => r.code)).toEqual([]);
    const known = new Set(cat.map((r) => r.code));
    expect(Object.keys(RULE_OWNER).filter((c) => !known.has(c))).toEqual([]);
  });
  it("quy tắc đã tắt trong cấu hình tổ chức thì không sinh phát hiện", () => {
    const d = runVtytTenderChecks([line({ order_date: "2027-03-01" })], [row({})]);
    expect(codes(d)).toEqual(["VTYT_TENDER_EXPIRED_AT_ORDER"]);
    expect(applyRuleSettings(d, [{ rule_code: "VTYT_TENDER_EXPIRED_AT_ORDER", enabled: false, risk_override: null }])).toEqual([]);
  });
});

describe("quy tắc đối chiếu danh mục VTYT trúng thầu", () => {
  it("chưa nạp danh mục thì không báo gì", () => {
    expect(runVtytTenderChecks([line({})], [])).toEqual([]);
  });
  it("ngày chỉ định trong hiệu lực, giá trong mức BHYT: không báo", () => {
    expect(runVtytTenderChecks([line({})], [row({})])).toEqual([]);
  });
  it("ngày ngoài hiệu lực thầu (sau khi hết hạn) bị báo; không báo thêm giá vì mã đã ngoài thầu", () => {
    const d = runVtytTenderChecks([line({ order_date: "2027-02-01", unit_price: 999 })], [row({})]);
    expect(codes(d)).toEqual(["VTYT_TENDER_EXPIRED_AT_ORDER"]);
    expect(d[0].description).toContain("hết hạn thầu");
  });
  it("đơn giá vượt DON_GIA_BH chỉ cảnh báo đối chiếu; không báo khi DON_GIA_BH = 0", () => {
    const d = runVtytTenderChecks([line({ unit_price: 150, quantity: 2, unit_price_basis: "BH" })], [row({ don_gia_bh: 100 })]);
    expect(codes(d)).toEqual(["VTYT_OVER_DON_GIA_BH"]); expect(d[0].amount_at_risk).toBeNull();
    expect(runVtytTenderChecks([line({ unit_price: 150, unit_price_basis: "BH" })], [row({ don_gia_bh: 0 })])).toEqual([]);
  });
  it("đơn giá là giá bệnh viện (BV): không so với DON_GIA_BH, ghi thiếu dữ liệu; giá BHYT vẫn báo", () => {
    const rec = new EvidenceRecorder();
    expect(runVtytTenderChecks([line({ unit_price: 150, unit_price_basis: "BV" })], [row({ don_gia_bh: 100 })], rec)).toEqual([]);
    expect(rec.finalize([])["VTYT_OVER_DON_GIA_BH"]).toMatchObject({ insufficient: 1, failed: 0 });
    expect(codes(runVtytTenderChecks([line({ unit_price: 150, unit_price_basis: "BH" })], [row({ don_gia_bh: 100 })]))).toEqual(["VTYT_OVER_DON_GIA_BH"]);
  });
  it("hai giai đoạn thầu cùng hiệu lực với giá khác nhau: báo nhiều giá; so DON_GIA_BH với mức cao nhất để không báo oan", () => {
    const rows = [row({ so_qd_thau: "1/QĐ", don_gia: 100, don_gia_bh: 100 }), row({ so_qd_thau: "2/QĐ", don_gia: 90, don_gia_bh: 90, tu_ngay: "2026-05-01" })];
    const d = runVtytTenderChecks([line({ unit_price: 100 })], rows);
    expect(codes(d)).toEqual(["VTYT_OVERLAP_TENDER_MULTI_PRICE"]);
  });
  it("một giai đoạn còn hiệu lực, giai đoạn kia đã hết: không báo nhiều giá", () => {
    const rows = [row({ den_ngay: "2026-03-01" }), row({ so_qd_thau: "2/QĐ", don_gia: 90, tu_ngay: "2026-05-01" })];
    expect(codes(runVtytTenderChecks([line({})], rows))).toEqual([]);
  });
  it("DVKT liên kết: ca có dịch vụ nhưng không trùng mã liên kết bị báo kèm quy định thanh toán; trùng (kể cả hậu tố _GT) thì không", () => {
    const r = row({ dvkt_codes: ["03.0001.0001", "03.0002.0002_GT"], quy_dinh_thanh_toan: "Mức thanh toán 1.000 đồng/1bộ." });
    const bad = runVtytTenderChecks([line({}), line({ item_code: "99.9999.9999", group_code: "1" })], [r]);
    expect(codes(bad)).toEqual(["VTYT_DVKT_LINK_MISMATCH"]); expect(bad[0].description).toContain("Mức thanh toán 1.000");
    expect(runVtytTenderChecks([line({}), line({ item_code: "03.0002.0002", group_code: "1" })], [r])).toEqual([]);
  });
  it("DVKT liên kết: file chỉ có vật tư (không có dịch vụ nào) thì bỏ qua, không báo hàng loạt", () => {
    expect(runVtytTenderChecks([line({})], [row({ dvkt_codes: ["03.0001.0001"] })])).toEqual([]);
  });
});

describe("DVKT_SUFFIX_CODE_CHECK và EQUIP_INSPECTION_DEADLINE_2026", () => {
  it("mã _TB/đuôi 0000 mà vẫn có giá > 0 bị báo; giá 0, mã _GT/_TT, thuốc/VTYT không bị báo", () => {
    const d = runDvktSuffixChecks([
      line({ item_code: "03.1.1_TB", group_code: "1", unit_price: 50 }), line({ item_code: "03.1.2_TT", group_code: "1", unit_price: 20 }),
      line({ item_code: "37.8000.0000", group_code: "7", unit_price: 10 }), line({ item_code: "03.1.3_GT", group_code: "7", unit_price: 10 }), line({ item_code: "X_TB", group_code: "10", unit_price: 5 }),
    ]);
    expect(d.map((x) => x.item_code).sort()).toEqual(["03.1.1_TB", "37.8000.0000"]);
  });
  const eq = (attrs: Record<string, unknown>) => [{ kind: "EQUIPMENT", code: "M1", name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs }] as never;
  it("máy nhập tay chưa có hạn kiểm định, dùng sau 31/12/2027 (TT 24/2026/TT-BYT) bị báo; có hạn, dùng trước mốc, hoặc máy từ TTBYT thì không", () => {
    const l = line({ device_code: "M1", order_date: "2028-01-05", group_code: "1" });
    expect(codes(runEquipDeadlineChecks([l], eq({})))).toEqual(["EQUIP_INSPECTION_DEADLINE_2026"]);
    expect(runEquipDeadlineChecks([l], eq({ inspection_expiry: "2027-12-31" }))).toEqual([]);
    expect(runEquipDeadlineChecks([{ ...l, order_date: "2027-12-31" }], eq({}))).toEqual([]);
    expect(runEquipDeadlineChecks([{ ...l, order_date: "2027-01-05" }], eq({}))).toEqual([]); // mốc cũ 31/12/2026 (TT 59/2025) đã hết hiệu lực
    expect(runEquipDeadlineChecks([l], eq({ source: "medical_equipment" }))).toEqual([]);
  });
});

describe("nối vào hệ thống (kiểm tra mã nguồn)", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("luồng nhập file chạy các quy tắc mới và nạp danh mục thầu theo mã trong file", () => {
    const r = importRouteSource();
    for (const f of ["runVtytTenderChecks", "runDvktSuffixChecks", "runEquipDeadlineChecks", "bhyt_vtyt_catalog"]) expect(r).toContain(f);
    expect(r.indexOf("runVtytTenderChecks(normLines")).toBeLessThan(r.indexOf("applyRuleSettings(collapsedRows.drafts"));
  });
  it("màn quy tắc có bộ lọc và cột xuất Excel Phân nhóm trách nhiệm", () => {
    const p = read("src/components/bhyt-rules-panel.tsx");
    expect(p).toContain('"Phân nhóm trách nhiệm"'); expect(p).toContain("RESPONSIBILITY_GROUPS");
  });
});
