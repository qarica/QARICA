import { describe, expect, it } from "vitest";
import { suggestIncomingAssignment } from "./incoming-document-assignment";

const row = (auth: string, dept: string | null, rec: string, due: string | null) => ({ issuing_authority: auth, department_id: dept, received_at: rec, due_date: due });

describe("suggestIncomingAssignment", () => {
  it("gợi ý khoa chiếm đa số và hạn trung vị theo cùng cơ quan", () => {
    const h = [row("Sở Y tế", "d1", "2026-01-01", "2026-01-08"), row("sở y tế", "d1", "2026-02-01", "2026-02-08"), row("Sở Y tế", "d2", "2026-03-01", "2026-03-11"), row("Bộ Y tế", "d9", "2026-03-01", "2026-03-02")];
    const s = suggestIncomingAssignment(h, "SỞ Y TẾ");
    expect(s?.departmentId).toBe("d1");
    expect(s?.dueDays).toBe(7);
    expect(s?.sample).toBe(3);
  });
  it("không gợi ý khi lịch sử quá ít hoặc cơ quan lạ", () => {
    expect(suggestIncomingAssignment([row("Sở Y tế", "d1", "2026-01-01", "2026-01-08")], "Sở Y tế")).toBeNull();
    expect(suggestIncomingAssignment([], "Sở Y tế")).toBeNull();
    expect(suggestIncomingAssignment([row("A", "d1", "2026-01-01", null), row("A", "d1", "2026-01-02", null)], "")).toBeNull();
  });
  it("không gợi ý khoa khi không khoa nào chiếm đa số", () => {
    const h = [row("X", "d1", "2026-01-01", null), row("X", "d2", "2026-01-02", null), row("X", "d3", "2026-01-03", null)];
    expect(suggestIncomingAssignment(h, "X")).toBeNull();
  });
  it("không gợi ý khoa khi hai khoa hoà nhau (50/50)", () => {
    const h = [row("Y", "d1", "2026-01-01", null), row("Y", "d2", "2026-01-02", null)];
    expect(suggestIncomingAssignment(h, "Y")).toBeNull();
  });
});
