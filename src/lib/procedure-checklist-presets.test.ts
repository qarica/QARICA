import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROCEDURE_CHECKLIST_PRESETS, findProcedureChecklistPreset } from "./procedure-checklist-presets";

describe("Bảng kiểm quy trình kỹ thuật dựng sẵn", () => {
  it("mỗi mẫu có khóa/mã nguồn duy nhất, có nhóm và tiêu chí không rỗng", () => {
    const keys = PROCEDURE_CHECKLIST_PRESETS.map((p) => p.key);
    const codes = PROCEDURE_CHECKLIST_PRESETS.map((p) => p.sourceCode);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(codes).size).toBe(codes.length);
    for (const p of PROCEDURE_CHECKLIST_PRESETS) {
      expect(p.sections.length).toBeGreaterThan(0);
      for (const s of p.sections) {
        expect(s.items.length).toBeGreaterThan(0);
        for (const i of s.items) expect(i.content.trim().length).toBeGreaterThan(5);
      }
    }
  });
  it("có mẫu lọc máu", () => {
    expect(findProcedureChecklistPreset("HEMODIALYSIS")?.name).toContain("lọc máu");
  });
  it("API chỉ tạo bản nháp, cần checklists.manage và kiểm tra khoa/phòng cùng tổ chức", () => {
    const api = readFileSync("src/app/api/monitoring/templates/preset-procedure/route.ts", "utf8");
    expect(api).toContain('requireApiPermission("checklists.manage")');
    expect(api).toContain('status: "DRAFT"');
    expect(api).not.toContain('status: "PUBLISHED"');
    expect(api).toContain("department.organization_id !== caller.organization_id");
  });
});
