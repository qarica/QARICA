// Gợi ý công văn đến có thể trùng (hàm thuần). Chỉ để người dùng cân nhắc trước khi lưu; không chặn lưu, không gộp.
import { titleSimilarity } from "./record-duplicates";

export type IncomingDocCandidate = {
  id: string;
  received_at: string | null;
  document_no: string | null;
  issuing_authority: string | null;
  summary: string | null;
};
export type IncomingDocQuery = { documentNo?: string | null; issuingAuthority?: string | null; summary?: string | null; dateIso?: string | null };
export type IncomingDocMatch = IncomingDocCandidate & { score: number; reasons: string[] };

export const INCOMING_DUPLICATE_MIN_SCORE = 3;

function norm(text?: string | null): string {
  return String(text ?? "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function dayNumber(iso?: string | null): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000) : null;
}

export function rankIncomingDuplicates(candidates: IncomingDocCandidate[], query: IncomingDocQuery, limit = 5): IncomingDocMatch[] {
  const qNo = norm(query.documentNo);
  const qAuth = norm(query.issuingAuthority);
  const qDay = dayNumber(query.dateIso);
  const out: IncomingDocMatch[] = [];
  for (const c of candidates) {
    const reasons: string[] = [];
    let score = 0;
    if (qNo.length >= 2 && norm(c.document_no) === qNo) {
      score += 3;
      reasons.push("cùng số hiệu");
    }
    if (qAuth && norm(c.issuing_authority) === qAuth) {
      score += 1;
      reasons.push("cùng cơ quan ban hành");
    }
    const sim = titleSimilarity(query.summary || "", c.summary || "");
    if (sim >= 0.5) {
      score += 2;
      reasons.push("trích yếu tương tự");
    }
    const d = dayNumber(c.received_at);
    if (qDay !== null && d !== null && Math.abs(qDay - d) <= 14 && score > 0) {
      score += 1;
      reasons.push("nhận trong vòng 14 ngày");
    }
    if (score >= INCOMING_DUPLICATE_MIN_SCORE) out.push({ ...c, score, reasons });
  }
  return out.sort((a, b) => b.score - a.score || String(b.received_at).localeCompare(String(a.received_at))).slice(0, limit);
}
