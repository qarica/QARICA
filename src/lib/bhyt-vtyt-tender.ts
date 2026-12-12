// Danh mục VTYT trúng thầu của cơ sở (bảng bhyt_reference_items, kind VTYT_TENDER). Hàm thuần, không gắn với một bệnh viện/năm cụ thể.
// Mỗi dòng là một cặp (vật tư, giai đoạn thầu): cùng một MA_VAT_TU có thể xuất hiện nhiều dòng (gia hạn, phụ lục, nhà thầu khác) với hiệu lực chồng lấn.
export type TenderStatus = "ACTIVE" | "EXPIRED" | "UPCOMING" | "UNKNOWN";
export const TENDER_STATUS_LABEL: Record<TenderStatus, string> = { ACTIVE: "Còn hiệu lực thầu", EXPIRED: "Đã hết hạn thầu", UPCOMING: "Chưa đến hạn hiệu lực", UNKNOWN: "Chưa rõ hiệu lực thầu" };

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).replace(/ /g, " ").trim());

/** "20260804", 20260804, "20260804.0", Date, "2026-08-04", "04/08/2026" → "2026-08-04"; không hợp lệ → null. */
export function normalizeTenderDate(v: unknown): string | null {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  let s = typeof v === "number" ? String(Math.trunc(v)) : text(v);
  if (!s) return null;
  s = s.replace(/\.0+$/, "");
  const ok = (y: string, m: string, d: string) => {
    const mm = Number(m), dd = Number(d), yy = Number(y);
    if (yy < 1990 || yy > 2100 || mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
    const t = new Date(Date.UTC(yy, mm - 1, dd));
    return t.getUTCFullYear() === yy && t.getUTCMonth() === mm - 1 && t.getUTCDate() === dd ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : null;
  };
  let m = /^(\d{4})(\d{2})(\d{2})$/.exec(s); if (m) return ok(m[1], m[2], m[3]);
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return ok(m[1], m[2], m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s); if (m) return ok(m[3], m[2], m[1]);
  return null;
}

/** "343/QĐ-BV.79037;G0;N0;2025" → số quyết định + gói + nhóm + năm; giữ nguyên chuỗi gốc để đối chiếu. */
export function parseTenderRef(v: unknown): { tender_ref: string; tender_decision: string | null; tender_package: string | null; tender_lot: string | null; tender_year: string | null } {
  const raw = text(v);
  const parts = raw.split(";").map((p) => p.trim()).filter(Boolean);
  const pick = (re: RegExp) => parts.find((p) => re.test(p)) ?? null;
  return { tender_ref: raw, tender_decision: parts[0] ?? null, tender_package: pick(/^G\d+$/i), tender_lot: pick(/^N\d+$/i), tender_year: pick(/^(19|20)\d{2}$/) };
}

/** Cột "Quy định thanh toán": 0/trống = không có quy định; còn lại giữ nguyên văn. Nếu đúng khuôn "Mức thanh toán X đồng/đơn vị" thì tách thêm mức trần để hiển thị (chưa dùng làm quy tắc cứng). */
export function parsePaymentRule(v: unknown): { payment_rule: string | null; payment_cap: number | null; payment_cap_unit: string | null } {
  const raw = text(v);
  if (!raw || /^0+([.,]0+)?$/.test(raw)) return { payment_rule: null, payment_cap: null, payment_cap_unit: null };
  const m = /^m[ứu]c thanh to[áa]n\s+([\d.,]+)\s*đ[ồo]ng\s*\/\s*(.+?)\.?$/i.exec(raw);
  if (!m) return { payment_rule: raw, payment_cap: null, payment_cap_unit: null };
  const cap = Number(m[1].replace(/[.,](?=\d{3}(\D|$))/g, ""));
  return { payment_rule: raw, payment_cap: Number.isFinite(cap) && cap > 0 ? cap : null, payment_cap_unit: m[2].trim() || null };
}

/** Một ô MA_HIEU có thể chứa nhiều mã (xuống dòng/; /,) — giữ nguyên văn, tách ra để tìm kiếm. */
export const splitBrandCodes = (v: unknown): string[] => [...new Set(text(v).split(/[\n\r;,]+/).map((x) => x.trim()).filter(Boolean))];
/** "03.0989.0374;03.0990.0374" → ["03.0989.0374", ...]. */
export const splitDvkt = (v: unknown): string[] => [...new Set(text(v).split(/[\n\r;,\s]+/).map((x) => x.trim()).filter(Boolean))];

export type TenderItem = { code: string | null; name?: string | null; valid_from: string | null; valid_to: string | null; attrs: Record<string, any> };

/** Trạng thái hiệu lực của dòng thầu vào một ngày (YYYY-MM-DD). */
export function tenderStatus(item: { valid_from: string | null; valid_to: string | null }, onDate: string): TenderStatus {
  if (!item.valid_from && !item.valid_to) return "UNKNOWN";
  if (item.valid_from && onDate < item.valid_from) return "UPCOMING";
  if (item.valid_to && onDate > item.valid_to) return "EXPIRED";
  return "ACTIVE";
}

/**
 * Đối chiếu một mã vật tư với các dòng thầu theo ngày y lệnh/sử dụng.
 * Mã có nhiều giai đoạn thầu (hiệu lực chồng lấn): ưu tiên dòng còn hiệu lực vào ngày đó; nếu có nhiều dòng cùng còn hiệu lực
 * thì trả hết (kèm cờ `multiple_prices` khi đơn giá khác nhau) để người rà soát tự chọn, KHÔNG tự chọn một giá. Không có dòng nào còn hiệu lực
 * thì trả dòng gần ngày nhất và đánh dấu `outside_validity` để cảnh báo ngày nằm ngoài khoảng TU_NGAY–DEN_NGAY.
 */
export function matchTender<T extends TenderItem>(items: T[], code: string, onDate: string | null): { matches: T[]; outside_validity: boolean; multiple_prices: boolean; found: boolean } {
  const k = code.trim().toLowerCase();
  const own = items.filter((i) => (i.code ?? "").trim().toLowerCase() === k);
  if (!own.length) return { matches: [], outside_validity: false, multiple_prices: false, found: false };
  if (!onDate) return { matches: own, outside_validity: false, multiple_prices: new Set(own.map((i) => i.attrs?.price)).size > 1, found: true };
  const active = own.filter((i) => tenderStatus(i, onDate) === "ACTIVE" || tenderStatus(i, onDate) === "UNKNOWN");
  if (active.length) return { matches: active, outside_validity: false, multiple_prices: new Set(active.map((i) => i.attrs?.price)).size > 1, found: true };
  const dist = (i: TenderItem) => { const a = i.valid_from ?? i.valid_to ?? onDate, b = i.valid_to ?? i.valid_from ?? onDate; const t = Date.parse(onDate); return Math.min(Math.abs(Date.parse(a) - t), Math.abs(Date.parse(b) - t)); };
  const nearest = [...own].sort((x, y) => dist(x) - dist(y))[0];
  return { matches: [nearest], outside_validity: true, multiple_prices: false, found: true };
}

/** Số liệu xem trước khi nhập danh mục thầu. */
export function tenderPreviewStats(items: TenderItem[], today: string, extra: { blank: number; bad_dates: number }) {
  let active = 0, expired = 0, upcoming = 0, unknown = 0;
  const byCode = new Map<string, number>();
  for (const i of items) {
    const s = tenderStatus(i, today);
    if (s === "ACTIVE") active++; else if (s === "EXPIRED") expired++; else if (s === "UPCOMING") upcoming++; else unknown++;
    const k = (i.code ?? "").toLowerCase(); byCode.set(k, (byCode.get(k) ?? 0) + 1);
  }
  const dupCodes = [...byCode.values()].filter((n) => n > 1);
  return { total: items.length, active, expired, upcoming, unknown, distinct_codes: byCode.size, duplicate_codes: dupCodes.length, duplicate_rows: dupCodes.reduce((a, b) => a + b, 0), blank_rows: extra.blank, bad_dates: extra.bad_dates };
}

export type TenderSummary = { code: string; name: string | null; brand_codes: string | null; supplier: string | null; unit: string | null; price: number | null; price_bh: number | null; pay_ratio: number | null; valid_from: string | null; valid_to: string | null; status: TenderStatus; tender_decision: string | null; tender_package: string | null; payment_rule: string | null; payment_cap: number | null; payment_cap_unit: string | null; facility_code: string | null; dvkt_count: number };
const numOrNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strOrNull = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
/** Rút gọn một dòng thầu cho giao diện (bỏ danh sách DVKT dài, chỉ giữ số lượng). */
export function summarizeTender(item: TenderItem, onDate: string): TenderSummary {
  const a = item.attrs ?? {};
  return { code: item.code ?? "", name: item.name ?? null, brand_codes: strOrNull(a.brand_codes), supplier: strOrNull(a.supplier), unit: strOrNull(a.unit), price: numOrNull(a.price), price_bh: numOrNull(a.price_bh), pay_ratio: numOrNull(a.pay_ratio), valid_from: item.valid_from, valid_to: item.valid_to, status: tenderStatus(item, onDate), tender_decision: strOrNull(a.tender_decision), tender_package: strOrNull(a.tender_package), payment_rule: strOrNull(a.payment_rule), payment_cap: numOrNull(a.payment_cap), payment_cap_unit: strOrNull(a.payment_cap_unit), facility_code: strOrNull(a.facility_code), dvkt_count: Array.isArray(a.dvkt) ? a.dvkt.length : 0 };
}

/** Mã cơ sở KCB (MA_CSKCB) theo từng dòng: để phát hiện dòng lệch mã (ví dụ gõ sai một chữ số) trước khi lưu. Không tự sửa. */
export function facilityCodeStats(items: { attrs: Record<string, any> }[]): { code: string; rows: number }[] {
  const m = new Map<string, number>();
  for (const i of items) { const c = String(i.attrs?.facility_code ?? "").trim() || "(trống)"; m.set(c, (m.get(c) ?? 0) + 1); }
  return [...m.entries()].map(([code, rows]) => ({ code, rows })).sort((a, b) => b.rows - a.rows);
}
export const isFacilityCode = (v: unknown): v is string => typeof v === "string" && /^[0-9A-Za-z]{3,12}$/.test(v.trim());
