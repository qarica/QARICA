// Gợi ý hồ sơ có thể trùng (hàm thuần). Chỉ để người dùng cân nhắc trước khi lưu; không chặn lưu, không gộp hồ sơ.

export type DuplicateCandidate = { id: string; record_code: string; title: string; owner_department_id: string | null; created_at: string; lifecycle_status?: string | null };
export type DuplicateQuery = { title: string; departmentId?: string | null; dateIso?: string | null };
export type DuplicateMatch = DuplicateCandidate & { score: number; reasons: string[] };

export const DUPLICATE_WINDOW_DAYS = 30;
export const DUPLICATE_MIN_SCORE = 3;

function dayNumber(iso?: string | null): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : null;
}

function tokens(text: string): Set<string> {
  const base = (text || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu, " ");
  return new Set(base.split(/\s+/).filter((w) => w.length >= 3));
}

export function titleSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let common = 0;
  for (const w of ta) if (tb.has(w)) common += 1;
  return common / (ta.size + tb.size - common);
}

export function rankDuplicates(candidates: DuplicateCandidate[], query: DuplicateQuery, limit = 5): DuplicateMatch[] {
  const q = dayNumber(query.dateIso);
  const out: DuplicateMatch[] = [];
  for (const c of candidates) {
    const reasons: string[] = [];
    let score = 0;
    if (query.departmentId && c.owner_department_id === query.departmentId) { score += 2; reasons.push("cùng khoa/phòng"); }
    const d = dayNumber(c.created_at);
    if (q !== null && d !== null) {
      const gap = Math.abs(q - d);
      if (gap <= 7) { score += 2; reasons.push("trong vòng 7 ngày"); }
      else if (gap <= DUPLICATE_WINDOW_DAYS) { score += 1; reasons.push(`cách ${gap} ngày`); }
    }
    const sim = titleSimilarity(query.title, c.title);
    if (sim >= 0.4) { score += 2; reasons.push("tiêu đề tương tự"); }
    if (score >= DUPLICATE_MIN_SCORE) out.push({ ...c, score, reasons });
  }
  return out.sort((a, b) => b.score - a.score || (a.created_at < b.created_at ? 1 : -1)).slice(0, limit);
}
