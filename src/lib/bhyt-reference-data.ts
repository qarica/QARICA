import { normHeader, parseDate, parseNumber } from "./technique-sources";
import { nameKey } from "./bhyt-review-engine";
import { normalizeTenderDate, parsePaymentRule, parseTenderRef, splitBrandCodes, splitDvkt } from "./bhyt-vtyt-tender";

// Dữ liệu tham chiếu của tổ chức cho rà soát BHYT (bảng bhyt_reference_items): hạng bệnh viện, danh mục thuốc/VTYT của cơ sở, danh mục thiết bị,
// báo cáo xuất nhập tồn phim, nhân viên y tế làm việc nơi khác. Hàm thuần: đọc file Excel/CSV đã đọc thành bảng, không gắn với một bệnh viện hay năm cụ thể.
export const REFERENCE_KINDS = ["HOSPITAL_PROFILE", "DRUG_CATALOG", "VTYT_CATALOG", "VTYT_TENDER", "EQUIPMENT", "FILM_STOCK", "STAFF_OTHER_SITE", "NO_ANESTHESIA_PRICE", "ANESTHESIA_GT_TWIN"] as const;
export type ReferenceKind = (typeof REFERENCE_KINDS)[number];
export const REFERENCE_KIND_LABEL: Record<ReferenceKind, string> = {
  HOSPITAL_PROFILE: "Hạng bệnh viện", DRUG_CATALOG: "Danh mục thuốc của cơ sở", VTYT_CATALOG: "Danh mục VTYT của cơ sở", VTYT_TENDER: "Danh mục VTYT trúng thầu (giá thầu, nhà thầu, hiệu lực)", EQUIPMENT: "Danh mục thiết bị (mã máy)",
  FILM_STOCK: "Báo cáo xuất nhập tồn phim", STAFF_OTHER_SITE: "Nhân viên y tế làm việc nơi khác", NO_ANESTHESIA_PRICE: "Phẫu thuật chưa có giá gây tê (theo giá của tỉnh)", ANESTHESIA_GT_TWIN: "Phẫu thuật có mã GT (giá gây tê thấp hơn giá gây mê)",
};
export const REFERENCE_KIND_HELP: Record<ReferenceKind, string> = {
  HOSPITAL_PROFILE: "Hạng bệnh viện (ĐB, I, II, III, IV) — nhập tay.",
  DRUG_CATALOG: "Cột: Mã thuốc, Tên thuốc, Hạng bệnh viện được dùng (vd I, II), Thanh toán riêng (Có/Không), Định mức/ca.",
  VTYT_CATALOG: "Cột: Mã VTYT, Tên VTYT, Thanh toán riêng (Có/Không), Chỉ tính khi có phẫu thuật thủ thuật (Có/Không), Định mức/ca.",
  VTYT_TENDER: "Cột: MA_VAT_TU, NHOM_VAT_TU, TEN_VAT_TU, MA_HIEU, DON_GIA, DON_GIA_BH, TYLE_TT_BH, NHA_THAU, TT_THAU, TU_NGAY, DEN_NGAY (YYYYMMDD), MA_CSKCB, DVKT, Quy định thanh toán… Một mã có thể có nhiều dòng (nhiều giai đoạn thầu). Dòng trống/công thức tự bỏ qua. Dùng để tra cứu giá thầu, tỷ lệ thanh toán, hiệu lực thầu và tự nhận Loại chi phí = Vật tư y tế; chưa bật kiểm tra tự động.",
  EQUIPMENT: "Cột: Mã máy, Tên máy, Hạn kiểm định (ngày), Công suất/ngày (số lượt). Mã máy ở menu Quản lý TTBYT được tự động dùng làm danh mục; chỉ nạp ở đây khi cần bổ sung hạn kiểm định hoặc công suất.",
  FILM_STOCK: "Cột: Tháng (MM/YYYY), Tên phim/vật tư (từ khóa), Số lượng sử dụng.",
  STAFF_OTHER_SITE: "Cột: Mã/Số CCHN, Cơ sở KCB khác, Từ ngày, Đến ngày.",
  NO_ANESTHESIA_PRICE: "Danh sách phẫu thuật có giá gây mê nhưng chưa có giá gây tê. Cột: Mã tương đương (hoặc Mã kỹ thuật theo TT23), Tên DVKT.",
  ANESTHESIA_GT_TWIN: "Danh sách phẫu thuật có mã tương đương đuôi _GT (giá phương pháp gây tê, thấp hơn giá mã không GT là giá gây mê). Cột: Mã DVKT dùng chung (mã có đuôi _GT hoặc mã gốc), Tên DVKT.",
};
export const GRADES = ["DB", "I", "II", "III", "IV"] as const;
export type Grade = (typeof GRADES)[number];

export type ReferenceDraft = { kind: ReferenceKind; code: string | null; name: string | null; name_key: string | null; period: string | null; valid_from: string | null; valid_to: string | null; attrs: Record<string, unknown> };
export type ReferenceItem = ReferenceDraft & { id?: string };

const cell = (v: unknown) => (v === null || v === undefined ? "" : String(v).replace(/ /g, " ").trim());
const find = (header: string[], aliases: string[]) => { for (const a of aliases) { const i = header.indexOf(a); if (i >= 0) return i; } for (const a of aliases) { if (a.length < 5) continue; const i = header.findIndex((h) => h.includes(a)); if (i >= 0) return i; } return -1; };
const bool = (v: string): boolean | null => { const k = normHeader(v); if (!k) return null; if (/^(co|c|x|yes|true|1|duoc)$/.test(k)) return true; if (/^(khong|k|no|false|0|ko)$/.test(k)) return false; return null; };
/** "II", "hang 2", "DB, I", "dac biet" → danh sách hạng chuẩn. */
export function parseGrades(v: string): Grade[] {
  const out = new Set<Grade>();
  for (const p of normHeader(v).split(/[\s,;/]+/)) {
    const t = p.replace(/^hang$/, "");
    if (!t) continue;
    if (t === "db" || t === "dac" || t === "biet") out.add("DB");
    else if (t === "i" || t === "1") out.add("I"); else if (t === "ii" || t === "2") out.add("II");
    else if (t === "iii" || t === "3") out.add("III"); else if (t === "iv" || t === "4") out.add("IV");
  }
  return [...out];
}
/** "03/2026", "3/2026", "2026-03", "032026", Date → "2026-03". */
export function parsePeriod(v: unknown): string | null {
  const t = cell(v);
  let m = /^(\d{4})[-/](\d{1,2})/.exec(t); if (m && +m[2] >= 1 && +m[2] <= 12) return `${m[1]}-${m[2].padStart(2, "0")}`;
  m = /^(\d{1,2})[-/](\d{4})$/.exec(t); if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, "0")}`;
  const d = parseDate(v); return d ? d.slice(0, 7) : null;
}

const COLS: Record<Exclude<ReferenceKind, "HOSPITAL_PROFILE">, Record<string, string[]>> = {
  DRUG_CATALOG: { code: ["ma thuoc", "ma", "ma duoc"], name: ["ten thuoc", "ten hoat chat", "ten"], grades: ["hang benh vien duoc dung", "hang benh vien", "hang duoc su dung", "ap dung hang"], pay_separately: ["thanh toan rieng"], max_per_case: ["dinh muc", "dinh muc ca", "so luong toi da"] },
  VTYT_CATALOG: { code: ["ma vtyt", "ma vat tu", "ma"], name: ["ten vtyt", "ten vat tu", "ten"], pay_separately: ["thanh toan rieng"], requires_procedure: ["chi tinh khi co phau thuat thu thuat", "chi tinh khi co pttt", "ngoai co cau gia"], max_per_case: ["dinh muc", "dinh muc ca", "so luong toi da"], grades: ["hang benh vien duoc dung", "hang benh vien"] },
  VTYT_TENDER: { code: ["ma vat tu", "ma vtyt"], name: ["ten vat tu", "ten vtyt"], group_name: ["nhom vat tu"], brand: ["ma hieu"], spec: ["quy cach"], maker: ["hang sx", "hang san xuat"], country: ["nuoc sx", "nuoc san xuat"], unit: ["don vi tinh"], price: ["don gia"], price_bh: ["don gia bh"], pay_ratio: ["tyle tt bh", "ty le thanh toan"], quantity: ["so luong"], norm: ["dinh muc"], supplier: ["nha thau"], tender_ref: ["tt thau"], from: ["tu ngay"], to: ["den ngay"], facility_code: ["ma cskcb"], tender_type: ["loai thau"], won_qty: ["so luong trung thau"], dvkt: ["dvkt"], group10: ["ma nhom"], tt04: ["stt thong tu 04"], pay_rule: ["quy dinh thanh toan"] },
  EQUIPMENT: { code: ["ma may", "ma thiet bi"], name: ["ten may", "ten thiet bi"], inspection_expiry: ["han kiem dinh", "ngay het han kiem dinh", "kiem dinh den ngay"], max_per_day: ["cong suat ngay", "cong suat", "so luot toi da ngay"] },
  FILM_STOCK: { period: ["thang", "ky bao cao", "thang bao cao"], match: ["ten phim vat tu", "ten phim", "loai phim", "ten vat tu"], used: ["so luong su dung", "su dung", "xuat dung", "so luong"] },
  ANESTHESIA_GT_TWIN: { code: ["ma dvkt dung chung", "ma tuong duong", "ma dvkt", "ma"], name: ["ten ky thuat theo tt23 2024", "ten dvkt", "ten dich vu ky thuat", "ten dich vu", "ten"] },
  NO_ANESTHESIA_PRICE: { code: ["ma tuong duong", "ma ky thuat theo tt23 2024", "ma ky thuat", "ma dvkt", "ma"], name: ["ten dvkt", "ten dich vu ky thuat", "ten dich vu", "ten"] },
  STAFF_OTHER_SITE: { code: ["so cchn", "ma nvyt", "ma bac si", "ma nhan vien", "ma"], facility: ["co so kcb khac", "noi lam viec khac", "ten co so"], from: ["tu ngay"], to: ["den ngay"] },
};

/** Đọc một bảng (hàng đầu có tên cột) thành bản ghi tham chiếu theo loại. Trả về cả danh sách cột thiếu để báo người dùng. */
export function parseReferenceRows(kind: Exclude<ReferenceKind, "HOSPITAL_PROFILE">, rows: unknown[][]): { items: ReferenceDraft[]; missing: string[]; skipped: number; blank?: number; bad_dates?: number } {
  const spec = COLS[kind];
  const need: Record<string, string[]> = { DRUG_CATALOG: ["code"], VTYT_CATALOG: ["code"], VTYT_TENDER: ["code"], EQUIPMENT: ["code"], FILM_STOCK: ["period", "match", "used"], STAFF_OTHER_SITE: ["code", "from"], NO_ANESTHESIA_PRICE: ["code"], ANESTHESIA_GT_TWIN: ["code"] };
  let best = -1, bestScore = 0;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const h = (rows[i] ?? []).map((c) => normHeader(cell(c)));
    const score = Object.values(spec).filter((al) => find(h, al) >= 0).length;
    if (score > bestScore) { best = i; bestScore = score; }
  }
  if (best < 0) return { items: [], missing: need[kind], skipped: 0 };
  const header = (rows[best] ?? []).map((c) => normHeader(cell(c)));
  const at: Record<string, number> = {}; for (const [f, al] of Object.entries(spec)) at[f] = find(header, al);
  const missing = need[kind].filter((f) => at[f] < 0);
  if (missing.length) return { items: [], missing, skipped: 0 };
  const get = (r: unknown[], f: string) => (at[f] >= 0 ? r[at[f]] : undefined);
  const items: ReferenceDraft[] = []; let skipped = 0, blank = 0, badDates = 0;
  for (const r of rows.slice(best + 1)) {
    if (!r || r.every((c) => cell(c) === "")) continue;
    const base: ReferenceDraft = { kind, code: cell(get(r, "code")) || null, name: cell(get(r, "name")) || null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: {} };
    if (base.name) base.name_key = nameKey(base.name).slice(0, 190) || null;
    if (kind === "VTYT_TENDER") {
      // Dòng trống chỉ chứa công thức/số thứ tự (không có mã và tên) không tính là dòng lỗi.
      if (!base.code) { if (base.name) skipped++; else blank++; continue; }
      const rawFrom = get(r, "from"), rawTo = get(r, "to");
      base.valid_from = normalizeTenderDate(rawFrom); base.valid_to = normalizeTenderDate(rawTo);
      if ((cell(rawFrom) && !base.valid_from) || (cell(rawTo) && !base.valid_to)) badDates++;
      const set = (k: string, v: unknown) => { if (v !== null && v !== undefined && v !== "") base.attrs[k] = v; };
      const txt = (f: string) => cell(get(r, f)) || null;
      const brand = cell(get(r, "brand")); if (brand) { base.attrs.brand_codes = brand; base.attrs.brand_list = splitBrandCodes(brand); }
      for (const [k, f] of [["group_name", "group_name"], ["spec", "spec"], ["maker", "maker"], ["country", "country"], ["unit", "unit"], ["supplier", "supplier"], ["facility_code", "facility_code"], ["tender_type", "tender_type"], ["group10", "group10"], ["tt04", "tt04"]] as const) set(k, txt(f));
      for (const [k, f] of [["price", "price"], ["price_bh", "price_bh"], ["pay_ratio", "pay_ratio"], ["quantity", "quantity"], ["norm", "norm"], ["won_qty", "won_qty"]] as const) set(k, parseNumber(get(r, f)));
      const dv = splitDvkt(get(r, "dvkt")); if (dv.length) base.attrs.dvkt = dv;
      const ref = parseTenderRef(get(r, "tender_ref")); if (ref.tender_ref) for (const [k, v] of Object.entries(ref)) set(k, v);
      const pr = parsePaymentRule(get(r, "pay_rule")); for (const [k, v] of Object.entries(pr)) set(k, v);
    } else if (kind === "DRUG_CATALOG" || kind === "VTYT_CATALOG") {
      if (!base.code) { skipped++; continue; }
      const g = parseGrades(cell(get(r, "grades"))); if (g.length) base.attrs.grades = g;
      const ps = bool(cell(get(r, "pay_separately"))); if (ps !== null) base.attrs.pay_separately = ps;
      const rp = bool(cell(get(r, "requires_procedure"))); if (rp !== null) base.attrs.requires_procedure = rp;
      const mx = parseNumber(get(r, "max_per_case")); if (mx !== null && mx > 0) base.attrs.max_per_case = mx;
    } else if (kind === "ANESTHESIA_GT_TWIN") {
      // Mã có đuôi _GT → lưu mã gốc (không GT) làm khóa tra cứu, giữ mã GT trong attrs.
      if (!base.code) { skipped++; continue; }
      if (/_gt$/i.test(base.code)) { base.attrs.gt_code = base.code; base.code = base.code.replace(/_gt$/i, ""); } else base.attrs.gt_code = `${base.code}_GT`;
    } else if (kind === "NO_ANESTHESIA_PRICE") {
      if (!base.code) { skipped++; continue; }
    } else if (kind === "EQUIPMENT") {
      if (!base.code) { skipped++; continue; }
      const ex = parseDate(get(r, "inspection_expiry")); if (ex) base.attrs.inspection_expiry = ex;
      const mx = parseNumber(get(r, "max_per_day")); if (mx !== null && mx > 0) base.attrs.max_per_day = mx;
    } else if (kind === "FILM_STOCK") {
      const period = parsePeriod(get(r, "period")); const match = cell(get(r, "match")); const used = parseNumber(get(r, "used"));
      if (!period || !match || used === null) { skipped++; continue; }
      base.period = period; base.name = match; base.name_key = nameKey(match).slice(0, 190) || null; base.attrs.used = used;
    } else {
      const from = parseDate(get(r, "from")); if (!base.code || !from) { skipped++; continue; }
      base.valid_from = from; base.valid_to = parseDate(get(r, "to")) || null; const fac = cell(get(r, "facility")); if (fac) base.attrs.facility = fac;
    }
    items.push(base);
  }
  return { items, missing: [], skipped, blank, bad_dates: badDates };
}

/** Đọc dữ liệu tham chiếu của tổ chức. Phân trang để vượt giới hạn 1000 dòng của API. */
export async function loadReferenceItems(admin: any, organizationId: string): Promise<ReferenceItem[]> {
  const out: ReferenceItem[] = [];
  for (let from = 0; from < 200000; from += 1000) {
    const { data } = await admin.from("bhyt_reference_items").select("id,kind,code,name,name_key,period,valid_from,valid_to,attrs").eq("organization_id", organizationId).order("id").range(from, from + 999);
    out.push(...((data ?? []) as ReferenceItem[]));
    if (!data || data.length < 1000) break;
  }
  return withManagedEquipment(out, await loadManagedEquipment(admin, organizationId));
}

/** Thiết bị đang quản lý ở menu TTBYT (medical_equipment) → danh mục "mã máy" cho rule REF_EQUIP_*; một nguồn sự thật, không nạp song song. */
export async function loadManagedEquipment(admin: any, organizationId: string): Promise<ReferenceItem[]> {
  const out: ReferenceItem[] = [];
  for (let from = 0; from < 200000; from += 1000) {
    const { data, error } = await admin.from("medical_equipment").select("machine_code,equipment_name").eq("organization_id", organizationId).not("machine_code", "is", null).order("id").range(from, from + 999);
    if (error) return out;
    for (const r of (data ?? []) as { machine_code: string | null; equipment_name: string | null }[]) {
      const code = (r.machine_code ?? "").trim();
      if (code) out.push({ kind: "EQUIPMENT", code, name: r.equipment_name ?? null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: { source: "medical_equipment" } });
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Gộp: dòng EQUIPMENT nhập tay/Excel (có hạn kiểm định, công suất) được ưu tiên, TTBYT bổ sung các mã máy còn lại. */
export function withManagedEquipment(items: ReferenceItem[], managed: ReferenceItem[]): ReferenceItem[] {
  const have = new Set(items.filter((i) => i.kind === "EQUIPMENT" && i.code).map((i) => String(i.code).trim().toLowerCase()));
  const extra: ReferenceItem[] = [];
  for (const m of managed) { const k = String(m.code).trim().toLowerCase(); if (have.has(k)) continue; have.add(k); extra.push(m); }
  return [...items, ...extra];
}
