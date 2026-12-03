import { describe, expect, it } from "vitest";
import { isSearchShortcut, normalizeQuery, parseSearchResults, safeInternalHref, shouldSearch } from "./global-search";

describe("tìm kiếm toàn cục", () => {
  it("chuẩn hóa khoảng trắng và chỉ tìm khi đủ 2 ký tự (khớp /api/search)", () => {
    expect(normalizeQuery("  sự   cố  ")).toBe("sự cố");
    expect(shouldSearch(" a ")).toBe(false);
    expect(shouldSearch("ab")).toBe(true);
  });
  it("chỉ chấp nhận đường dẫn nội bộ", () => {
    expect(safeInternalHref("/capa/123")).toBe("/capa/123");
    expect(safeInternalHref("//evil.com")).toBeNull();
    expect(safeInternalHref("https://evil.com")).toBeNull();
    expect(safeInternalHref("/\\evil")).toBeNull();
    expect(safeInternalHref(undefined)).toBeNull();
  });
  it("bỏ kết quả thiếu tiêu đề/đường dẫn hợp lệ", () => {
    const r = parseSearchResults({ results: [
      { id: "1", kind: "RECORD", label: "CAPA", title: "Rửa tay", code: "CAPA-1", href: "/capa/1" },
      { id: "2", kind: "RECORD", label: "X", title: "", href: "/x" },
      { id: "3", kind: "RECORD", label: "X", title: "Ngoài", href: "https://a.b" },
    ] });
    expect(r).toHaveLength(1);
    expect(r[0].code).toBe("CAPA-1");
    expect(parseSearchResults(null)).toEqual([]);
  });
  it("nhận Ctrl+K và Cmd+K, bỏ Alt+Ctrl+K", () => {
    expect(isSearchShortcut({ key: "k", ctrlKey: true, metaKey: false })).toBe(true);
    expect(isSearchShortcut({ key: "K", ctrlKey: false, metaKey: true })).toBe(true);
    expect(isSearchShortcut({ key: "k", ctrlKey: false, metaKey: false })).toBe(false);
    expect(isSearchShortcut({ key: "k", ctrlKey: true, metaKey: false, altKey: true })).toBe(false);
  });
});
