import { describe, expect, it } from "vitest";
import { __setMaNhomTableForTest, isBedGroup, isDrugGroup, isParaclinicalGroup, isProcedureGroup, isSupplyGroup, maNhomKind, normMaNhom } from "./bhyt-ma-nhom";
import { runChecks } from "./bhyt-review-engine";

describe("T02 – MỘT bảng phân loại MA_NHOM", () => {
  it("mã có căn cứ: 1 XN, 2 CĐHA, 3 TDCN (kể cả '01', ' 1 ', '1.0', số)", () => {
    expect(maNhomKind("1")).toBe("LAB"); expect(maNhomKind("02")).toBe("IMAGING"); expect(maNhomKind(" 3 ")).toBe("FUNCTIONAL"); expect(maNhomKind(1.0)).toBe("LAB");
    expect(normMaNhom("001")).toBe("1");
  });
  it("bảng mặc định phủ đủ các nhóm trong PL3 QĐ 5937 (nguồn thứ cấp) + mã 19 (QĐ 3176)", () => {
    const exp: Record<string, string> = { "1": "LAB", "2": "IMAGING", "3": "FUNCTIONAL", "4": "DRUG", "7": "BLOOD", "8": "PROCEDURE", "10": "SUPPLY", "12": "TRANSPORT", "13": "EXAM", "14": "BED", "15": "BED", "16": "BED", "17": "BLOOD", "18": "PROCEDURE", "19": "OTHER" };
    for (const [c, k] of Object.entries(exp)) expect(maNhomKind(c)).toBe(k);
    expect(isDrugGroup("4") && isSupplyGroup("10") && isProcedureGroup("8") && isProcedureGroup("18") && isBedGroup("15")).toBe(true);
  });
  it("mã không có trong bảng nguồn (5, 6, 9, 11, >19), rỗng, lạ → UNKNOWN, không thuộc nhóm nào (không đoán)", () => {
    for (const g of ["5", "6", "9", "11", "20", "99", "", null, undefined, "abc"]) {
      expect(maNhomKind(g)).toBe("UNKNOWN");
      expect(isDrugGroup(g) || isSupplyGroup(g) || isProcedureGroup(g) || isBedGroup(g) || isParaclinicalGroup(g)).toBe(false);
    }
  });
  it("mã 3 là thăm dò chức năng, không phải thuốc", () => { expect(isParaclinicalGroup("3")).toBe(true); expect(isDrugGroup("3")).toBe(false); });
  it("tổ chức có thể cấu hình bảng riêng cho mã chưa có trong nguồn; khôi phục sau đó", () => {
    expect(maNhomKind("9", { "9": { kind: "SUPPLY" } })).toBe("SUPPLY");
    __setMaNhomTableForTest({ "9": { kind: "SUPPLY" } });
    try { expect(maNhomKind("9")).toBe("SUPPLY"); expect(maNhomKind("1")).toBe("UNKNOWN"); } finally { __setMaNhomTableForTest(null); }
    expect(maNhomKind("1")).toBe("LAB");
  });
  it("mã nhóm lạ không kích hoạt rule thuốc/VTYT/giường sai", () => {
    const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "khoa a", icd: null, item_code: "99", item_name: "Thuốc A", quantity: 1, unit_price: 10, amount: 10, order_date: "2026-03-10", group_code: "99", _n: 1, ...o });
    expect(runChecks([L({})] as never, { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() }).map((f) => f.rule_code)).toEqual([]);
  });
});
