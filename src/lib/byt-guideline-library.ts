import { normHeader } from "./technique-sources";

/**
 * Thư viện phác đồ Bộ Y tế theo nhóm bệnh mà quy tắc và chuyên đề BHYT nhắc tới (86 nhóm, 67 nhóm có hướng dẫn chẩn đoán điều trị, đã đọc toàn văn ngày 27/12/2026).
 * Dữ liệu ở src/data/byt-guideline-library.json, nạp khi cần (không vào gói tải đầu của trang).
 * Chỉ là căn cứ chuyên môn cho quy tắc, chuyên đề và giải trình; không gắn vào Danh mục kỹ thuật.
 */
export type ChangeRow = { item: string; old: string; new: string; important: boolean; meaning: string; affects: string };
export type GuidelineGroup = {
  id: string; specialty: string; name: string;
  /** full: có hướng dẫn, đã đọc toàn văn; none: Bộ Y tế chưa có hướng dẫn riêng; na: không áp dụng (nhóm Z, mã triệu chứng). */
  status: "full" | "none" | "na";
  current: string; old: string; changes: string; changeRows: ChangeRow[]; notes: string; summary: string;
  steps: { doc: string; text: string }[]; plain: string; template: string;
  /** Quy tắc mà giải trình mẫu của nhóm viết đúng cho nó; quy tắc khác của nhóm dùng mẫu chung (templateFor). */
  templateRules: string[];
  bhyt: string; clinical: string;
  /** Quy tắc lấy phác đồ của nhóm làm căn cứ chuyên môn (đã soát từng quy tắc theo nội dung văn bản, không ghép theo chữ trùng). */
  icd: string[]; rules: string[]; topics: string[]; searched: string;
};
export type GuidelineDoc = { no: string; year: number; date: string; title: string; status: "in_force" | "partial" | "replaced"; replacedBy: string; scope: string; note: string };
export type GlossaryItem = { term: string; meaning: string };
export type GuidelineLibrary = { checkedOn: string; groups: GuidelineGroup[]; docs: GuidelineDoc[]; glossary: GlossaryItem[] };

/** Văn bản mới do quản trị viên nhập trên QARICA (bảng byt_guideline_doc_updates). */
export type GuidelineDocUpdate = {
  id: string; doc_no: string; title: string; issued_on: string | null;
  replaces_no: string | null; scope: "FULL" | "PARTIAL" | "NEW"; scope_note: string | null;
  group_ids: string[]; file_name: string | null; has_file: boolean; note: string | null; created_at: string;
};

let cache: Promise<GuidelineLibrary> | null = null;
export function loadGuidelineLibrary(): Promise<GuidelineLibrary> {
  cache ??= import("@/data/byt-guideline-library.json").then((m) => (m.default ?? m) as unknown as GuidelineLibrary);
  return cache;
}

/** Số hiệu chuẩn hóa để so: "QĐ 3942/QĐ-BYT" → "3942"; "Thông tư 51/2017/TT-BYT" → "tt51". */
export function docKey(no: string | null | undefined): string {
  const s = (no ?? "").trim();
  const tt = /th[oô]ng t[uư]\s*(\d+)/i.exec(s);
  if (tt) return `tt${tt[1]}`;
  const m = /(\d{1,5})/.exec(s);
  return m ? m[1] : normHeader(s);
}

/** Các số quyết định có trong một đoạn chữ ("QĐ 4031/QĐ-BYT", "QĐ 5481/2020", "Quyết định số 3310"). */
export function docKeysIn(text: string | null | undefined): string[] {
  if (!text) return [];
  const out = new Set<string>();
  for (const m of text.matchAll(/(?:Q[ĐD]|Quyết định)\s*(?:số\s*)?(\d{1,5})(?=\s*\/|\s|,|;|\)|$)/gi)) out.add(m[1]);
  for (const m of text.matchAll(/(?<![\d/])(\d{2,5})\s*\/\s*Q[ĐD]-BYT/gi)) out.add(m[1]);
  for (const m of text.matchAll(/Th[oô]ng t[uư]\s*(?:số\s*)?(\d{1,3})/gi)) out.add(`tt${m[1]}`);
  return [...out];
}

/** Gộp văn bản tĩnh với văn bản mới quản trị viên nhập: văn bản bị thay đổi trạng thái, văn bản mới thêm vào danh mục. */
export function mergeDocs(docs: GuidelineDoc[], updates: GuidelineDocUpdate[]): GuidelineDoc[] {
  const out = docs.map((d) => ({ ...d }));
  const byKey = new Map(out.map((d) => [docKey(d.no), d]));
  for (const u of updates) {
    const key = docKey(u.doc_no);
    if (!byKey.has(key)) {
      const d: GuidelineDoc = { no: u.doc_no, year: Number((u.issued_on ?? "").slice(0, 4)) || new Date(u.created_at).getFullYear(), date: u.issued_on ? u.issued_on.split("-").reverse().join("/") : "", title: u.title, status: "in_force", replacedBy: "", scope: "", note: "Nhập trên QARICA; nội dung chi tiết đang cập nhật" };
      out.unshift(d); byKey.set(key, d);
    }
    if (u.replaces_no && u.scope !== "NEW") {
      const old = byKey.get(docKey(u.replaces_no));
      const by = `${u.doc_no}${u.issued_on ? ` ngày ${u.issued_on.split("-").reverse().join("/")}` : ""}`;
      if (old) { old.status = u.scope === "FULL" ? "replaced" : "partial"; old.replacedBy = old.replacedBy && !old.replacedBy.includes(u.doc_no) ? `${old.replacedBy}; ${by}` : by; old.scope = u.scope_note || (u.scope === "FULL" ? "Toàn bộ" : old.scope); }
      else out.push({ no: u.replaces_no, year: 0, date: "", title: "", status: u.scope === "FULL" ? "replaced" : "partial", replacedBy: by, scope: u.scope_note || (u.scope === "FULL" ? "Toàn bộ" : ""), note: "" });
    }
  }
  return out;
}

/** Văn bản đã hết hiệu lực hoặc bị thay một phần mà đoạn chữ còn nhắc (dùng ở quy tắc, chuyên đề, dòng cảnh báo). */
export function outdatedDocsIn(text: string | null | undefined, docs: GuidelineDoc[]): GuidelineDoc[] {
  const keys = new Set(docKeysIn(text));
  if (!keys.size) return [];
  return docs.filter((d) => d.status !== "in_force" && keys.has(docKey(d.no)));
}

/** Nhóm bệnh có quy tắc này. */
export function groupsForRule(lib: GuidelineLibrary, code: string | null | undefined): GuidelineGroup[] {
  if (!code) return [];
  return lib.groups.filter((g) => g.status === "full" && g.rules.includes(code));
}

/**
 * Giải trình mẫu dùng cho một quy tắc của nhóm: mẫu riêng của nhóm nếu mẫu viết cho quy tắc đó,
 * nếu không thì mẫu chung có chỗ điền và văn bản hiện hành của nhóm (để không dán nhầm mẫu của việc khác).
 */
export function templateFor(g: GuidelineGroup, code: string): { text: string; fits: boolean } {
  if (g.template && g.templateRules?.includes(code)) return { text: g.template, fits: true };
  const doc = (g.current.match(/QĐ\s*\d+\/[^,;()]+/)?.[0] ?? g.current).trim();
  return { text: `Người bệnh [mã hồ sơ] được chẩn đoán [tên bệnh, mã ICD]. [Tên thuốc/dịch vụ] ngày [ngày] được chỉ định vì [lý do lâm sàng ghi trong bệnh án], phù hợp ${doc} ([mục, trang]). Đề nghị cơ quan BHXH xem xét chấp nhận thanh toán.`, fits: false };
}

/** Nhóm bệnh có chuyên đề này (mã bỏ khoảng trắng, chữ hoa). */
export function groupsForTopic(lib: GuidelineLibrary, code: string | null | undefined): GuidelineGroup[] {
  if (!code) return [];
  const c = code.replace(/\s+/g, "").toUpperCase();
  return lib.groups.filter((g) => g.topics.some((t) => t.replace(/\s+/g, "").toUpperCase() === c));
}

/** Tìm theo tên bệnh, mã ICD, số quyết định, mã quy tắc, mã chuyên đề hoặc chữ trong nội dung (không phân biệt dấu). */
export function searchGroups(lib: GuidelineLibrary, q: string): GuidelineGroup[] {
  const raw = q.trim();
  if (!raw) return lib.groups;
  const needle = normHeader(raw);
  const icd = /^[A-Za-z]\d{2}(\.\d+)?$/.test(raw) ? raw.toUpperCase().slice(0, 3) : "";
  const keys = docKeysIn(raw).concat(/^\d{2,5}$/.test(raw) ? [raw] : []);
  const score = (g: GuidelineGroup) => {
    if (icd && g.icd.some((p) => p === icd || (p.includes("~") ? inRange(icd, p) : false))) return 5;
    if (normHeader(g.name).includes(needle)) return 4;
    if (keys.length && keys.some((k) => docKeysIn(`${g.current} ${g.old}`).includes(k))) return 3;
    if (g.rules.some((r) => normHeader(r) === needle) || g.topics.some((t) => normHeader(t) === needle)) return 3;
    const hay = normHeader([g.specialty, g.current, g.old, g.notes, g.summary, g.plain, g.bhyt, g.clinical, g.changes, ...g.rules, ...g.topics, ...g.changeRows.map((r) => `${r.item} ${r.old} ${r.new} ${r.meaning}`)].join(" "));
    return hay.includes(needle) ? 1 : 0;
  };
  return lib.groups.map((g) => [g, score(g)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([g]) => g);
}

function inRange(icd: string, range: string): boolean {
  const [a, b] = range.split("~");
  return icd >= a.slice(0, 3) && icd <= b.slice(0, 3);
}

/** Tìm văn bản theo số hoặc tên. */
export function searchDocs(docs: GuidelineDoc[], q: string): GuidelineDoc[] {
  const raw = q.trim();
  if (!raw) return docs;
  const keys = new Set(docKeysIn(raw).concat(/^\d{1,5}$/.test(raw) ? [raw] : []));
  const needle = normHeader(raw);
  return docs.filter((d) => keys.has(docKey(d.no)) || normHeader(`${d.no} ${d.title} ${d.replacedBy} ${d.scope} ${d.note}`).includes(needle));
}

export const DOC_STATUS_LABEL: Record<GuidelineDoc["status"], string> = { in_force: "Còn hiệu lực", partial: "Bị thay một phần", replaced: "Hết hiệu lực" };

/** Thuật ngữ có trong đoạn chữ (để hiện giải nghĩa ngay dưới). */
export function glossaryIn(text: string, glossary: GlossaryItem[]): GlossaryItem[] {
  const t = ` ${text} `;
  return glossary.filter((g) => new RegExp(`(?<![\\p{L}\\d])${g.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "iu").test(t));
}
