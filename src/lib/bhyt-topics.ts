import { normHeader } from "./technique-sources";

// Thư viện chuyên đề giám định BHYT: đọc file Excel tổng hợp chuyên đề (nhiều định dạng/nhiều sheet) thành bản ghi dữ liệu tham chiếu.
// Hàm thuần, không gắn với một bệnh viện hay một năm cụ thể: nội dung do tổ chức tự nạp.
export const TOPIC_ERROR_TYPES = ["AG", "CC", "CN", "DM", "KC", "KH", "SC", "SH", "SQ", "ST"] as const;
export type TopicErrorType = (typeof TOPIC_ERROR_TYPES)[number];
export const TOPIC_ERROR_LABEL: Record<TopicErrorType, string> = {
  AG: "Áp sai giá", CC: "Trong cơ cấu giá", CN: "Cùng ngày y lệnh", DM: "Ngoài danh mục", KC: "Khoảng cách giữa các lần",
  KH: "Không hợp lý", SC: "Sai chỉ định", SH: "Sai hạng", SQ: "Sai quy định", ST: "Sai tỷ lệ",
};

export type TopicDraft = {
  topic_key: string; code: string | null; group_name: string | null; name: string; error_type: TopicErrorType | null; cost_codes: string[];
  legal_basis: string | null; payment_basis: string | null; audit_rule: string | null; deduction_code: string | null; deduction_reason: string | null;
  min_interval_days: number | null; source_ref: string | null;
};

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).replace(/ /g, " ").trim());
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s);

/** Khóa nhận diện chuyên đề: tên đã chuẩn hóa (cùng một chuyên đề ở nhiều file được gộp, không nhân đôi). */
export const topicKey = (name: string) => clip(normHeader(name), 190);

/** Trích mã dịch vụ/thuốc (dạng 03.1067.0498, 40.156...) trong ô "Mã chi phí" có nháy, tab, dấu phẩy. */
export function parseCostCodes(v: string): string[] {
  const out = new Set<string>();
  for (const m of v.matchAll(/\b\d{1,2}\.\d{3,4}(?:\.\d{3,4})?\b/g)) out.add(m[0]);
  return [...out].slice(0, 400);
}

/** Số ngày tối thiểu giữa các lần: "< 90 ngày", "3 tháng/lần", "01 tháng/lần", "tối thiểu 3 tháng 1 lần". */
export function parseIntervalDays(v: string): number | null {
  const k = normHeader(v);
  const d = k.match(/(?:<|duoi|it hon)\s*(\d{1,4})\s*ngay/) ?? v.match(/<\s*(\d{1,4})\s*ngày/i);
  if (d) return Number(d[1]);
  const m = k.match(/(\d{1,2})\s*thang\s*(?:\/|mot|1)?\s*lan/);
  if (m) return Number(m[1]) * 30;
  return null;
}

const ALIASES = {
  code: ["ma chuyen de"],
  group: ["nhom chuyen de", "chuyen de", "nhom"],
  name: ["ten chuyen de", "ten chi phi"],
  cost: ["ma chi phi"],
  legal: ["co so phap ly", "can cu phap ly"],
  payment: ["co so thanh toan"],
  rule: ["quy tac giam dinh"],
  dedCode: ["ma quy tac giam tru"],
  dedReason: ["ly do giam tru"],
} as const;

function locate(header: unknown[]) {
  const norm = header.map((h) => normHeader(text(h)));
  const found: Partial<Record<keyof typeof ALIASES, number>> = {};
  for (const f of Object.keys(ALIASES) as (keyof typeof ALIASES)[]) {
    for (const a of ALIASES[f]) { const i = norm.findIndex((n) => n === a || (f.startsWith("ded") && n.startsWith(a))); if (i >= 0) { found[f] = i; break; } }
  }
  return found;
}

export function parseTopicSheets(sheets: { name: string; rows: unknown[][] }[], sourceRef: string | null = null): { topics: TopicDraft[]; sheets: { name: string; used: boolean; topics: number }[] } {
  const byKey = new Map<string, TopicDraft>();
  const info: { name: string; used: boolean; topics: number }[] = [];
  for (const sh of sheets) {
    let hi = -1; let cols: ReturnType<typeof locate> = {};
    for (let i = 0; i < Math.min(sh.rows.length, 15); i++) { const c = locate(sh.rows[i] ?? []); if (c.name !== undefined && Object.keys(c).length > Object.keys(cols).length) { hi = i; cols = c; } }
    if (hi < 0) { info.push({ name: sh.name, used: false, topics: 0 }); continue; }
    let n = 0; let lastGroup = "";
    for (const r of sh.rows.slice(hi + 1)) {
      const cell = (f: keyof typeof ALIASES) => (cols[f] === undefined ? "" : text(r?.[cols[f]!]));
      const name = cell("name");
      if (!name || /^\d+(\.\d+)?$/.test(name) || name.length < 4) continue;
      const code = cell("code").toUpperCase();
      const group = cell("group") || lastGroup; if (cell("group")) lastGroup = group;
      const costRaw = cell("cost");
      const rule = cell("rule"), pay = cell("payment");
      const mid = code.split(".")[1] as TopicErrorType | undefined;
      const error_type = mid && (TOPIC_ERROR_TYPES as readonly string[]).includes(mid) ? mid : null;
      const interval = error_type === "KC" || /ngày|tháng/i.test(rule) ? parseIntervalDays(`${rule} ${name}`) ?? parseIntervalDays(pay) : null;
      const d: TopicDraft = {
        topic_key: topicKey(name), code: code && /^[A-Z]{2}\.[A-Z]{2}\.\d+/.test(code) ? clip(code, 40) : null, group_name: group ? clip(group, 80) : null, name: clip(name, 500), error_type,
        cost_codes: parseCostCodes(costRaw), legal_basis: cell("legal") || null, payment_basis: pay || null, audit_rule: rule || null,
        deduction_code: cell("dedCode") || null, deduction_reason: cell("dedReason") || null, min_interval_days: interval && interval >= 1 && interval <= 3650 ? interval : null, source_ref: sourceRef,
      };
      const prev = byKey.get(d.topic_key);
      byKey.set(d.topic_key, prev ? mergeTopic(prev, d) : d);
      n++;
    }
    info.push({ name: sh.name, used: true, topics: n });
  }
  return { topics: [...byKey.values()], sheets: info };
}

/** Gộp hai bản của cùng một chuyên đề: giá trị mới không rỗng thắng, mã chi phí hợp nhất. */
export function mergeTopic(a: TopicDraft, b: TopicDraft): TopicDraft {
  const pick = <T,>(x: T | null, y: T | null) => (y !== null && y !== undefined && (y as unknown) !== "" ? y : x);
  return {
    topic_key: a.topic_key, code: pick(a.code, b.code), group_name: pick(a.group_name, b.group_name), name: b.name || a.name, error_type: pick(a.error_type, b.error_type),
    cost_codes: [...new Set([...a.cost_codes, ...b.cost_codes])].slice(0, 400), legal_basis: pick(a.legal_basis, b.legal_basis), payment_basis: pick(a.payment_basis, b.payment_basis),
    audit_rule: pick(a.audit_rule, b.audit_rule), deduction_code: pick(a.deduction_code, b.deduction_code), deduction_reason: pick(a.deduction_reason, b.deduction_reason),
    min_interval_days: pick(a.min_interval_days, b.min_interval_days), source_ref: pick(a.source_ref, b.source_ref),
  };
}
