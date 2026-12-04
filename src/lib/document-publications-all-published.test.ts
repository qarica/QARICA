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
