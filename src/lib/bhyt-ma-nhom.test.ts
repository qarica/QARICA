import { describe, expect, it } from "vitest";
import { __setMaNhomTableForTest, isBedGroup, isDrugGroup, isParaclinicalGroup, isProcedureGroup, isSupplyGroup, maNhomKind, normMaNhom } from "./bhyt-ma-nhom";
import { runChecks } from "./bhyt-review-engine";

describe("T02 – MỘT bảng phân loại MA_NHOM", () => {
  it("mã có căn cứ: 1 XN, 2 CĐHA, 3 TDCN (kể cả '01', ' 1 ', '1.0', số)", () => {
    expect(maNhomKind("1")).toBe("LAB"); expect(maNhomKind("02")).toBe("IMAGING"); expect(maNhomKind(" 3 ")).toBe("FUNCTIONAL"); expect(maNhomKind(1.0)).toBe("LAB");
    expect(normMaNhom("001")).toBe("1");
  });
  it("mã chưa xác minh / rỗng / lạ → UNKNOWN, không thuộc bất kỳ nhóm nào (không đoán)", () => {
    for (const g of ["4", "5", "7", "8", "9", "10", "14", "15", "99", "", null, undefined, "abc"]) {
      expect(maNhomKind(g)).toBe("UNKNOWN");
      expect(isDrugGroup(g) || isSupplyGroup(g) || isProcedureGroup(g) || isBedGroup(g) || isParaclinicalGroup(g)).toBe(false);
    }
  });
  it("mã 3 không đồng thời là thuốc và thăm dò chức năng; mã 9 không đồng thời là VTYT, PTTT và chăm sóc", () => {
    expect(isParaclinicalGroup("3")).toBe(true); expect(isDrugGroup("3")).toBe(false);
    expect(isSupplyGroup("9") || isProcedureGroup("9")).toBe(false);
  });
  it("mỗi mã đúng một loại khi bảng được cấu hình; khôi phục bảng gốc sau khi cấu hình", () => {
    __setMaNhomTableForTest({ "4": { kind: "DRUG" }, "9": { kind: "SUPPLY" } });
    try { expect(maNhomKind("4")).toBe("DRUG"); expect(maNhomKind("9")).toBe("SUPPLY"); expect(maNhomKind("1")).toBe("UNKNOWN"); }
    finally { __setMaNhomTableForTest(null); }
    expect(maNhomKind("4")).toBe("UNKNOWN"); expect(maNhomKind("1")).toBe("LAB");
  });
  it("mã nhóm chưa xác minh không kích hoạt rule thuốc/VTYT/giường sai", () => {
    const L = (o: object) => ({ case_ref: "LK1", patient_code: "BN1", department: "khoa a", icd: null, item_code: "99", item_name: "Thuốc A", quantity: 1, unit_price: 10, amount: 10, order_date: "2026-03-10", group_code: "3", _n: 1, ...o });
    expect(runChecks([L({})] as never, { priceCeiling: new Map(), icdRules: new Map(), approvedDepartments: new Map() }).map((f) => f.rule_code)).toEqual([]);
  });
});
