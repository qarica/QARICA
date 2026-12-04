import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lỗi thực tế: Thư viện văn bản mất Khoa Dược vì danh sách chỉ lấy 300 văn bản mới nhất (tổng 395) → văn bản cũ của một số khoa bị cắt.
describe("Thư viện văn bản: đủ mọi văn bản đã phát hành", () => {
  const page = readFileSync("src/app/(app)/document-publications/page.tsx", "utf8");
  it("có truy vấn riêng lấy mọi văn bản PUBLISHED và gộp (khử trùng id) vào initialDocuments", () => {
    expect(page).toContain('.eq("stage", "PUBLISHED")');
    expect(page).toContain("mergedDocuments");
    expect(page).toContain("initialDocuments={mergedDocuments as any}");
  });
});

describe("Thư viện văn bản mobile: thẻ không đẩy rộng cột lưới (bị cắt mép phải)", () => {
  it("danh sách dùng cột minmax(0,1fr) để bảng Lịch sử bên trong không làm mọi thẻ tràn ngang", () => {
    const c = readFileSync("src/components/document-publications-client.tsx", "utf8");
    const i = readFileSync("src/components/incoming-documents-client.tsx", "utf8");
    expect(c).toContain(".dp-doc-list{display:grid;grid-template-columns:minmax(0,1fr);");
    expect(i).toContain(".doc-list{display:grid;grid-template-columns:minmax(0,1fr);");
  });
});

describe("Thư viện văn bản: thư mục đang mở nổi bật, tách khỏi dòng văn bản", () => {
  it("thư mục mở có class open: thanh tiêu đề nền xanh, danh sách văn bản thụt vào có vạch trái", () => {
    const c = readFileSync("src/components/document-publications-client.tsx", "utf8");
    expect(c).toContain('className={`dp-folder ${isOpen ? "open" : ""}`}');
    expect(c).toContain(".dp-folder.open>.dp-folder-head{background:var(--brand");
    expect(c).toContain(".dp-folder.open .dp-doc-list{");
  });
});
