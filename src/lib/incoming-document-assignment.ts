// Gợi ý khoa xử lý và hạn xử lý cho công văn đến mới (hàm thuần), dựa trên lịch sử công văn cùng cơ quan ban hành.
// Chỉ là gợi ý để người dùng xác nhận; không tự giao việc, không tự đổi dữ liệu.
export type IncomingHistoryRow = {
  received_at: string | null;
  issuing_authority: string | null;
  department_id: string | null;
  due_date: string | null;
};
export type AssignmentSuggestion = { departmentId: string | null; departmentShare: number; dueDays: number | null; sample: number };

export const ASSIGNMENT_MIN_SAMPLE = 2;

function norm(text?: string | null): string {
  return String(text ?? "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function dayNumber(iso?: string | null): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : null;
}

export function suggestIncomingAssignment(history: IncomingHistoryRow[], issuingAuthority: string): AssignmentSuggestion | null {
  const auth = norm(issuingAuthority);
  if (auth.length < 2) return null;
  const rows = history.filter((r) => norm(r.issuing_authority) === auth);
  if (rows.length < ASSIGNMENT_MIN_SAMPLE) return null;
  const counts = new Map<string, number>();
  for (const r of rows) if (r.department_id) counts.set(r.department_id, (counts.get(r.department_id) ?? 0) + 1);
  let departmentId: string | null = null;
  let best = 0;
  for (const [id, n] of counts) if (n > best) { best = n; departmentId = id; }
  const withDept = [...counts.values()].reduce((a, b) => a + b, 0);
  const departmentShare = withDept ? best / withDept : 0;
  const offsets: number[] = [];
  for (const r of rows) {
    const a = dayNumber(r.received_at);
    const b = dayNumber(r.due_date);
    if (a != null && b != null && b >= a) offsets.push(b - a);
  }
  offsets.sort((x, y) => x - y);
  const dueDays = offsets.length >= ASSIGNMENT_MIN_SAMPLE ? offsets[Math.floor((offsets.length - 1) / 2)] : null;
  // Chỉ gợi ý khoa khi có ít nhất 2 công văn đã giao và khoa đó chiếm đa số tuyệt đối (trên 50%; hoà thì không gợi ý).
  const deptOk = withDept >= ASSIGNMENT_MIN_SAMPLE && departmentShare > 0.5;
  if (!deptOk && dueDays == null) return null;
  return { departmentId: deptOk ? departmentId : null, departmentShare: deptOk ? departmentShare : 0, dueDays, sample: rows.length };
}
