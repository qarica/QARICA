import { describe, expect, it } from "vitest";
import { auditActionLabel, auditTableLabel } from "./audit-labels";
describe("nhật ký hệ thống - nhãn tiếng Việt", () => {
  it("dịch hành động thành câu tiếng Việt, không còn mã thô", () => {
    expect(auditActionLabel("INCOMING_DOCUMENT_UPDATE")).toBe("Cập nhật công văn đến");
    expect(auditActionLabel("EMR_ITEM_PUBLISH")).toBe("Ban hành hạng mục EMR");
    expect(auditActionLabel("USER_CREATE")).toBe("Tạo người dùng");
  });
  it("mã lạ vẫn đọc được, không ném lỗi", () => {
    expect(auditActionLabel("FOO_BAR")).toBe("foo bar");
    expect(auditActionLabel("")).toBe("-");
  });
  it("dịch tên bảng, bảng lạ giữ tên bỏ gạch dưới", () => {
    expect(auditTableLabel("incoming_document_tasks")).toBe("Công việc công văn");
    expect(auditTableLabel("some_new_table")).toBe("some new table");
  });
});
