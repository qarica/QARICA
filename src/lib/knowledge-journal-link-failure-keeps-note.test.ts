import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lỗi thật (PR #465/#469 cũ, làm lại trên main 16/12/2026): ghi chú "Theo quyền hồ sơ liên kết" đã được
// POST /api/knowledge lưu thành công, nhưng nếu bước POST /links sau đó lỗi (thiếu quyền hồ sơ, sai Record ID)
// thì cả thao tác ném lỗi: ghi chú không hiện trong danh sách, form vẫn mở với nội dung cũ, người dùng tưởng
// chưa lưu và bấm lưu lại, tạo ghi chú trùng.
describe("Sổ tay cá nhân: ghi chú đã lưu vẫn hiển thị khi liên kết hồ sơ thất bại", () => {
  const source = readFileSync("src/components/knowledge-journal-client.tsx", "utf8");
  const create = source.slice(source.indexOf("async function createNote"), source.indexOf("async function archive"));

  it("thêm ghi chú vào danh sách và đóng form TRƯỚC bước liên kết hồ sơ", () => {
    const shown = create.indexOf("setNotes(prev=>[note,...prev])");
    const closed = create.indexOf("setShowComposer(false)");
    const link = create.indexOf('"/api/knowledge/"+note.id+"/links"');
    expect(shown).toBeGreaterThan(-1);
    expect(link).toBeGreaterThan(-1);
    expect(shown).toBeLessThan(link);
    expect(closed).toBeLessThan(link);
  });

  it("lỗi liên kết được bắt riêng và báo rõ ghi chú đã lưu, không ném ra khối lưu chung", () => {
    const linkBlock = create.slice(create.indexOf('if(visibility==="LINKED_RECORD"'));
    expect(linkBlock).toContain("catch(linkError)");
    expect(linkBlock).toContain("Ghi chú đã được lưu nhưng liên kết hồ sơ thất bại");
    expect(create).not.toContain("Đã tạo ghi chú nhưng không liên kết được hồ sơ.");
  });
});
