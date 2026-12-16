// Tổng hợp kết quả cấp-đợt cho danh sách đợt tự đánh giá, và danh mục "Loại đợt".
// Hàm thuần để test được, không phụ thuộc DB hay React.

// Loại đợt: lưu mã, hiển thị nhãn. Mã PERIODIC / SYT_OFFICIAL đã có trong dữ liệu, PLAN do hàm tạo đợt từ kế hoạch ghi, nên giữ nguyên.
export const ROUND_TYPES = [
  { value: "PERIODIC", label: "Tự đánh giá định kỳ" },
  { value: "AD_HOC", label: "Tự đánh giá đột xuất" },
  { value: "SYT_OFFICIAL", label: "Sở Y tế đánh giá" },
  { value: "BYT_OFFICIAL", label: "Bộ Y tế đánh giá" },
  { value: "PLAN", label: "Theo kế hoạch" }, // mã mặc định khi đợt được tạo tự động từ kế hoạch
] as const;
export type RoundTypeCode = (typeof ROUND_TYPES)[number]["value"];
const ROUND_TYPE_LABEL = new Map<string, string>(ROUND_TYPES.map(t => [t.value, t.label]));
export const isRoundType = (v: unknown): v is RoundTypeCode => typeof v === "string" && ROUND_TYPE_LABEL.has(v);
// Giá trị cũ gõ tự do (vd "Tự đánh giá", "1", ".") vẫn hiển thị nguyên văn để không mất thông tin.
export function roundTypeLabel(v: string | null | undefined): string {
  const s = String(v ?? "").trim();
  return ROUND_TYPE_LABEL.get(s) ?? s;
}

// Một dòng criterion_assessments. Dữ liệu thật lưu kết quả theo nhiều kiểu:
// leveled_result PASS/FAIL/NA (TCCS, KSNK), result "Đạt"/"Không đạt", "Mức 1..5" (Bộ 2.0), "Không áp dụng",
// "Không đánh giá năm ...", hoặc chỉ có score (83TC, 48TC).
export type AssessmentResultRow = { result?: string | null; leveled_result?: string | null; score?: number | string | null };
export type ResultKind = "PASS" | "FAIL" | "NA" | "LEVEL" | "SCORED" | null;

const norm = (s: string) => s.normalize("NFC").trim().toLowerCase();
export function classifyResult(r: AssessmentResultRow): ResultKind {
  const leveled = String(r.leveled_result ?? "").trim().toUpperCase();
  if (leveled === "PASS" || leveled === "FAIL" || leveled === "NA") return leveled as ResultKind;
  const res = norm(String(r.result ?? ""));
  if (res === "đạt" || res === "dat") return "PASS";
  if (res === "không đạt" || res === "khong_dat" || res === "khong dat") return "FAIL";
  if (res === "không áp dụng" || res === "na" || res.startsWith("không đánh giá")) return "NA";
  if (/^mức\s*[1-5]$/.test(res)) return "LEVEL";
  if (r.score != null && String(r.score).trim() !== "" && Number.isFinite(Number(r.score))) return "SCORED";
  return null;
}

export type RoundResultSummary = { pass: number; fail: number; na: number; leveled: number; scored: number };
export const emptyRoundSummary = (): RoundResultSummary => ({ pass: 0, fail: 0, na: 0, leveled: 0, scored: 0 });
export function summarizeRoundResults(rows: AssessmentResultRow[]): RoundResultSummary {
  const s = emptyRoundSummary();
  for (const r of rows) {
    const k = classifyResult(r);
    if (k === "PASS") s.pass++; else if (k === "FAIL") s.fail++; else if (k === "NA") s.na++; else if (k === "LEVEL") s.leveled++; else if (k === "SCORED") s.scored++;
  }
  return s;
}

export type Tone = "slate" | "green" | "red" | "amber";
// Chỉ đếm số thật, không tự suy ra một "kết luận" cho cả đợt.
export function roundResultLabel(s: RoundResultSummary): { label: string; tone: Tone } {
  const parts: string[] = [];
  if (s.pass || s.fail) parts.push(`${s.pass} Đạt · ${s.fail} Không đạt`);
  if (s.leveled) parts.push(`${s.leveled} tiêu chí đã có mức`);
  if (s.scored) parts.push(`${s.scored} tiêu chí đã chấm điểm`);
  if (s.na && parts.length) parts.push(`${s.na} không áp dụng`);
  if (!parts.length) return { label: s.na ? `${s.na} không áp dụng` : "Chưa có kết quả", tone: "slate" };
  const tone: Tone = s.fail && s.pass ? "amber" : s.fail ? "red" : s.pass || s.leveled || s.scored ? "green" : "slate";
  return { label: parts.join(" · "), tone };
}
