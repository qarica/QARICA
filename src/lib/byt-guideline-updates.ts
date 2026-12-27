import { normHeader } from "./technique-sources";
/** Ba quyết định Bộ Y tế tháng 12/2026; chỉ dùng làm căn cứ cho quy tắc rà soát BHYT, chuyên đề và nhắc rà soát phác đồ nội bộ cùng bệnh, không gắn vào danh mục kỹ thuật. */
export const GUIDELINE_DOCS = {
  QD4031: "QĐ 4031/QĐ-BYT ngày 25/12/2026 – Hướng dẫn chẩn đoán và điều trị đái tháo đường típ 2",
  QD3848: "QĐ 3848/QĐ-BYT ngày 08/12/2026 – Hướng dẫn chẩn đoán, điều trị Sốt xuất huyết Dengue",
  QD4035: "QĐ 4035/QĐ-BYT ngày 25/12/2026 – Hướng dẫn chẩn đoán và điều trị bệnh theo YHCT, kết hợp YHCT với YHHĐ, tập IV",
} as const;

/**
 * Hướng dẫn chẩn đoán, điều trị của Bộ Y tế ban hành tháng 12/2026 (đã đọc bản PDF gốc ngày 27/12/2026) và văn bản cũ mà chúng thay thế.
 * Dùng để nối hai nơi trong QARICA: thư viện chuyên đề (dòng còn ghi văn bản cũ) và thư viện văn bản của bệnh viện (phác đồ nội bộ ban hành trước ngày có hướng dẫn mới). Không gắn vào Danh mục kỹ thuật: phác đồ là căn cứ theo bệnh, không phải căn cứ của kỹ thuật.
 * Chỉ hiển thị cảnh báo đối chiếu, không sửa dữ liệu đã nạp.
 */
export type GuidelineUpdate = {
  id: string;
  /** Tên quyết định mới. */
  doc: string;
  /** Ngày ký, cũng là ngày có hiệu lực (ISO). */
  date: string;
  /** Văn bản bị thay thế: nhận diện theo số hiệu, nhãn hiển thị và điều khoản của QĐ mới nói việc thay thế. */
  replaces?: { test: RegExp; label: string; clause: string };
  /** Tên phác đồ nội bộ cùng bệnh (đã bỏ dấu, chữ thường). */
  topic: RegExp;
  /** Phần trong quyết định mới tương ứng. */
  /** Phần cụ thể của văn bản mới cần đối chiếu; bỏ trống khi áp dụng cả văn bản. */
  part?: string;
};

export const GUIDELINE_UPDATES: GuidelineUpdate[] = [
  { id: "DM2", doc: GUIDELINE_DOCS.QD4031, date: "2026-12-25", replaces: { test: /5481 ?\/ ?QD-BYT|QD 5481\b|\b5481\/QĐ-BYT|QĐ 5481\b/i, label: "QĐ 5481/QĐ-BYT ngày 30/12/2020", clause: "Điều 3" }, topic: /(dai thao duong|tieu duong|\bdtd\b).*(type|tip|typ) ?(2|ii)\b|(dai thao duong|tieu duong)$/ },
  { id: "GDM", doc: GUIDELINE_DOCS.QD4031, date: "2026-12-25", topic: /(dai thao duong|tieu duong).*thai ky/, part: "đái tháo đường thai kỳ (tiêu chí nhập viện trang 80)" },
  { id: "DENGUE", doc: GUIDELINE_DOCS.QD3848, date: "2026-12-08", replaces: { test: /2760 ?\/ ?QD-BYT|\b2760\/QĐ-BYT|QĐ 2760\b/i, label: "QĐ 2760/QĐ-BYT ngày 04/7/2023", clause: "Điều 1" }, topic: /sot xuat huyet|dengue/ },
  { id: "YHCT_TRIGGER", doc: GUIDELINE_DOCS.QD4035, date: "2026-12-25", topic: /ngon tay lo xo|viem gan gap/, part: "Bài 2 Viêm gân gấp ngón tay (ngón tay lò xo)" },
  { id: "YHCT_OTHERS", doc: GUIDELINE_DOCS.QD4035, date: "2026-12-25", topic: /(y hoc co truyen|yhct|dong y).*(zona|kinh nguyet|thieu mau|xo gan)|(zona|kinh nguyet|thieu mau|xo gan).*(y hoc co truyen|yhct|dong y)/, part: "Đau thần kinh sau zona, rối loạn kinh nguyệt, thiếu máu, xơ gan theo y học cổ truyền" },
];

/** Văn bản cũ đã được thay thế mà đoạn chữ còn ghi. */
export function replacedDocsIn(text: string | null | undefined): { old: string; doc: string; date: string; clause: string }[] {
  if (!text) return [];
  return GUIDELINE_UPDATES.filter((u) => u.replaces && u.replaces.test.test(text)).map((u) => ({ old: u.replaces!.label, doc: u.doc, date: u.date, clause: u.replaces!.clause }));
}

const PROTOCOL_TYPES = new Set(["CLINICAL_PROTOCOL", "CLINICAL_GUIDELINE"]);

/** Phác đồ/hướng dẫn nội bộ ban hành trước ngày Bộ Y tế có hướng dẫn mới cùng bệnh (cần rà soát cập nhật). */
export function newerGuidelinesFor(doc: { title: string; document_type: string; effective_date?: string | null; created_at?: string | null }): GuidelineUpdate[] {
  if (!PROTOCOL_TYPES.has(doc.document_type)) return [];
  const t = normHeader(doc.title);
  const since = (doc.effective_date || doc.created_at || "").slice(0, 10);
  return GUIDELINE_UPDATES.filter((u) => u.topic.test(t) && (!since || since < u.date)).filter((u, i, a) => a.findIndex((x) => x.doc === u.doc && x.part === u.part) === i);
}
