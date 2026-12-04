import { describe, expect, it } from "vitest";
import { buildDailyDigest, notificationKind } from "./notification-digest";

const now = new Date(2026, 11, 3, 14, 0, 0);
const today = new Date(2026, 11, 3, 8, 0, 0).toISOString();
const yesterday = new Date(2026, 11, 2, 20, 0, 0).toISOString();

describe("tóm tắt thông báo trong ngày", () => {
  it("phân loại theo tiêu đề", () => {
    expect(notificationKind("CAPA quá hạn").key).toBe("overdue");
    expect(notificationKind("Nhắc việc sắp đến hạn").key).toBe("due");
    expect(notificationKind("Chờ phê duyệt đề xuất").key).toBe("approve");
    expect(notificationKind("Thông báo chung").key).toBe("other");
  });
  it("chỉ tính chưa đọc trong ngày, nhóm khẩn xếp trước", () => {
    const d = buildDailyDigest([
      { title: "Việc quá hạn", priority: "HIGH", is_read: false, created_at: today },
      { title: "Việc quá hạn 2", priority: "NORMAL", is_read: false, created_at: today },
      { title: "Được giao việc", priority: "NORMAL", is_read: false, created_at: today },
      { title: "Cũ", priority: "HIGH", is_read: false, created_at: yesterday },
      { title: "Đã đọc", priority: "HIGH", is_read: true, created_at: today },
    ], now);
    expect(d.total).toBe(3);
    expect(d.urgent).toBe(1);
    expect(d.groups.map((g) => g.key)).toEqual(["overdue", "assign"]);
    expect(d.groups[0]).toMatchObject({ total: 2, urgent: 1 });
  });
  it("không có thông báo thì rỗng", () => {
    expect(buildDailyDigest([], now)).toEqual({ total: 0, urgent: 0, groups: [] });
  });
});
