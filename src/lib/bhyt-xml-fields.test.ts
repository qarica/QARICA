import { describe, expect, it } from "vitest";
import { XML_TABLES, XML_FIELD_NAMES, classifyHeaders, xmlFieldMeta, xmlFieldTables } from "./bhyt-xml-fields";
import { locateColumns } from "./bhyt-review-engine";

describe("danh mục chỉ tiêu XML (QĐ 3556 sửa 3176)", () => {
  it("có đủ 16 bảng và các chỉ tiêu then chốt, đúng kiểu/kích thước", () => {
    expect(XML_TABLES).toHaveLength(16);
    expect(XML_TABLES.reduce((n, t) => n + t.fields.length, 0)).toBeGreaterThan(450);
    for (const f of ["MA_LK", "MA_BN", "MA_GIUONG", "NGAY_YL", "NGAY_KQ", "NGAY_VAO", "NGAY_RA", "TYLE_TT_DV", "MUC_HUONG", "MA_LOAI_KCB", "MA_NHOM", "MA_BENH_CHINH", "MA_BENH_KT"]) expect(XML_FIELD_NAMES.has(f)).toBe(true);
    expect(xmlFieldMeta("MA_LK")?.[2]).toBe("100");
    expect(xmlFieldMeta("so_luong")?.[1]).toBe("N");
    expect(xmlFieldTables("MA_GIUONG").length).toBeGreaterThan(0);
  });
  it("nhận diện cột của file HIS theo tên chuẩn", () => {
    const c = classifyHeaders(["MA_LK", "ma bn", "Ngày KQ", "Cột lạ của HIS", "TYLE_TT_DV"]);
    expect(c.known).toEqual(["MA_LK", "MA_BN", "NGAY_KQ", "TYLE_TT_DV"]);
    expect(c.unknown).toContain("COT_LA_CUA_HIS");
  });
  it("bộ đọc dòng nhận các cột theo tên chuẩn QĐ 3556", () => {
    const cols = locateColumns(["MA_LK", "MA_BN", "MA_DICH_VU", "TEN_DICH_VU", "SO_LUONG", "DON_GIA_BV", "THANH_TIEN_BV", "NGAY_YL", "NGAY_KQ", "MA_GIUONG", "TYLE_TT_DV", "MUC_HUONG", "MA_NHOM", "MA_LOAI_KCB", "NGAY_VAO", "NGAY_RA", "TEN_KHOA", "MA_BENH"]);
    for (const f of ["case_ref", "patient_code", "item_code", "item_name", "quantity", "unit_price", "amount", "order_date", "result_date", "bed_code", "pay_ratio", "benefit_rate", "group_code", "visit_type", "admit_date", "discharge_date", "department", "icd"] as const) expect(cols[f], f).toBeDefined();
    expect(cols.order_date).toBe(7); expect(cols.result_date).toBe(8);
  });
});
