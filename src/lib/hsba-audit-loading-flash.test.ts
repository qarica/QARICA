import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const client = readFileSync("src/components/hsba-record-audit-client.tsx", "utf8");
const itemsRoute = readFileSync("src/app/api/hsba-audit/checklist-items/route.ts", "utf8");

describe("Audit lâm sàng: chấm hồ sơ", () => {
  it("đang tải tiêu chí thì không báo bảng kiểm trống", () => {
    expect(client).toContain("loading={section.loading || section.loadedVersionId !== template.versionId}");
    expect(client).toContain("loadedVersionId: template.versionId");
  });
  it("tiêu chí mới đánh số từ 1", () => {
    expect(itemsRoute).toContain("sort_order: (count ?? 0) + 1");
  });
});

describe("Audit lâm sàng: sau khi lưu", () => {
  const overview = readFileSync("src/components/hsba-audit-overview-client.tsx", "utf8");
  it("không báo đã gửi khoa khi lỗi còn chờ bấm Gửi khoa", () => {
    expect(client).not.toContain("lỗi mới gửi khoa");
    expect(client).toContain('bấm "Gửi khoa" ở mục Lỗi cần xử lý');
  });
  it("làm mới số liệu Hôm nay sau khi lưu và sau khi xử lý lỗi", () => {
    expect(overview.match(/router\.refresh\(\)/g)?.length).toBe(2);
  });
});

describe("CAPA: chờ trang cập nhật sau mỗi bước", () => {
  const capa = readFileSync("src/components/capa-workflow-client.tsx", "utf8");
  it("khóa nút và báo đang cập nhật trong lúc trang làm mới", () => {
    expect(capa).toContain("startRefresh(()=>router.refresh())");
    expect(capa).toContain('refreshing?" Đang cập nhật trang...":""');
    expect(capa).not.toMatch(/disabled=\{busy(?!\|\|refreshing)/);
  });
});

describe("Công việc: chờ trang cập nhật sau mỗi bước", () => {
  const task = readFileSync("src/components/task-workflow-client.tsx", "utf8");
  it("nút giữ trạng thái đang cập nhật cho tới khi trang làm mới xong", () => {
    expect(task).toContain("const working = busy || refreshing;");
    expect(task).not.toContain("router.refresh();\n");
    expect(task).not.toMatch(/disabled=\{busy/);
  });
});
