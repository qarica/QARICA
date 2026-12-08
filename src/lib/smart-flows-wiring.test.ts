import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");

describe("smart flows wiring", () => {
  it("cron chạy cả 4 hàm đồng bộ mới", () => {
    const cron = read("src/app/api/cron/sync-notifications/route.ts");
    for (const fn of ["syncSeriousIncidentChainForUser", "syncDataHealthForUser", "syncLeadershipDigestForUser", "syncIncomingDocMilestonesForUser"]) expect(cron).toContain(`${fn}(admin, userId)`);
  });
  it("nút Tạo CAPA từ mục Không đạt chỉ hiện với capa.manage", () => {
    const page = read("src/app/(app)/monitoring/[id]/page.tsx");
    expect(page).toContain('user.permissions.includes("capa.manage")');
    expect(page).toContain("Tạo CAPA từ mục Không đạt");
  });
});
