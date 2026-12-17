import { normHeader } from "./technique-sources";

/**
 * Liên kết thư viện chuyên đề (bhyt_review_topics, do tổ chức nạp) ↔ quy tắc runtime (buildRuleCatalog).
 * Hàm thuần, không phụ thuộc một bệnh viện/năm. Quan hệ nhiều–nhiều.
 *
 * Ba mức liên kết (strength), KHÔNG mức nào là "đã nghiệm thu pháp lý":
 *  - CURATED   : đã đọc nội dung chuyên đề đối chiếu với nhãn/logic quy tắc và ghi tay trong CURATED_LINKS (khóa theo mã chuyên đề).
 *  - CANDIDATE : ứng viên tự động — cùng họ nghiệp vụ (nhóm/loại mã) và trùng từ khóa đặc trưng của nhãn quy tắc. Cần người xác nhận.
 *  - (không có liên kết) → trạng thái do căn cứ/dữ liệu của chính chuyên đề quyết định.
 *
 * Trạng thái chuyên đề (status):
 *  - COVERED       : có liên kết CURATED mức đầy đủ.
 *  - PARTIAL       : có liên kết CURATED nhưng quy tắc chỉ bắt một phần điều kiện của chuyên đề (ghi `note`).
 *  - CANDIDATE     : chỉ có ứng viên tự động, chưa ai xác nhận.
 *  - NEEDS_DATA    : chuyên đề "có điều kiện" nhưng chưa có danh sách mã điều kiện (cost_codes rỗng) → chưa thi hành được dù có/không có quy tắc ứng viên.
 *  - NO_RULE       : đủ căn cứ (có căn cứ pháp lý/quy tắc giám định) nhưng chưa có quy tắc runtime.
 *  - MISSING_BASIS : chuyên đề không có căn cứ pháp lý lẫn quy tắc giám định → chưa thể dựng quy tắc.
 */
export type LinkStrength = "CURATED" | "CANDIDATE";
export type TopicLinkStatus = "COVERED" | "PARTIAL" | "CANDIDATE" | "NEEDS_DATA" | "NO_RULE" | "MISSING_BASIS";
export const TOPIC_LINK_STATUS_LABEL: Record<TopicLinkStatus, string> = {
  COVERED: "Đã có quy tắc", PARTIAL: "Bao phủ một phần", CANDIDATE: "Có ứng viên, chờ xác nhận", NEEDS_DATA: "Thiếu dữ liệu cấu hình", NO_RULE: "Chưa có quy tắc", MISSING_BASIS: "Thiếu căn cứ",
};
export const TOPIC_LINK_STATUSES = Object.keys(TOPIC_LINK_STATUS_LABEL) as TopicLinkStatus[];

export type LinkTopic = { topic_key: string; code: string | null; group_name: string | null; name: string; audit_rule?: string | null; legal_basis?: string | null; payment_basis?: string | null; cost_codes?: string[] };
export type LinkRule = { code: string; label: string; topic?: string; config?: string };
export type TopicRuleLink = { rule_code: string; strength: LinkStrength; coverage?: "FULL" | "PARTIAL"; score?: number; note?: string };
export type LinkedTopic = { topic_key: string; code: string | null; status: TopicLinkStatus; links: TopicRuleLink[]; duplicate_cluster: string | null };

// ── Liên kết đã đọc nội dung (khóa theo mã chuyên đề). Chỉ thêm khi nhãn/logic quy tắc thật sự khớp điều kiện chuyên đề. ──
type Curated = { rules: { code: string; coverage: "FULL" | "PARTIAL"; note?: string }[] };
const c = (code: string, coverage: "FULL" | "PARTIAL" = "FULL", note?: string) => ({ code, coverage, note });
export const CURATED_LINKS: Record<string, Curated> = {
  "TH.SQ.0005": { rules: [c("DRUG_INDIC_TRIMETAZIDINE_NOT_ANGINA", "PARTIAL", "Quy tắc kiểm ICD đau thắt ngực (I20, I25); điều kiện \"ổn định, chưa kiểm soát đầy đủ/không dung nạp liệu pháp khác\" không có trong dữ liệu dòng chi phí — cần đối chiếu hồ sơ."), c("DRUG_CONTRA_TRIMETAZIDINE_CONTRAINDICATED", "PARTIAL", "Chống chỉ định Parkinson (G20), suy thận nặng (N18.4) theo danh mục khoa Dược.")] },
  "TG.TK.0001": { rules: [c("BED_STATISTICAL_EXCESS")] },
  "TG.TK.0002": { rules: [c("BED_SHORT_STAY")] },
  "TG.TK.0003": { rules: [c("BED_SHARED_UNDERPAID_RATIO")] },
  "TG.TK.0004": { rules: [c("BED_OVER_CAPACITY", "PARTIAL", "Quy tắc so số người nằm trong ngày với số giường thực kê; chưa so giường thực kê với số giường phê duyệt (cần số giường phê duyệt theo khoa).")] },
  "TG.AG.0002": { rules: [c("BED_SURGICAL_PRICE_BEFORE_SURGERY")] },
  "TG.AG.0003": { rules: [c("BED_SURGICAL_PRICE_NO_PROCEDURE")] },
  "TG.AG.0004": { rules: [c("BED_NO_CARE_DAY", "PARTIAL", "Căn cứ pháp lý của quy tắc ngày giường không chăm sóc chưa rõ (REVIEW_REQUIRED).")] },
  "TG.AG.0007": { rules: [c("BED_FOLDING_FULL_PRICE")] },
  "TG.KH.0005": { rules: [c("BED_DELIVERY_OVER_NORM", "PARTIAL", "Định mức ngày giường đẻ chưa có căn cứ xác minh (REVIEW_REQUIRED).")] },
  "TG.KH.0006": { rules: [c("BED_DELIVERY_OVER_NORM", "PARTIAL", "Định mức ngày giường mổ lấy thai chưa có căn cứ xác minh (REVIEW_REQUIRED).")] },
  "TG.KH.0008": { rules: [c("BED_NO_CARE_DAY", "PARTIAL", "Quy tắc bắt ngày không có thuốc/DVKT; chưa phân biệt 'thuốc đơn giản'.")] },
  "TG.KH.0011": { rules: [c("BED_EARLY_DISCHARGE", "PARTIAL", "Căn cứ pháp lý của quy tắc ra viện trước 9 giờ chưa rõ (REVIEW_REQUIRED).")] },
  "DL.KH.0003": { rules: [c("DQ_EXAM_AFTER_DEATH")] },
  // Công khám — đối chiếu mô tả quy tắc giám định của chuyên đề với nhãn/logic quy tắc (bhyt-inpatient-rules.ts), 17/12/2026.
  "TK.KH.0001": { rules: [c("EXAM_REPEATED_SPECIALTY", "PARTIAL", "Quy tắc bắt công khám lặp trong đợt cho RHM/YHCT/PHCN; điều kiện \"điều trị tủy răng lần sau\" cần đối chiếu hồ sơ.")] },
  "TK.TK.0001": { rules: [c("EXAM_REPEATED_SPECIALTY")] },
  "TK.CN.0001": { rules: [c("EXAM_WITH_ENT_ENDOSCOPY")] },
  "DL.SQ.0010": { rules: [c("EXAM_OVER_CAPACITY", "PARTIAL", "Quy tắc đếm theo bác sĩ/ngày; cần mã bác sĩ ở dòng khám.")] },
  "TK.SQ.0003": { rules: [c("EXAM_AFTER_INPATIENT")] },
  "TK.SQ.0001": { rules: [c("EXAM_EMERGENCY_ADMIT", "PARTIAL", "Quy tắc đánh dấu MEDIUM, cần xác minh vào thẳng cấp cứu và thời gian cấp cứu thực tế.")] },
  "KT223": { rules: [c("EXAM_EMERGENCY_ADMIT", "PARTIAL", "Quy tắc đánh dấu MEDIUM, cần xác minh vào thẳng cấp cứu và thời gian cấp cứu thực tế.")] },
  "TK.SQ.0006": { rules: [c("EXAM_PICKUP_ONLY")] },
  "TQ.SQ.0004": { rules: [c("EXAM_IN_INPATIENT_WARD")] },
  "DV.KC.0001": { rules: [c("EXAM_CHRONIC_UNDER_3W", "PARTIAL", "Quy tắc xét công khám ĐTĐ/THA cách lần trước ≤ 3 tuần; chuyên đề giảm trừ cả chi phí KCB (không gồm thuốc), cần đối chiếu phạm vi giảm trừ.")] },
};

// ── Họ nghiệp vụ: nhóm chuyên đề / tiền tố mã → tiền tố RULE_META.topic cho phép ──
const GROUP_FAMILY: Record<string, string[]> = {
  "thuoc": ["TH_"], "xet nghiem": ["XN_"], "xet nghiem benh mt": ["XN_"], "cdha": ["CD_"], "cdha de an benh man tinh": ["CD_"], "tham do chuc nang": ["CD_"],
  "dvkt": ["DV_", "PT_", "CD_"], "dvkt co dieu kien": ["DV_", "PT_", "CD_"], "dvkt cung tac dung": ["DV_"], "pttt": ["PT_", "DV_"], "pt tt": ["PT_", "DV_"], "phcn": ["DV_"],
  "tien giuong": ["TG_"], "giuong": ["TG_"], "tien kham": ["TK_"], "cong kham": ["TK_"], "loai kcb": ["TK_", "DL_"], "vtyt": ["VT_"], "du lieu": ["DL_"],
};
const CODE_FAMILY: Record<string, string[]> = { TH: ["TH_"], XN: ["XN_"], CD: ["CD_"], DV: ["DV_", "PT_"], PT: ["PT_", "DV_"], TG: ["TG_"], TK: ["TK_"], TQ: ["TK_"], VT: ["VT_"], DL: ["DL_"] };
const norm = (s: string) => normHeader(s).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export function topicFamily(t: Pick<LinkTopic, "group_name" | "code">): string[] | null {
  const g = t.group_name ? GROUP_FAMILY[norm(t.group_name)] : undefined;
  if (g) return g;
  const m = t.code?.match(/^([A-Z]{2})\./);
  return m ? CODE_FAMILY[m[1]] ?? null : null;
}

const STOP = new Set(("dang uong tiem khang the ung thu dung xet nghiem dinh luong thuoc khi khong voi cua trong nguoi benh chi dinh ngoai chong truong hop dich vu ky thuat thanh toan quy sai thua tinh nhieu cung ngay mot cac duoc nhung nhan cho tren duoi sau truoc hoac theo can doi chieu dieu kien gia tien ket qua xet nghiem co dung phai nam tai cua tung moi hon bat huu ly dat phu hop " +
  "giam tru dua danh sach can cu thong tu quyet vuot muc so luong ghi nhan lan thuc hien cho dieu tri nhom loai chung mot cua nguoi benh").split(" "));
/** Loại sai sót của chuyên đề: ưu tiên loại trong mã (XX.<loại>.NNNN), nếu không thì suy từ tên; null nếu không xác định. */
export function topicErrorType(t: Pick<LinkTopic, "code" | "name" | "audit_rule">): string | null {
  const m = t.code?.match(/^[A-Z]{2}\.([A-Z]{2})\./);
  if (m) return m[1];
  const n = norm(`${t.name} ${t.audit_rule ?? ""}`);
  if (/(sai|chong) chi dinh/.test(n)) return "SC";
  if (/khoang cach|tan suat/.test(n)) return "KC";
  return null;
}
const tokens = (s: string) => [...new Set(norm(s).split(" ").filter((w) => w.length >= 4 && !STOP.has(w)))];

const DUP_PREFIX = /^(thuoc co dieu kien|dvkt co dieu kien|thuoc|dvkt)\s*:?\s*/;
/** Khóa so trùng nội dung: tên chuẩn hóa (bỏ tiền tố nhóm, dấu, dấu câu). */
export const topicContentKey = (name: string) => { let k = norm(name); for (let i = 0; i < 3; i++) k = k.replace(DUP_PREFIX, "").trim(); return k; };

export function linkTopics(topics: LinkTopic[], rules: LinkRule[], opts: { maxCandidates?: number } = {}): LinkedTopic[] {
  const maxC = opts.maxCandidates ?? 3;
  const byCode = new Map(rules.map((r) => [r.code, r]));
  const rtok = rules.map((r) => ({ r, toks: tokens(r.label) }));
  const df = new Map<string, number>();
  for (const x of rtok) for (const w of x.toks) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = (w: string) => 1 / (df.get(w) ?? 1);

  // Cụm trùng nội dung: cùng mã chuyên đề, hoặc cùng khóa tên.
  const clusterOf = new Map<string, string>();
  const keyCount = new Map<string, number>();
  const keyFor = (t: LinkTopic) => (t.code ? `code:${t.code}` : `name:${topicContentKey(t.name)}`);
  const nameKeyFor = (t: LinkTopic) => `name:${topicContentKey(t.name)}`;
  for (const t of topics) { for (const k of new Set([keyFor(t), nameKeyFor(t)])) keyCount.set(k, (keyCount.get(k) ?? 0) + 1); }
  for (const t of topics) {
    const k = [keyFor(t), nameKeyFor(t)].find((x) => (keyCount.get(x) ?? 0) > 1);
    if (k) clusterOf.set(t.topic_key, k);
  }

  return topics.map((t) => {
    const links: TopicRuleLink[] = [];
    const cur = t.code ? CURATED_LINKS[t.code] : undefined;
    if (cur) for (const x of cur.rules) if (byCode.has(x.code)) links.push({ rule_code: x.code, strength: "CURATED", coverage: x.coverage, note: x.note });
    if (!links.length) {
      const fam = topicFamily(t);
      const tt = tokens(t.name);
      const ttype = topicErrorType(t);
      const scored: { code: string; score: number }[] = [];
      if (tt.length) for (const { r, toks } of rtok) {
        if (!toks.length) continue;
        if (fam && !fam.some((p) => (r.topic ?? "").startsWith(p))) continue;
        const rt = (r.topic ?? "").split("_")[1] ?? null;
        if (ttype && rt && ttype !== rt) continue; // khác loại sai sót (vd chuyên đề SC vs quy tắc KC) → không ứng viên
        const shared = toks.filter((w) => tt.includes(w));
        if (!shared.length) continue;
        const score = shared.reduce((a, w) => a + idf(w), 0) / toks.reduce((a, w) => a + idf(w), 0);
        const strong = shared.some((w) => w.length >= 5 && (df.get(w) ?? 0) <= 4);
        if (strong && score >= 0.6) scored.push({ code: r.code, score });
      }
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0]?.score ?? 0;
      for (const s of scored.filter((x) => x.score >= best * 0.8).slice(0, maxC)) links.push({ rule_code: s.code, strength: "CANDIDATE", score: Math.round(s.score * 100) / 100 });
    }
    const hasBasis = !!(t.legal_basis?.trim() || t.audit_rule?.trim() || t.payment_basis?.trim());
    let status: TopicLinkStatus;
    if (links.some((l) => l.strength === "CURATED")) status = links.some((l) => l.coverage === "PARTIAL") && !links.some((l) => l.coverage === "FULL") ? "PARTIAL" : "COVERED";
    else if (/co dieu kien/.test(norm(t.group_name ?? "")) && !(t.cost_codes?.length)) status = "NEEDS_DATA"; // chuyên đề có điều kiện nhưng chưa nạp danh sách mã điều kiện → chưa thi hành được
    else if (links.length) status = "CANDIDATE";
    else status = hasBasis ? "NO_RULE" : "MISSING_BASIS";
    return { topic_key: t.topic_key, code: t.code, status, links, duplicate_cluster: clusterOf.get(t.topic_key) ?? null };
  });
}

/** Chỉ mục ngược: mã quy tắc → khóa các chuyên đề liên kết (kèm mức liên kết). */
export function reverseIndex(linked: LinkedTopic[]): Record<string, { topic_key: string; strength: LinkStrength }[]> {
  const out: Record<string, { topic_key: string; strength: LinkStrength }[]> = {};
  for (const t of linked) for (const l of t.links) (out[l.rule_code] ??= []).push({ topic_key: t.topic_key, strength: l.strength });
  return out;
}

export function summarize(linked: LinkedTopic[]) {
  const by: Record<TopicLinkStatus, number> = { COVERED: 0, PARTIAL: 0, CANDIDATE: 0, NEEDS_DATA: 0, NO_RULE: 0, MISSING_BASIS: 0 };
  for (const t of linked) by[t.status]++;
  const clusters = new Map<string, number>();
  for (const t of linked) if (t.duplicate_cluster) clusters.set(t.duplicate_cluster, (clusters.get(t.duplicate_cluster) ?? 0) + 1);
  return { total: linked.length, by_status: by, duplicate_clusters: clusters.size, duplicate_topics: [...clusters.values()].reduce((a, b) => a + b, 0) };
}
