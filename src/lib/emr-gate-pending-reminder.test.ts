import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emrGatePendingSummary, mondayKey } from "./emr-gate-pending";

const base = { is_go_live_gate: true, status: "DONE", evidence_url: null, verified_at: null, category: "HE_THONG" } as const;

describe("Nhắc Go-live gate đã hoàn thành nhưng chưa PASS", () => {
  it("đếm đúng: thiếu minh chứng, chờ xác minh; bỏ qua gate chưa DONE, đã PASS, không phải gate, Biểu mẫu Nháp", () => {
    const s = emrGatePendingSummary([
      { ...base },
      { ...base, evidence_url: "  " },
      { ...base, evidence_url: "https://x", verified_at: null },
      { ...base, evidence_url: "https://x", verified_at: "2026-12-01T00:00:00Z" },
      { ...base, status: "IN_PROGRESS" },
      { ...base, is_go_live_gate: false },
      { ...base, category: "BIEU_MAU", publish_status: "DRAFT" },
    ]);
    expect(s).toEqual({ missingEvidence: 2, awaitingVerify: 1, total: 3 });
  });
  it("mondayKey trả về thứ Hai của tuần (khoá chống gửi trùng trong tuần)", () => {
    expect(mondayKey("2026-12-03")).toBe("2026-11-30");
    expect(mondayKey("2026-11-30")).toBe("2026-11-30");
    expect(mondayKey("2026-12-06")).toBe("2026-11-30");
    expect(mondayKey("2026-12-07")).toBe("2026-12-07");
  });
  it("chỉ nhắc, không tự xác minh/sửa gate; chỉ người có emr.manage; cron và route đều gọi", () => {
    const src = readFileSync("src/lib/notification-sync.ts", "utf8");
    const fn = src.slice(src.indexOf("export async function syncEmrGatePendingForUser"), src.indexOf("// --- Monitoring (5S)"));
    expect(fn).toContain('userHasPermission(admin, userId, "emr.manage")');
    expect(fn).not.toMatch(/\.update\(|verified_at\s*[:=]\s*new Date|\.delete\(/);
    expect(readFileSync("src/app/api/cron/sync-notifications/route.ts", "utf8")).toContain("syncEmrGatePendingForUser(admin, userId)");
    expect(readFileSync("src/app/api/notifications/sync-emr-reminders/route.ts", "utf8")).toContain("syncEmrGatePendingForUser(admin, auth.user.id)");
  });
});
