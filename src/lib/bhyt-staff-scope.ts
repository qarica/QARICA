import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";

// Người thực hiện làm kỹ thuật ngoài phạm vi hành nghề (TT 32/2023/TT-BYT). Phần tra phạm vi là hàm truyền vào
// (RPC qlcl_practice_scope_check_v1 theo hồ sơ hành nghề + danh mục kỹ thuật của tổ chức) nên quy tắc kiểm thử được không cần cơ sở dữ liệu.
export type ScopeStatus = { technique_id: string; status: string };
export type StaffScopeDeps = {
  resolvePractitioner: (code: string | null | undefined) => string | null;
  pl1Of: Map<string, string>;
  catalogId: Map<string, string>;
  checkScope: (practitionerId: string, techniqueIds: string[]) => Promise<ScopeStatus[]>;
};

export async function runStaffScopeChecks(lines: ReviewLine[], deps: StaffScopeDeps): Promise<FindingDraft[]> {
  const out: FindingDraft[] = [];
  const techByPractitioner = new Map<string, Map<string, ReviewLine[]>>();
  for (const l of lines) {
    const pid = deps.resolvePractitioner(l.performing_staff); const pl1 = deps.pl1Of.get(l.item_code.toLowerCase()); const tid = pl1 ? deps.catalogId.get(pl1.toLowerCase()) : undefined;
    if (!pid || !tid) continue;
    const m = techByPractitioner.get(pid) ?? new Map<string, ReviewLine[]>(); const occurrences = m.get(tid) ?? []; occurrences.push(l); m.set(tid, occurrences); techByPractitioner.set(pid, m);
  }
  for (const [pid, techs] of techByPractitioner) {
    const ids = [...techs.keys()];
    for (let offset = 0; offset < ids.length; offset += 300) {
    const requested = ids.slice(offset, offset + 300);
    const results = await deps.checkScope(pid, requested);
    const returned = new Set(results.map(r => r.technique_id));
    if (requested.some(id => !returned.has(id))) throw new Error("Kết quả tra phạm vi hành nghề chưa đầy đủ.");
    for (const r of results) {
      if (r.status !== "OUT_OF_SCOPE") continue;
      for (const l of techs.get(r.technique_id) ?? []) out.push({ case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: "REF_STAFF_OUT_OF_SCOPE", issue_type: "CAN_LAM_SANG_LAP", risk_level: "MEDIUM", item_code: l.item_code, item_name: l.item_name, order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: l.amount ?? null, description: `Kỹ thuật "${l.item_name}" không có trong phạm vi hành nghề đã cấu hình của người thực hiện (TT 32/2023/TT-BYT); cần văn bản cho phép của người chịu trách nhiệm chuyên môn (khoản 3 Điều 10 NĐ 96/2023) kèm chứng nhận đào tạo/chuyển giao kỹ thuật.` });
    }
    }
  }
  return out;
}
