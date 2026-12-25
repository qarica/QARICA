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
