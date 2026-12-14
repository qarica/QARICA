import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runReferenceChecks } from "./bhyt-reference-rules";
import { equipRequiredActive, equipRequiredKey, equipRequiredStats, parseReferenceRows, REFERENCE_KINDS } from "./bhyt-reference-data";

let n = 0;
const L = (code: string, o: object = {}) => ({ case_ref: "LK1", patient_code: "BN1", department: null, icd: null, item_code: code, item_name: `DV ${code}`, quantity: 1, unit_price: 100, amount: 100, order_date: "2026-03-10", group_code: "2", ...o, _n: ++n });
const item = (kind: string, code: string | null, attrs: object = {}, o: object = {}) => ({ kind, code, name: null, name_key: null, period: null, valid_from: null, valid_to: null, attrs, ...o }) as never;
const rules = (l: object[], items: object[]) => runReferenceChecks(l as never, { items: items as never }).map((f) => f.rule_code);
const eq = [item("EQUIPMENT", "M1", {})];

describe("danh sách DVKT bắt buộc gửi kèm mã máy (EQUIP_REQUIRED)", () => {
  it("chưa cấu hình: không suy diễn nghĩa vụ mã máy từ nhóm chi phí", () => {
    expect(rules([L("01.0303.0001"), L("99.9999.0001", { device_code: "M1" })], eq)).toEqual([]);
  });
  it("đã cấu hình: chỉ báo mã nằm trong danh sách, dịch vụ khác không bị báo thừa", () => {
    const req = [item("EQUIP_REQUIRED", "01.0303.0001")];
    expect(rules([L("01.0303.0001"), L("02.0001.0002"), L("99.9999.0001", { device_code: "M1" })], [...eq, ...req])).toEqual(["REF_EQUIP_NO_DEVICE"]);
    expect(rules([L("02.0001.0002")], [...eq, ...req])).toEqual([]);
  });
  it("không phân biệt hoa thường, bỏ đuôi hậu tố HIS; có mã máy thì không báo", () => {
    const req = [item("EQUIP_REQUIRED", "01.0303.0001")];
    expect(equipRequiredKey("01.0303.0001_TB")).toBe("01.0303.0001");
    expect(rules([L("01.0303.0001_tb"), L("99.9999.0001", { device_code: "M1" })], [...eq, ...req])).toEqual(["REF_EQUIP_NO_DEVICE"]);
    expect(rules([L("01.0303.0001", { device_code: "M1" })], [...eq, ...req])).toEqual([]);
  });
  it("hiệu lực từ/đến theo ngày y lệnh", () => {
    const req = [item("EQUIP_REQUIRED", "01.0303.0001", {}, { valid_from: "2026-04-01", valid_to: "2026-12-31" })];
    expect(rules([L("01.0303.0001", { order_date: "2026-03-10" }), L("99.9999.0001", { device_code: "M1" })], [...eq, ...req])).toEqual([]);
    expect(rules([L("01.0303.0001", { order_date: "2026-05-10" }), L("99.9999.0001", { device_code: "M1" })], [...eq, ...req])).toEqual(["REF_EQUIP_NO_DEVICE"]);
    expect(rules([L("01.0303.0001", { order_date: "2027-01-01" }), L("99.9999.0001", { device_code: "M1" })], [...eq, ...req])).toEqual([]);
    expect(equipRequiredActive({ valid_from: "2026-04-01", valid_to: null }, null)).toBe(true);
  });
  it("toàn bộ dữ liệu thiếu mã máy: vẫn cảnh báo mã thuộc danh mục bắt buộc", () => {
    const req = [item("EQUIP_REQUIRED", "01.0303.0001")];
    expect(rules([L("01.0303.0001")], [...eq, ...req])).toEqual(["REF_EQUIP_NO_DEVICE"]);
  });
  it("đọc file: mã, tên TT23, tên phê duyệt, hiệu lực; thống kê trùng và lệch tên", () => {
    const r = parseReferenceRows("EQUIP_REQUIRED", [["STT", "MA_DVKT", "TEN_DVKT_TT23", "TEN_DVKT_PHE_DUYET"], [1, "01.0303.0001", "Siêu âm A", "Siêu âm A"], [2, "01.0303.0001", "Siêu âm A", "Siêu âm tim B"], [3, "", "x", "y"]]);
    expect(r.items).toHaveLength(2); expect(r.skipped).toBe(1);
    expect(equipRequiredStats(r.items)).toEqual({ unique_codes: 1, duplicate_rows: 1, name_differs: 1 });
    const d = parseReferenceRows("EQUIP_REQUIRED", [["Mã DVKT", "Hiệu lực từ", "Hiệu lực đến"], ["01.0001.0001", "2026-01-01", "2026-12-31"]]);
    expect(d.items[0]).toMatchObject({ valid_from: "2026-01-01", valid_to: "2026-12-31" });
  });
  it("cấu trúc: kind có trong danh sách, migration mở rộng check, route nhận hiệu lực và thống kê", () => {
    expect(REFERENCE_KINDS).toContain("EQUIP_REQUIRED");
    expect(readFileSync("supabase/migrations/20261213000001_bhyt_equip_required_kind_v1.sql", "utf8")).toContain("'EQUIP_REQUIRED'");
    const api = readFileSync("src/app/api/bhyt-review/reference/route.ts", "utf8");
    for (const t of ["valid_from", "valid_to", "equipRequiredStats", "not_in_shared_codes", "technique_shared_codes"]) expect(api).toContain(t);
    const ui = readFileSync("src/components/bhyt-reference-panel.tsx", "utf8");
    for (const t of ["Hiệu lực từ", "Hiệu lực đến", "unique_codes", "not_in_shared_codes"]) expect(ui).toContain(t);
  });
});
