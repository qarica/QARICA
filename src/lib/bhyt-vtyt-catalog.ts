import { normHeader, parseNumber } from "./technique-sources";
import { normalizeTenderDate, parsePaymentRule, parseTenderRef, splitDvkt, tenderStatus, type TenderItem } from "./bhyt-vtyt-tender";

// Danh mục VTYT trúng thầu (bảng bhyt_vtyt_catalog). Hàm thuần: đọc bảng Excel đã đọc thành dòng, không gắn với một bệnh viện/tỉnh/năm.
export type CatalogDraft = {
  ma_cskcb: string | null; ma_cskcb_nguon: string | null; ma_vat_tu: string; nhom_vat_tu: string | null; ten_nhom_vat_tu: string | null; ten_vat_tu: string | null; ma_hieu: string | null;
  quy_cach: string | null; hang_sx: string | null; nuoc_sx: string | null; don_vi_tinh: string | null; don_gia: number | null; don_gia_bh: number | null; tyle_tt_bh: number | null;
  nha_thau: string | null; tt_thau: string | null; so_qd_thau: string | null; tu_ngay: string | null; den_ngay: string | null; dvkt_codes: string[]; quy_dinh_thanh_toan: string | null; is_expired: boolean;
};
export type CatalogRow = CatalogDraft & { id?: string };

const cell = (v: unknown) => (v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).replace(/ /g, " ").trim());
const ALIAS: Record<string, string[]> = {
  ma_vat_tu: ["ma vat tu", "ma vtyt"], nhom_text: ["nhom vat tu"], ten_vat_tu: ["ten vat tu", "ten vtyt"], ma_hieu: ["ma hieu"], quy_cach: ["quy cach"],
  hang_sx: ["hang sx", "hang san xuat"], nuoc_sx: ["nuoc sx", "nuoc san xuat"], don_vi_tinh: ["don vi tinh"], don_gia: ["don gia"], don_gia_bh: ["don gia bh"],
  tyle_tt_bh: ["tyle tt bh", "ty le thanh toan"], nha_thau: ["nha thau"], tt_thau: ["tt thau"], tu_ngay: ["tu ngay"], den_ngay: ["den ngay"],
  ma_cskcb: ["ma cskcb"], dvkt: ["dvkt"], quy_dinh: ["quy dinh thanh toan"],
};
const REQUIRED = ["ma_vat_tu"];
const findCol = (header: string[], aliases: string[]) => { for (const a of aliases) { const i = header.indexOf(a); if (i >= 0) return i; } return -1; };

/** Khóa duy nhất của một dòng danh mục (khớp chỉ mục duy nhất trong DB). */
export const catalogKey = (d: Pick<CatalogDraft, "ma_cskcb" | "ma_vat_tu" | "ma_hieu" | "tu_ngay" | "so_qd_thau">) =>
  [d.ma_cskcb ?? "", d.ma_vat_tu.toLowerCase(), d.ma_hieu ?? "", d.tu_ngay ?? "", d.so_qd_thau ?? ""].join("\u0001");

const editDistanceAtMost1 = (a: string, b: string) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length === b.length) { i++; j++; } else if (a.length > b.length) i++; else j++;
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
};

/**
 * Mã cơ sở KCB lệch đúng một ký tự so với mã chiếm đa số (≥ 80% số dòng có mã) được coi là gõ sai và chuẩn hóa về mã đa số;
 * mã gốc vẫn được giữ ở `ma_cskcb_nguon` để đối chiếu. Mã lệch nhiều hơn một ký tự không bị đổi mà chỉ được báo lại.
 */
export function normalizeFacilityCodes(drafts: CatalogDraft[]): { dominant: string | null; normalized: { from: string; to: string; rows: number }[]; codes: { code: string; rows: number }[] } {
  const count = new Map<string, number>();
  for (const d of drafts) if (d.ma_cskcb) count.set(d.ma_cskcb, (count.get(d.ma_cskcb) ?? 0) + 1);
  const codes = [...count.entries()].map(([code, rows]) => ({ code, rows })).sort((a, b) => b.rows - a.rows);
  const withCode = codes.reduce((s, c) => s + c.rows, 0);
  const dominant = codes.length && codes[0].rows / withCode >= 0.8 ? codes[0].code : null;
  const normalized: { from: string; to: string; rows: number }[] = [];
  if (dominant) {
    for (const c of codes.slice(1)) {
      if (!editDistanceAtMost1(c.code, dominant)) continue;
      for (const d of drafts) if (d.ma_cskcb === c.code) { d.ma_cskcb_nguon = c.code; d.ma_cskcb = dominant; }
      normalized.push({ from: c.code, to: dominant, rows: c.rows });
    }
  }
  return { dominant, normalized, codes };
}

export type CatalogParse = {
  items: CatalogDraft[]; missing: string[];
  stats: { valid: number; duplicate_key: number; bad_format: number; bad_dates: number; expired: number; active: number; upcoming: number; unknown: number; blank: number; distinct_codes: number; multi_stage_codes: number };
  facilities: { dominant: string | null; normalized: { from: string; to: string; rows: number }[]; codes: { code: string; rows: number }[] };
};

/** Đọc bảng Excel (hàng đầu có tên cột) thành danh mục VTYT thầu. `today` = YYYY-MM-DD để gắn nhãn còn/hết hiệu lực. */
export function parseVtytCatalogRows(rows: unknown[][], today: string, facilityOverride?: string | null): CatalogParse {
  const emptyStats = { valid: 0, duplicate_key: 0, bad_format: 0, bad_dates: 0, expired: 0, active: 0, upcoming: 0, unknown: 0, blank: 0, distinct_codes: 0, multi_stage_codes: 0 };
  const noFac = { dominant: null, normalized: [], codes: [] };
  let best = -1, bestScore = 0;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const h = (rows[i] ?? []).map((c) => normHeader(cell(c)));
    const score = Object.values(ALIAS).filter((al) => findCol(h, al) >= 0).length;
    if (score > bestScore) { best = i; bestScore = score; }
  }
  if (best < 0) return { items: [], missing: REQUIRED, stats: emptyStats, facilities: noFac };
  const header = (rows[best] ?? []).map((c) => normHeader(cell(c)));
  const at: Record<string, number> = {}; for (const [f, al] of Object.entries(ALIAS)) at[f] = findCol(header, al);
  const missing = REQUIRED.filter((f) => at[f] < 0);
  if (missing.length) return { items: [], missing, stats: emptyStats, facilities: noFac };
  const get = (r: unknown[], f: string) => (at[f] >= 0 ? r[at[f]] : undefined);
  const txt = (r: unknown[], f: string) => cell(get(r, f)) || null;
  const stats = { ...emptyStats };
  const seen = new Set<string>(); const items: CatalogDraft[] = [];
  for (const r of rows.slice(best + 1)) {
    if (!r || r.every((c) => cell(c) === "")) continue;
    const ma = cell(get(r, "ma_vat_tu"));
    // Dòng chỉ còn công thức/số thứ tự (không có mã lẫn tên) không phải dữ liệu.
    if (!ma) { if (cell(get(r, "ten_vat_tu"))) stats.bad_format++; else stats.blank++; continue; }
    const rawFrom = get(r, "tu_ngay"), rawTo = get(r, "den_ngay");
    const tu = normalizeTenderDate(rawFrom), den = normalizeTenderDate(rawTo);
    if ((cell(rawFrom) && !tu) || (cell(rawTo) && !den)) { stats.bad_dates++; continue; }
    if (tu && den && den < tu) { stats.bad_dates++; continue; }
    const ref = parseTenderRef(get(r, "tt_thau"));
    const draft: CatalogDraft = {
      ma_cskcb: facilityOverride || txt(r, "ma_cskcb"), ma_cskcb_nguon: null, ma_vat_tu: ma, nhom_vat_tu: ma.slice(0, 10) || null, ten_nhom_vat_tu: txt(r, "nhom_text"),
      ten_vat_tu: txt(r, "ten_vat_tu"), ma_hieu: cell(get(r, "ma_hieu")).replace(/\r\n?/g, "\n") || null, quy_cach: txt(r, "quy_cach"), hang_sx: txt(r, "hang_sx"), nuoc_sx: txt(r, "nuoc_sx"), don_vi_tinh: txt(r, "don_vi_tinh"),
      don_gia: parseNumber(get(r, "don_gia")), don_gia_bh: parseNumber(get(r, "don_gia_bh")), tyle_tt_bh: parseNumber(get(r, "tyle_tt_bh")),
      nha_thau: txt(r, "nha_thau"), tt_thau: ref.tender_ref || null, so_qd_thau: ref.tender_decision, tu_ngay: tu, den_ngay: den,
      dvkt_codes: splitDvkt(get(r, "dvkt")), quy_dinh_thanh_toan: parsePaymentRule(get(r, "quy_dinh")).payment_rule, is_expired: false,
    };
    items.push(draft);
  }
  const facilities = facilityOverride ? { dominant: facilityOverride, normalized: [], codes: [{ code: facilityOverride, rows: items.length }] } : normalizeFacilityCodes(items);
  const codeCount = new Map<string, number>(); const out: CatalogDraft[] = [];
  for (const d of items) {
    const k = catalogKey(d);
    if (seen.has(k)) { stats.duplicate_key++; continue; }
    seen.add(k); out.push(d);
    d.is_expired = tenderStatus({ valid_from: d.tu_ngay, valid_to: d.den_ngay }, today) === "EXPIRED";
    const s = tenderStatus({ valid_from: d.tu_ngay, valid_to: d.den_ngay }, today);
    if (s === "ACTIVE") stats.active++; else if (s === "EXPIRED") stats.expired++; else if (s === "UPCOMING") stats.upcoming++; else stats.unknown++;
    const c = d.ma_vat_tu.toLowerCase(); codeCount.set(c, (codeCount.get(c) ?? 0) + 1);
  }
  stats.valid = out.length; stats.distinct_codes = codeCount.size; stats.multi_stage_codes = [...codeCount.values()].filter((n) => n > 1).length;
  return { items: out, missing: [], stats, facilities };
}

/** Một dòng danh mục → dạng TenderItem dùng chung với matchTender/summarizeTender (một cách đối chiếu duy nhất). */
export function catalogToTenderItem(r: CatalogRow): TenderItem {
  return {
    code: r.ma_vat_tu, name: r.ten_vat_tu, valid_from: r.tu_ngay, valid_to: r.den_ngay,
    attrs: {
      price: r.don_gia ?? undefined, price_bh: r.don_gia_bh ?? undefined, pay_ratio: r.tyle_tt_bh ?? undefined, supplier: r.nha_thau ?? undefined, unit: r.don_vi_tinh ?? undefined,
      brand_codes: r.ma_hieu ?? undefined, tender_decision: r.so_qd_thau ?? undefined, tender_ref: r.tt_thau ?? undefined, payment_rule: r.quy_dinh_thanh_toan ?? undefined,
      facility_code: r.ma_cskcb ?? undefined, dvkt: r.dvkt_codes ?? [], tender_package: parseTenderRef(r.tt_thau).tender_package ?? undefined,
      payment_cap: parsePaymentRule(r.quy_dinh_thanh_toan).payment_cap ?? undefined, payment_cap_unit: parsePaymentRule(r.quy_dinh_thanh_toan).payment_cap_unit ?? undefined,
    },
  };
}

export const CATALOG_SELECT = "id,ma_cskcb,ma_cskcb_nguon,ma_vat_tu,nhom_vat_tu,ten_nhom_vat_tu,ten_vat_tu,ma_hieu,quy_cach,hang_sx,nuoc_sx,don_vi_tinh,don_gia,don_gia_bh,tyle_tt_bh,nha_thau,tt_thau,so_qd_thau,tu_ngay,den_ngay,dvkt_codes,quy_dinh_thanh_toan,is_expired";

export const isFacilityCode = (v: unknown): v is string => typeof v === "string" && /^[0-9A-Za-z]{3,12}$/.test(v.trim());
