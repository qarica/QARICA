import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROCEDURE_CHECKLIST_PRESETS, PROCEDURE_RESULT_MAPPING, findProcedureChecklistPreset, procedurePresetItemCount } from "./procedure-checklist-presets";

// Số tiêu chí "CHUẨN" theo từng nhóm trong biểu mẫu nguồn BM.20.QLCL.06–10.
const EXPECTED: Record<string, number[]> = {
  "BM.20.QLCL.08": [3, 1, 4, 2, 3, 7],
  "BM.20.QLCL.09": [2, 1, 4, 2, 5, 10],
  "BM.20.QLCL.10": [2, 1, 4, 2, 5, 10],
  "BM.20.QLCL.06": [3, 1, 4, 2, 9, 2, 13],
  "BM.20.QLCL.07": [3, 1, 4, 2, 10, 2, 14],
  // Mẫu dựng sẵn dùng chung (không thuộc một khoa): WHO Surgical Safety Checklist và quy chế kê đơn.
  "WHO-SSC": [6, 7, 5],
  "KE-DON": [4, 5, 3, 4],
};

describe("Bảng kiểm quy trình kỹ thuật dựng sẵn (Khoa Lọc thận)", () => {
  it("7 biểu mẫu nguồn (5 của Khoa Lọc thận + an toàn phẫu thuật WHO + quy chế kê đơn), khóa và mã nguồn duy nhất", () => {
    expect(PROCEDURE_CHECKLIST_PRESETS.map((p) => p.sourceCode).sort()).toEqual(Object.keys(EXPECTED).sort());
    expect(new Set(PROCEDURE_CHECKLIST_PRESETS.map((p) => p.key)).size).toBe(7);
  });
  it.each(PROCEDURE_CHECKLIST_PRESETS.map((p) => [p.sourceCode, p] as const))("%s: số tiêu chí từng nhóm khớp cột CHUẨN của biểu mẫu", (code, preset) => {
    expect(preset.sections.map((s) => s.items.length)).toEqual(EXPECTED[code]);
    for (const s of preset.sections) for (const item of s.items) expect(item.trim().length).toBeGreaterThan(5);
    expect(procedurePresetItemCount(preset)).toBe(EXPECTED[code].reduce((a, b) => a + b, 0));
  });
  it("ánh xạ Có/Không/Sai sang Đạt/Không đạt/Một phần của engine audit HSBA", () => {
    expect(PROCEDURE_RESULT_MAPPING.map((o) => o.result)).toEqual(["PASS", "FAIL", "PARTIAL"]);
    for (const p of PROCEDURE_CHECKLIST_PRESETS) expect(p.description).toContain("Sai = Một phần");
  });
  it("tra cứu theo khóa", () => {
    expect(findProcedureChecklistPreset("HD_PREP_PATIENT")?.sourceCode).toBe("BM.20.QLCL.08");
    expect(findProcedureChecklistPreset("KHONG_CO")).toBeNull();
  });
  it("API nằm trong Quản lý HSBA (QTKT nội trú), chỉ tạo bản nháp, cần hsba_audit.manage, không còn preset bên Giám sát", () => {
    const api = readFileSync("src/app/api/hsba-audit/checklist-templates/preset-qtkt/route.ts", "utf8");
    expect(api).toContain('requireApiPermission("hsba_audit.manage")');
    expect(api).toContain('"QTKT_NOI_TRU"');
    expect(api).toContain("qlcl_create_hsba_checklist_template_v1");
    expect(api).toContain("create_finding_on_partial: false");
    expect(api).not.toContain("PUBLISHED");
    expect(existsSync("src/app/api/monitoring/templates/preset-procedure/route.ts")).toBe(false);
    expect(readFileSync("src/app/(app)/monitoring/page.tsx", "utf8")).not.toContain("ProcedurePresetCreateClient");
  });
});
