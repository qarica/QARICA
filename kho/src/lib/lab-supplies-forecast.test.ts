import { describe, expect, it } from "vitest";
import { forecastItem, forecastNeedsAttention, summarizeIssues } from "./lab-supplies-forecast";

const mv = (code: string, type: string, delta: number, date: string) => ({ code, type, delta, date });

describe("dự báo tồn kho", () => {
  it("chỉ tính phiếu xuất dùng trong cửa sổ 60 ngày, bỏ nhập/hủy/điều chỉnh", () => {
    const m = summarizeIssues([
      mv("A", "ISSUE", -10, "2026-11-30"),
      mv("A", "ISSUE", -20, "2026-10-20"),
      mv("A", "RECEIPT", 100, "2026-11-30"),
      mv("A", "DISPOSAL", -5, "2026-11-30"),
      mv("A", "ISSUE", -50, "2026-08-01"),
    ], "2026-12-03");
    expect(m.get("A")).toEqual({ quantity: 30, issues: 2 });
  });
  it("ước tính số ngày còn lại và số lượng đề xuất đặt", () => {
    const f = forecastItem({ total: 12, minStock: 5, quantity: 60, issues: 4 });
    expect(f.dailyUsage).toBe(1);
    expect(f.daysLeft).toBe(12);
    expect(f.suggestedOrder).toBe(23);
    expect(forecastNeedsAttention(f)).toBe(true);
  });
  it("không dự báo khi chưa đủ lịch sử", () => {
    const f = forecastItem({ total: 12, minStock: 0, quantity: 60, issues: 1 });
    expect(f.daysLeft).toBeNull();
    expect(forecastNeedsAttention(f)).toBe(false);
  });
  it("tồn dư dả thì không cảnh báo", () => {
    const f = forecastItem({ total: 500, minStock: 0, quantity: 60, issues: 5 });
    expect(f.suggestedOrder).toBe(0);
    expect(forecastNeedsAttention(f)).toBe(false);
  });
  it("bỏ qua ngày không hợp lệ và ngày tương lai", () => {
    expect(summarizeIssues([mv("A", "ISSUE", -1, "xx"), mv("A", "ISSUE", -1, "2027-01-01")], "2026-12-03").size).toBe(0);
  });
});
