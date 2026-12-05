import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const api = readFileSync("src/app/api/document-publications/[id]/route.ts", "utf8");
const client = readFileSync("src/components/document-publications-client.tsx", "utf8");

describe("Cập nhật trực tiếp phiên bản đã phát hành (DIRECT_UPDATE)", () => {
  it("API chỉ cho văn bản PUBLISHED loại NEW, chặn khi còn yêu cầu đang xử lý", () => {
    expect(api).toContain('body.action === "DIRECT_UPDATE"');
    expect(api).toContain('current.stage !== "PUBLISHED" || current.request_type !== "NEW"');
    expect(api).toContain('.eq("target_document_id", id).neq("stage", "PUBLISHED")');
  });
  it("không cho lùi ngày hiệu lực và bắt buộc đổi lần phát hành", () => {
    expect(api).toContain("Ngày hiệu lực mới không được trước ngày hiệu lực hiện tại.");
    expect(api).toContain("Lần phát hành mới phải khác lần hiện tại.");
  });
  it("lưu file bản cũ, ghi lịch sử phiên bản và audit", () => {
    const fn = api.slice(api.indexOf("async function handleDirectUpdate"));
    expect(fn).toContain("archiveCurrentVersionFile");
    expect(fn).toContain("recordDocumentVersion");
    expect(fn).toContain("DOCUMENT_PUBLICATION_DIRECT_UPDATE");
  });
  it("route PATCH vẫn yêu cầu document_publication.manage", () => {
    expect(api).toContain('requireApiPermission("document_publication.manage")');
  });
  it("UI chỉ hiện nút cho người có quyền quản lý và văn bản đã phát hành", () => {
    expect(client).toContain('canManage && d.stage === "PUBLISHED"');
    expect(client).toContain('action: "DIRECT_UPDATE"');
  });
});
