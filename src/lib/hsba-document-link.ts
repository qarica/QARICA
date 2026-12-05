// Bảng kiểm Phác đồ / QTKT bám vào văn bản đã ban hành trong Thư viện văn bản. Cấu trúc nghiệp vụ chung,
// không gắn với một bệnh viện/năm: loại văn bản nào thuộc loại kiểm nào là cấu hình ở đây.
import type { InternalAuditType } from "@/lib/internal-audit-types";

export const DOCUMENT_TYPES_BY_AUDIT_TYPE: Record<InternalAuditType, readonly string[]> = {
  HSBA: [],
  PHAC_DO_DIEU_TRI: ["CLINICAL_PROTOCOL", "CLINICAL_GUIDELINE"],
  QTKT_NOI_TRU: ["CLINICAL_PROCEDURE", "NURSING"],
};

export function auditTypeUsesDocument(auditType: InternalAuditType) {
  return DOCUMENT_TYPES_BY_AUDIT_TYPE[auditType].length > 0;
}

export function normalizeVietnamese(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

// Từ chung có mặt trong hầu hết tên văn bản/bảng kiểm nên không giúp phân biệt (lọc theo token đã bỏ dấu).
const STOP_WORDS = new Set(["bang", "kiem", "trinh", "ky", "thuat", "cua", "cho", "va", "de", "mau", "bm", "so", "phac", "do", "dieu", "tri", "chan", "doan"]);

export function searchTokens(value: string) {
  // "quy trình" là cụm chung; tách theo cụm để không làm mất từ "quỵ" (đột quỵ) vốn trùng "quy" khi bỏ dấu.
  const text = normalizeVietnamese(value).replace(/quy trinh/g, " ");
  const tokens = text.split(/[^a-z0-9]+/).filter((token) => token.length >= 2);
  const specific = tokens.filter((token) => !STOP_WORDS.has(token));
  return specific.length ? specific : tokens;
}

// Điểm liên quan giữa chuỗi người dùng gõ (tên bảng kiểm) và tiêu đề/mã văn bản: số từ khóa khớp, ưu tiên khớp cả cụm.
export function documentRelevance(query: string, title: string, code?: string | null) {
  const tokens = searchTokens(query);
  if (!tokens.length) return 0;
  const haystack = normalizeVietnamese(`${title} ${code || ""}`);
  // Khớp theo TỪ hoặc đầu từ (đang gõ dở), không khớp chuỗi con để "quy" không dính vào "nguy", "dot" không dính vào "thoát vị".
  const words = new Set(haystack.split(/[^a-z0-9]+/).filter(Boolean));
  let score = 0;
  for (const token of tokens) if (words.has(token) || (token.length >= 3 && [...words].some((w) => w.startsWith(token)))) score += 1;
  // Phải khớp đủ phần lớn từ khóa: bỏ dấu làm "đợt" trùng "đột", "dài" trùng "đái"... nên 1 từ lẻ không đủ để gợi ý.
  if (score < Math.max(1, Math.ceil(tokens.length * 0.6))) return 0;
  const phrase = normalizeVietnamese(query).trim();
  if (phrase.length >= 4 && haystack.includes(phrase)) score += tokens.length;
  return score;
}
