import { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { matchTopicCandidates } from "./bhyt-manual-topics";

// Chuyên đề "cần hồ sơ ngoài dòng chi phí" (25 bộ lọc trong bhyt-manual-topics.ts) chạy TRONG engine chính, kết quả lưu cùng lô.
// Không kết luận xuất toán, không có số tiền (amount_at_risk = null): chỉ trỏ đúng dòng chi phí cần đối chiếu hồ sơ gốc.
// Khử trùng: một dòng chi phí chỉ nhận MỘT phát hiện chuyên đề (gộp nhiều chuyên đề), và bị bỏ nếu quy tắc khác của engine
// đã phát hiện trên chính dòng đó (cùng line_id, hoặc cùng ca + mã dịch vụ + ngày y lệnh) — tránh cảnh báo kép.
export const TOPIC_CANDIDATE_RULE_LABEL = {
  TOPIC_CANDIDATE_REVIEW: "Chuyên đề cần đối chiếu hồ sơ ngoài dòng chi phí (bộ lọc ứng viên)",
} as const;
const RC = "TOPIC_CANDIDATE_REVIEW";

export function runTopicCandidateChecks(lines: ReviewLine[], existing: FindingDraft[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(RC);
  const byLine = new Set(existing.map((f) => f.line_id).filter(Boolean) as string[]);
  const byKey = new Set(existing.map((f) => `${f.case_ref.toLowerCase()}|${f.item_code.toLowerCase()}|${f.order_date ?? ""}`));
  const { matches } = matchTopicCandidates(lines);
  const perLine = new Map<ReviewLine, typeof matches>();
  for (const m of matches) perLine.set(m.line, [...(perLine.get(m.line) ?? []), m]);
  const out: FindingDraft[] = [];
  for (const [l, ms] of perLine) {
    if ((l.line_id && byLine.has(l.line_id)) || byKey.has(`${l.case_ref.toLowerCase()}|${l.item_code.toLowerCase()}|${l.order_date ?? ""}`)) continue;
    out.push({
      line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code: RC,
      issue_type: "KHAC", risk_level: "LOW", item_code: l.item_code, item_name: l.item_name, amount_at_risk: null, order_date: l.order_date,
      ordering_staff: l.ordering_staff, performing_staff: l.performing_staff,
      description: `Chuyên đề cần đối chiếu hồ sơ: ${ms.map((m) => `${m.id} ${m.title} — ${m.proof}`).join(" | ")}. Không kết luận xuất toán; không có số tiền.`,
    });
  }
  // Bằng chứng trung thực: chỉ dòng của ca có mã ca và một người bệnh mới được bộ lọc xét; dòng thiếu mã ca hoặc thuộc ca lẫn nhiều người bệnh = CHƯA đánh giá.
  // Không còn ghi "1 dòng đã đạt" khi không có dòng nào được xét. Kết quả không có ứng viên không phải là kết luận "đạt" của chuyên đề (đây là cảnh báo, báo cáo không bao giờ PASS).
  const patientsOfCase = new Map<string, Set<string>>();
  for (const l of lines) { if (!l.case_ref.trim()) continue; const set = patientsOfCase.get(l.case_ref) ?? new Set<string>(); const p = l.patient_code?.trim(); if (p) set.add(p); patientsOfCase.set(l.case_ref, set); }
  let evaluated = 0, insufficient = 0;
  for (const l of lines) { if (!l.case_ref.trim() || (patientsOfCase.get(l.case_ref)?.size ?? 0) > 1) insufficient++; else evaluated++; }
  if (evaluated) R.ok(RC, evaluated);
  if (insufficient) R.noData(RC, "Dòng thiếu mã ca hoặc ca gồm nhiều mã người bệnh: bộ lọc chuyên đề không xét", insufficient);
  return out;
}
