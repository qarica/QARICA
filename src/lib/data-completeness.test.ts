import { describe, expect, it } from "vitest";
import { summarizeDataGaps, totalDataGaps } from "./data-completeness";

describe("dữ liệu còn thiếu", () => {
  it("chỉ đếm hồ sơ đang mở và tách theo loại thiếu", () => {
    const s = summarizeDataGaps({
      actions: [
        { workflow_status: "NOT_STARTED", assignee_user_id: null, assignee_group_id: null, due_date: null, lead_department_id: "d1" },
        { workflow_status: "NOT_STARTED", assignee_user_id: null, assignee_group_id: "g1", due_date: "2026-12-30", lead_department_id: "d1" },
        { workflow_status: "COMPLETED", assignee_user_id: null, due_date: null, lead_department_id: null },
      ],
      findings: [
        { workflow_status: "ESCALATED_TO_CAPA", owner_user_id: null, due_date: null, lead_department_id: "d1" },
        { workflow_status: "CLOSED", owner_user_id: null, due_date: null, lead_department_id: null },
      ],
      capas: [
        { workflow_status: "ROOT_CAUSE_ANALYSIS", owner_user_id: null, implementation_due_date: null, lead_department_id: "d1" },
        { workflow_status: "CLOSED", owner_user_id: null, implementation_due_date: null, lead_department_id: null },
      ],
    });
    expect(s[0]).toMatchObject({ key: "actions", total: 2, gaps: { owner: 1, due: 1, department: 0 } });
    expect(s[1]).toMatchObject({ key: "findings", total: 1, gaps: { owner: 1, due: 1, department: 0 } });
    expect(s[2]).toMatchObject({ key: "capas", total: 1, gaps: { owner: 1, due: 1, department: 0 } });
    expect(totalDataGaps(s)).toBe(6);
  });
  it("không có dữ liệu thì bằng 0", () => {
    expect(totalDataGaps(summarizeDataGaps({ actions: [], findings: [], capas: [] }))).toBe(0);
  });
});
