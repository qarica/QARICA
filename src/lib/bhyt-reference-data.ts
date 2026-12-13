import { normHeader, parseDate, parseNumber } from "./technique-sources";
import { nameKey } from "./bhyt-review-engine";

// Dữ liệu tham chiếu của tổ chức cho rà soát BHYT (bảng bhyt_reference_items): hạng bệnh viện, danh mục thuốc/VTYT của cơ sở, danh mục thiết bị,
// báo cáo xuất nhập tồn phim, nhân viên y tế làm việc nơi khác. Hàm thuần: đọc file Excel/CSV đã đọc thành bảng, không gắn với một bệnh viện hay năm cụ thể.
export const REFERENCE_KINDS = ["HOSPITAL_PROFILE", "DRUG_CATALOG", "VTYT_CATALOG", "EQUIPMENT", "FILM_STOCK", "STAFF_OTHER_SITE", "NO_ANESTHESIA_PRICE", "ANESTHESIA_GT_TWIN", "EQUIP_REQUIRED"] as const;
export type ReferenceKind = (typeof REFERENCE_KINDS)[number];
export const REFERENCE_KIND_LABEL: Record<ReferenceKind, string> = {
  HOSPITAL_PROFILE: "Hạng bệnh viện", DRUG_CATALOG: "Danh mục thuốc của cơ sở", VTYT_CATALOG: "Danh mục VTYT của cơ sở", EQUIPMENT: "Danh mục thiết bị (mã máy)",
  FILM_STOCK: "Báo cáo xuất nhập tồn phim", STAFF_OTHER_SITE: "Nhân viên y tế làm việc nơi khác", NO_ANESTHESIA_PRICE: "Phẫu thuật chưa có giá gây tê (theo giá của tỉnh)", ANESTHESIA_GT_TWIN: "Phẫu thuật có mã GT (giá gây tê thấp hơn giá gây mê)", EQUIP_REQUIRED: "Dịch vụ kỹ thuật bắt buộc gửi kèm mã máy",
};
export const REFERENCE_KIND_HELP: Record<ReferenceKind, string> = {
  HOSPITAL_PROFILE: "Hạng bệnh viện (ĐB, I, II, III, IV) — nhập tay.",
  DRUG_CATALOG: "Cột: Mã thuốc, Tên thuốc, Hạng bệnh viện được dùng (vd I, II), Thanh toán riêng (Có/Không), Định mức/ca.",
  VTYT_CATALOG: "Cột: Mã VTYT, Tên VTYT, Thanh toán riêng (Có/Không), Chỉ tính khi có phẫu thuật thủ thuật (Có/Không), Định mức/ca.",
  EQUIPMENT: "Cột: Mã máy, Tên máy, Hạn kiểm định (ngày), Công suất/ngày (số lượt). Mã máy ở menu Quản lý TTBYT được tự động dùng làm danh mục; chỉ nạp ở đây khi cần bổ sung hạn kiểm định hoặc công suất.",
  FILM_STOCK: "Cột: Tháng (MM/YYYY), Tên phim/vật tư (từ khóa), Số lượng sử dụng.",
  STAFF_OTHER_SITE: "Cột: Mã/Số CCHN, Cơ sở KCB khác, Từ ngày, Đến ngày.",
  NO_ANESTHESIA_PRICE: "Danh sách phẫu thuật có giá gây mê nhưng chưa có giá gây tê. Cột: Mã tương đương (hoặc Mã kỹ thuật theo TT23), Tên DVKT.",
  EQUIP_REQUIRED: "Danh sách DVKT bắt buộc có mã máy thực hiện. Cột: Mã DVKT, Tên DVKT theo TT23, Tên DVKT phê duyệt; có thể thêm cột Hiệu lực từ / Hiệu lực đến (hoặc chọn ngày áp dụng cho cả file). Đã nạp thì quy tắc “thiếu mã máy” chỉ báo các mã trong danh sách; chưa nạp thì giữ cách chạy cũ (mọi xét nghiệm/chẩn đoán hình ảnh).",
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
  EQUIPMENT: { code: ["ma may", "ma thiet bi"], name: ["ten may", "ten thiet bi"], inspection_expiry: ["han kiem dinh", "ngay het han kiem dinh", "kiem dinh den ngay"], max_per_day: ["cong suat ngay", "cong suat", "so luot toi da ngay"] },
  FILM_STOCK: { period: ["thang", "ky bao cao", "thang bao cao"], match: ["ten phim vat tu", "ten phim", "loai phim", "ten vat tu"], used: ["so luong su dung", "su dung", "xuat dung", "so luong"] },
  ANESTHESIA_GT_TWIN: { code: ["ma dvkt dung chung", "ma tuong duong", "ma dvkt", "ma"], name: ["ten ky thuat theo tt23 2024", "ten dvkt", "ten dich vu ky thuat", "ten dich vu", "ten"] },
  EQUIP_REQUIRED: { code: ["ma dvkt", "ma dich vu ky thuat", "ma dich vu", "ma"], name: ["ten dvkt phe duyet", "ten dvkt tt23", "ten dvkt", "ten"], name_tt23: ["ten dvkt tt23", "ten dvkt theo tt23"], name_approved: ["ten dvkt phe duyet", "ten phe duyet"], from: ["hieu luc tu", "tu ngay", "ngay ap dung"], to: ["hieu luc den", "den ngay", "het hieu luc"] },
  NO_ANESTHESIA_PRICE: { code: ["ma tuong duong", "ma ky thuat theo tt23 2024", "ma ky thuat", "ma dvkt", "ma"], name: ["ten dvkt", "ten dich vu ky thuat", "ten dich vu", "ten"] },
  STAFF_OTHER_SITE: { code: ["so cchn", "ma nvyt", "ma bac si", "ma nhan vien", "ma"], facility: ["co so kcb khac", "noi lam viec khac", "ten co so"], from: ["tu ngay"], to: ["den ngay"] },
};

/** Đọc một bảng (hàng đầu có tên cột) thành bản ghi tham chiếu theo loại. Trả về cả danh sách cột thiếu để báo người dùng. */
export function parseReferenceRows(kind: Exclude<ReferenceKind, "HOSPITAL_PROFILE">, rows: unknown[][]): { items: ReferenceDraft[]; missing: string[]; skipped: number } {
  const spec = COLS[kind];
  const need: Record<string, string[]> = { DRUG_CATALOG: ["code"], VTYT_CATALOG: ["code"], EQUIPMENT: ["code"], FILM_STOCK: ["period", "match", "used"], STAFF_OTHER_SITE: ["code", "from"], NO_ANESTHESIA_PRICE: ["code"], ANESTHESIA_GT_TWIN: ["code"], EQUIP_REQUIRED: ["code"] };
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
  const items: ReferenceDraft[] = []; let skipped = 0;
  for (const r of rows.slice(best + 1)) {
    if (!r || r.every((c) => cell(c) === "")) continue;
    const base: ReferenceDraft = { kind, code: cell(get(r, "code")) || null, name: cell(get(r, "name")) || null, name_key: null, period: null, valid_from: null, valid_to: null, attrs: {} };
    if (base.name) base.name_key = nameKey(base.name).slice(0, 190) || null;
    if (kind === "DRUG_CATALOG" || kind === "VTYT_CATALOG") {
      if (!base.code) { skipped++; continue; }
      const g = parseGrades(cell(get(r, "grades"))); if (g.length) base.attrs.grades = g;
      const ps = bool(cell(get(r, "pay_separately"))); if (ps !== null) base.attrs.pay_separately = ps;
      const rp = bool(cell(get(r, "requires_procedure"))); if (rp !== null) base.attrs.requires_procedure = rp;
      const mx = parseNumber(get(r, "max_per_case")); if (mx !== null && mx > 0) base.attrs.max_per_case = mx;
    } else if (kind === "ANESTHESIA_GT_TWIN") {
      // Mã có đuôi _GT → lưu mã gốc (không GT) làm khóa tra cứu, giữ mã GT trong attrs.
      if (!base.code) { skipped++; continue; }
      if (/_gt$/i.test(base.code)) { base.attrs.gt_code = base.code; base.code = base.code.replace(/_gt$/i, ""); } else base.attrs.gt_code = `${base.code}_GT`;
    } else if (kind === "EQUIP_REQUIRED") {
      if (!base.code) { skipped++; continue; }
      base.code = base.code.replace(/\s+/g, "");
      const t = cell(get(r, "name_tt23")), a = cell(get(r, "name_approved"));
      if (t) base.attrs.name_tt23 = t; if (a) base.attrs.name_approved = a;
      base.valid_from = parseDate(get(r, "from")) || null; base.valid_to = parseDate(get(r, "to")) || null;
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
  return { items, missing: [], skipped };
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

/** Mã DVKT gốc để đối chiếu danh sách bắt buộc mã máy: bỏ đuôi hậu tố của HIS (vd "_TB", "_GT"), không phân biệt hoa thường. */
export const equipRequiredKey = (code: string | null | undefined): string => (code ?? "").trim().toLowerCase().split("_")[0];
/** Dòng danh sách "bắt buộc mã máy" có hiệu lực vào ngày YYYY-MM-DD (không có ngày thì coi là còn hiệu lực). */
export function equipRequiredActive(i: { valid_from: string | null; valid_to: string | null }, day: string | null): boolean {
  if (!day) return true;
  return (!i.valid_from || i.valid_from <= day) && (!i.valid_to || i.valid_to >= day);
}
/** Thống kê xem trước danh sách bắt buộc mã máy: số mã duy nhất, dòng trùng mã, dòng tên TT23 khác tên phê duyệt. */
export function equipRequiredStats(items: ReferenceDraft[]): { unique_codes: number; duplicate_rows: number; name_differs: number } {
  const seen = new Set<string>(); let dup = 0, diff = 0;
  for (const i of items) {
    const k = equipRequiredKey(i.code); if (seen.has(k)) dup++; else seen.add(k);
    const t = String(i.attrs.name_tt23 ?? "").trim(), a = String(i.attrs.name_approved ?? "").trim();
    if (t && a && nameKey(t) !== nameKey(a)) diff++;
  }
  return { unique_codes: seen.size, duplicate_rows: dup, name_differs: diff };
}
