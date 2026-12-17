import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Luồng gọn cho một người thao tác: nhận file BHXH → rà lỗi → ghi giải trình ngay trên dòng → tải file trả BHXH.
const ui = readFileSync("src/components/bhyt-review-client.tsx", "utf8");

describe("luồng BHYT gọn: rà và giải trình", () => {
  it("nhận file theo đúng loại giám định; danh sách trước giám định chỉ để xem", () => {
    expect(ui).toContain("Nhận file BHXH");
    expect(ui).toContain("Danh sách BHXH gửi trước giám định quý (chỉ xem nguy cơ)");
    expect(ui).toContain("Kết quả sau giám định quý (giải trình)");
    expect(ui).toContain("Thanh tra (giải trình)");
    expect(ui).not.toMatch(/IMPORT_KINDS[^;]*"OTHER"/);
  });

  it("ghi giải trình ngay trên dòng, chỉ cho khoản BHXH nêu chính thức, không lưu nội dung trống", () => {
    expect(ui).toContain('rowSource(x) === "official"');
    expect(ui).toContain("Lưu giải trình");
    expect(ui).toContain('status: "EXPLAINED", resolution_note: note');
    expect(ui).toContain("Cần ghi nội dung giải trình");
  });

  it("file giải trình chỉ cho lô phải giải trình; thao tác quản lý và lọc thêm được gấp lại", () => {
    expect(ui).toContain('statusSourceOf(b.kind) !== "official"');
    expect(ui).toContain("<summary>Thao tác cho quản lý");
    expect(ui).toContain("<summary>Lọc thêm</summary>");
  });

  it("thanh tra xuống trực tiếp không có file: ghi nhận ca thủ công là lựa chọn phụ trong khung nhận file", () => {
    const panel = ui.indexOf("Nhận file BHXH");
    expect(panel).toBeGreaterThan(-1);
    expect(ui.indexOf("Ghi nhận ca thủ công", panel)).toBeGreaterThan(panel);
  });
});
