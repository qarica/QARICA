// Đếm hồ sơ ĐANG MỞ còn thiếu khoa phụ trách / người phụ trách / hạn xử lý.
// Chỉ-đọc, dùng cùng tập trạng thái "đã xong" với quality-priority-signals để không lệch số liệu dashboard.
import { ACTION_DONE, CAPA_CLOSED, FINDING_CLOSED } from "./quality-priority-signals";

type Row = Record<string, unknown>;
const status = (r: Row) => String(r.workflow_status ?? "").toUpperCase();
const blank = (v: unknown) => v === null || v === undefined || v === "";

export type GapKind = "owner" | "due" | "department";
export type GapSource = { key: "actions" | "findings" | "capas"; label: string; href: string; total: number; gaps: Record<GapKind, number> };

function count(rows: Row[], closed: Set<string>, owner: (r: Row) => boolean, due: (r: Row) => boolean, dept: (r: Row) => boolean) {
  const open = rows.filter((r) => !closed.has(status(r)));
  return {
    total: open.length,
    gaps: {
      owner: open.filter((r) => !owner(r)).length,
      due: open.filter((r) => !due(r)).length,
      department: open.filter((r) => !dept(r)).length,
    },
  };
}

export function summarizeDataGaps(input: { actions: Row[]; findings: Row[]; capas: Row[] }): GapSource[] {
  const a = count(input.actions, ACTION_DONE, (r) => !blank(r.assignee_user_id) || !blank(r.assignee_group_id), (r) => !blank(r.due_date), (r) => !blank(r.lead_department_id));
  const f = count(input.findings, FINDING_CLOSED, (r) => !blank(r.owner_user_id), (r) => !blank(r.due_date), (r) => !blank(r.lead_department_id));
  const c = count(input.capas, CAPA_CLOSED, (r) => !blank(r.owner_user_id), (r) => !blank(r.implementation_due_date), (r) => !blank(r.lead_department_id));
  return [
    { key: "actions", label: "Việc khắc phục", href: "/plans", ...a },
    { key: "findings", label: "Điểm chưa đạt", href: "/findings", ...f },
    { key: "capas", label: "CAPA", href: "/capa", ...c },
  ];
}

export function totalDataGaps(sources: GapSource[]): number {
  return sources.reduce((s, x) => s + x.gaps.owner + x.gaps.due + x.gaps.department, 0);
}
