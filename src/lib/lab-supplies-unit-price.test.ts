import { describe, expect, it } from "vitest";
import { formatMoney, lineAmount, parseUnitPrice } from "./lab-supplies";
import { buildReportSheets, buildStockSheets } from "./lab-supplies-export";

describe("Kho xét nghiệm — đơn giá & thành tiền", () => {
  it("đọc đơn giá nhập tay theo cách người Việt gõ", () => {
    expect(parseUnitPrice("")).toBeNull();
    expect(parseUnitPrice("5607")).toBe(5607);
    expect(parseUnitPrice("5.607")).toBe(5607);
    expect(parseUnitPrice("1.250.000")).toBe(1250000);
    expect(parseUnitPrice("5.607,5")).toBe(5607.5);
    expect(parseUnitPrice("1,250,000")).toBe(1250000);
    expect(parseUnitPrice("12,5")).toBe(12.5);
    expect(parseUnitPrice("2.000.000 ₫")).toBe(2000000);
    expect(parseUnitPrice("-1")).toBeUndefined();
    expect(parseUnitPrice("abc")).toBeUndefined();
  });
  it("thành tiền = số lượng × đơn giá; chưa có giá thì không tính", () => {
    expect(lineAmount(40000, 5607)).toBe(224280000);
    expect(lineAmount(20000, 5607)).toBe(112140000);
    expect(lineAmount(5, null)).toBeNull();
    expect(lineAmount(5, undefined)).toBeNull();
    expect(lineAmount(0, 100)).toBe(0);
  });
  it("định dạng tiền VNĐ", () => {
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(224280000)).toContain("224.280.000");
    expect(formatMoney(224280000)).toContain("₫");
  });
  it("báo cáo & tồn kho xuất Excel có cột đơn giá, thành tiền", () => {
    const report = buildReportSheets([{ code: "A", name: "A", unit: "ml", category: "REAGENT", opening: 1, receipts: 0, issues: 0, disposals: 0, adjustments: 0, closing: 1, unit_price: 10, opening_amount: 10, receipts_amount: 0, issues_amount: 0, closing_amount: 10 }], "2026-12-01", "2026-12-31")[0];
    expect(report.headers).toEqual(expect.arrayContaining(["Đơn giá (₫)", "Thành tiền tồn đầu", "Thành tiền nhập", "Thành tiền xuất", "Thành tiền tồn cuối"]));
    const stock = buildStockSheets([{ id: "1", code: "A", barcode: null, name: "A", category: "REAGENT", unit: "ml", manufacturer: null, storage_condition: null, min_stock: 0, unit_price: 10, expiry_warning_days: 30, is_active: true }], [{ lot_id: "l", item_id: "1", lot_number: "L1", expiry_date: null, balance: 3 }], "2026-12-02")[0];
    expect(stock.headers).toEqual(expect.arrayContaining(["Đơn giá (₫)", "Thành tiền tồn (₫)"]));
    expect(stock.rows[0]).toContain(30);
  });
});
