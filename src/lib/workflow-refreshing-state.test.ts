import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const names = "external-assessment audit feedback fmea improvement-proposal finding incident improvement-project risk plan indicator safety-alert inspection".split(" ");

describe("Màn hình quy trình khóa nút trong lúc trang đang cập nhật", () => {
  for (const n of names) {
    it(n, () => {
      const s = readFileSync(`src/components/${n}-workflow-client.tsx`, "utf8");
      expect(s).toContain("useTransition");
      expect(s).not.toMatch(/(?<!startRefresh\(\(\) => )router\.refresh\(\)/);
      expect(s).not.toMatch(/disabled=\{busy(?!\|\|refreshing)[^A-Za-z]/);
    });
  }
});

describe("Tổng quan: thẻ Tình trạng CAPA đếm cả CAPA đã đóng", () => {
  it("nhóm Đã hiệu lực / đóng gồm EFFECTIVE và CLOSED", () => {
    const s = readFileSync("src/app/(app)/dashboard/page.tsx", "utf8");
    expect(s).toContain('DONE: capas.filter((x: any) => ["EFFECTIVE", "CLOSED"]');
    expect(s).toContain("Đã hiệu lực / đóng");
  });
});

describe("Việc khắc phục liên kết vẫn hiện người phụ trách khi hồ sơ đã chờ đóng", () => {
  it("nạp khoa và người phụ trách khi không còn quyền tạo việc", () => {
    const s = readFileSync("src/components/record-actions-panel.tsx", "utf8");
    expect(s).toContain("if (!canCreate) {");
    expect(s).toContain('.in("user_id", needUser)');
  });
});
