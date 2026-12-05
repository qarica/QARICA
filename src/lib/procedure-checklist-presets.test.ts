import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROCEDURE_ANSWER_OPTIONS, PROCEDURE_CHECKLIST_PRESETS, findProcedureChecklistPreset, procedurePresetItemCount } from "./procedure-checklist-presets";

// Số tiêu chí "CHUẨN" theo từng nhóm trong biểu mẫu nguồn BM.20.QLCL.06–10.
const EXPECTED: Record<string, number[]> = {
  "BM.20.QLCL.08": [3, 1, 4, 2, 3, 7],
  "BM.20.QLCL.09": [2, 1, 4, 2, 5, 10],
  "BM.20.QLCL.10": [2, 1, 4, 2, 5, 10],
  "BM.20.QLCL.06": [3, 1, 4, 2, 9, 2, 13],
  "BM.20.QLCL.07": [3, 1, 4, 2, 10, 2, 14],
};

describe("Bảng kiểm quy trình kỹ thuật dựng sẵn (Khoa Lọc thận)", () => {
  it("5 biểu mẫu nguồn, khóa và mã nguồn duy nhất", () => {
    expect(PROCEDURE_CHECKLIST_PRESETS.map((p) => p.sourceCode).sort()).toEqual(Object.keys(EXPECTED).sort());
    expect(new Set(PROCEDURE_CHECKLIST_PRESETS.map((p) => p.key)).size).toBe(5);
  });
  it.each(PROCEDURE_CHECKLIST_PRESETS.map((p) => [p.sourceCode, p] as const))("%s: số tiêu chí từng nhóm khớp cột CHUẨN của biểu mẫu", (code, preset) => {
    expect(preset.sections.map((s) => s.items.length)).toEqual(EXPECTED[code]);
    for (const s of preset.sections) for (const item of s.items) expect(item.trim().length).toBeGreaterThan(5);
    expect(procedurePresetItemCount(preset)).toBe(EXPECTED[code].reduce((a, b) => a + b, 0));
  });
  it("thang Có/Không/Sai: Có đạt, Không và Sai cùng không đạt nhưng phân biệt được", () => {
    expect(PROCEDURE_ANSWER_OPTIONS.map((o) => o.label)).toEqual(["Có", "Không", "Sai"]);
    expect(PROCEDURE_ANSWER_OPTIONS.map((o) => o.value)).toEqual(["1", "0", "0"]);
  });
  it("tra cứu theo khóa", () => {
    expect(findProcedureChecklistPreset("HD_PREP_PATIENT")?.sourceCode).toBe("BM.20.QLCL.08");
    expect(findProcedureChecklistPreset("KHONG_CO")).toBeNull();
  });
  it("API chỉ tạo bản nháp, cần checklists.manage và kiểm tra khoa/phòng cùng tổ chức", () => {
    const api = readFileSync("src/app/api/monitoring/templates/preset-procedure/route.ts", "utf8");
    expect(api).toContain('requireApiPermission("checklists.manage")');
    expect(api).toContain('status: "DRAFT"');
    expect(api).not.toContain('status: "PUBLISHED"');
    expect(api).toContain("department.organization_id !== caller.organization_id");
    expect(api).toContain("checklist_item_options");
  });
});
