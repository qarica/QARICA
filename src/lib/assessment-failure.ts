// Tiêu chí nào trong đợt tự đánh giá được coi là "Không đạt" để tạo CAPA.

export const ASSESSMENT_CAPA_LINK = "ASSESSMENT_CAPA";
// Giống kế hoạch cải tiến: kết quả Đạt/Không đạt = Không đạt; thêm thang điểm 1–5 (bộ 83, bộ 2.0) chấm mức 1 (chưa đạt mức tối thiểu).

export type FailureInput = { leveled?: string | null; result?: string | null; score?: number | null; scale5?: boolean };

const fold = (s: unknown) => String(s ?? "").normalize("NFC").trim().toLocaleLowerCase("vi").replace(/\s+/g, " ");

export function isFailedCriterion(x: FailureInput): boolean {
  if (String(x.leveled || "").toUpperCase() === "FAIL") return true;
  if (fold(x.result) === "không đạt") return true;
  if (x.scale5 && x.score != null && Number.isFinite(Number(x.score)) && Number(x.score) < 2) return true;
  return false;
}

export function capaTitle(code: string, title: string): string {
  const t = `Khắc phục tiêu chí ${code}${title ? `: ${title}` : ""}`.trim();
  return t.length > 200 ? `${t.slice(0, 197)}...` : t;
}

export function capaProblemStatement(p: { roundCode: string; roundTitle: string; code: string; title: string; resultText: string; note?: string | null }): string {
  const lines = [
    `Tiêu chí ${p.code}${p.title ? ` - ${p.title}` : ""} không đạt trong đợt ${p.roundCode}${p.roundTitle ? ` (${p.roundTitle})` : ""}.`,
    `Kết quả: ${p.resultText}.`,
  ];
  if (p.note && p.note.trim()) lines.push(`Nhận xét khi đánh giá: ${p.note.trim()}`);
  return lines.join("\n");
}
