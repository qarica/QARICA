// Các dòng HIS của một kỹ thuật TT23 và phần xem trước khi nhập lại file HIS.
// Một tên kỹ thuật TT23 có thể có nhiều dòng trên HIS (theo đơn giá bệnh viện), nhưng giá thanh toán BHYT chỉ có 2 mức:
// giá gây mê (mã tương đương không có đuôi) và giá gây tê (mã tương đương có đuôi _GT, nếu kỹ thuật có giá gây tê).

export type HisRecord = {
  id: string;
  code: string;
  name: string | null;
  ref_code: string | null;
  price_bhyt: number | null;
  price_fee: number | null;
  department_name: string | null;
  imported_at: string | null;
  updated_at: string | null;
};

/** Khóa kỹ thuật mức Phụ lục 1 (CC.NNNN), giống hàm SQL public.qlcl_technique_key_v1. */
export function techniqueKey(code: string | null | undefined): string {
  const c = String(code ?? "").trim().toLowerCase();
  if (/^\d{1,2}\.\d{1,5}$/.test(c) || /^\d{1,2}\.\d{1,5}\.\w+$/.test(c)) {
    const [chapter, num] = c.split(".");
    return `${chapter.padStart(2, "0")}.${num.padStart(4, "0")}`;
  }
  return c;
}

/** Khóa của một dòng HIS: theo mã tương đương nếu có, không thì theo mã HIS (giống màn đối chiếu). */
export const hisKey = (r: Pick<HisRecord, "code" | "ref_code">) => techniqueKey((r.ref_code ?? "").trim() || r.code);

/** Các cách viết mã PL1 có thể có của một khóa CC.NNNN (danh sách BYT lưu cả "3.1951" lẫn "03.1951"). */
export function keyCodeForms(key: string): string[] {
  const m = /^(\d{2})\.(\d{4})$/.exec(key);
  if (!m) return [key];
  const chapters = Array.from(new Set([m[1], String(Number(m[1]))]));
  const nums = Array.from(new Set([m[2], String(Number(m[2]))]));
  return chapters.flatMap((c) => nums.map((n) => `${c}.${n}`));
}

/** Mã tương đương bỏ đuôi _GT, và cho biết dòng tính giá gây tê hay gây mê. */
export function anesthesiaOf(refCode: string | null | undefined): { base: string | null; kind: "GT" | "GM" | null } {
  const ref = String(refCode ?? "").trim();
  if (!ref) return { base: null, kind: null };
  if (/_gt$/i.test(ref)) return { base: ref.replace(/_gt$/i, ""), kind: "GT" };
  if (/^\d{1,2}\.\d+\.\w+$/.test(ref)) return { base: ref, kind: "GM" };
  return { base: ref, kind: null };
}

export type HisLineContext = {
  nqPrice: Map<string, number>; // mã tương đương (chữ thường) -> giá BHYT theo NQ
  gtTwin: Set<string>; // mã gốc (chữ thường) có giá gây tê
  noGt: Set<string>; // mã gốc (chữ thường) thuộc danh mục không có giá gây tê
  lastImportAt: string | null; // lần nhập file HIS gần nhất
  keptCodes: Set<string>; // mã HIS được giữ nguyên ở lần nhập gần nhất (chữ thường)
};

export type HisLineView = HisRecord & {
  anesthesia: "GT" | "GM" | null;
  base_ref: string | null;
  nq_price: number | null;
  qarica_only: boolean;
  edited_on_qarica: boolean;
  shown_in_list: boolean;
  flags: string[];
};

const MARGIN_MS = 60_000;
const after = (t: string | null | undefined, ref: string | null) => !!t && !!ref && Date.parse(t) > Date.parse(ref) + MARGIN_MS;

/** Dòng thêm trên QARICA sau lần nhập HIS gần nhất (không đến từ file HIS). */
export const isQaricaOnly = (r: Pick<HisRecord, "imported_at">, lastImportAt: string | null) => after(r.imported_at, lastImportAt);
/** Dòng đã sửa trên QARICA sau lần nhập HIS gần nhất, hoặc được giữ nguyên ở lần nhập đó. */
export const isEditedOnQarica = (r: Pick<HisRecord, "code" | "updated_at">, lastImportAt: string | null, keptCodes: Set<string>) =>
  after(r.updated_at, lastImportAt) || keptCodes.has(r.code.trim().toLowerCase());

/** Dòng mà màn đối chiếu đang hiện cho kỹ thuật: dòng có giá BHYT cao nhất (giống hàm SQL qlcl_technique_scope_rows_v1). */
export function pickShownLine<T extends Pick<HisRecord, "price_bhyt">>(lines: T[]): T | null {
  let best: T | null = null;
  for (const l of lines) {
    const p = Number(l.price_bhyt ?? 0), b = Number(best?.price_bhyt ?? 0);
    if (!best || (p > 0 && !(b > 0)) || (p > 0 && b > 0 && p > b)) best = l;
  }
  return best;
}

export function describeHisLines(lines: HisRecord[], ctx: HisLineContext): HisLineView[] {
  const shown = pickShownLine(lines);
  const views = lines.map((r) => {
    const { base, kind } = anesthesiaOf(r.ref_code);
    const baseKey = (base ?? "").toLowerCase();
    const nq = base ? ctx.nqPrice.get(baseKey) ?? null : null;
    const flags: string[] = [];
    const bhyt = Number(r.price_bhyt ?? 0);
    if (!(bhyt > 0)) flags.push("Thiếu giá BHYT");
    if (r.price_fee === null || r.price_fee === undefined) flags.push("Thiếu giá viện phí");
    if (base && nq === null) flags.push("Mã tương đương không có trong bảng giá NQ");
    if (kind === "GT") {
      if (ctx.noGt.has(baseKey)) flags.push("Mã thuộc danh mục không có giá gây tê");
      else if (!ctx.gtTwin.has(baseKey)) flags.push("Mã gốc không có trong danh sách có giá gây tê");
      if (nq !== null && bhyt > 0 && bhyt >= nq) flags.push("Giá gây tê không thấp hơn giá gây mê theo NQ");
    } else if (nq !== null && bhyt > 0 && bhyt !== nq) {
      flags.push("Lệch giá gây mê theo NQ");
    }
    return {
      ...r,
      anesthesia: kind,
      base_ref: base,
      nq_price: nq,
      qarica_only: isQaricaOnly(r, ctx.lastImportAt),
      edited_on_qarica: isEditedOnQarica(r, ctx.lastImportAt, ctx.keptCodes),
      shown_in_list: r === shown,
      flags,
    };
  });
  // Theo quy tắc: mỗi kỹ thuật chỉ có tối đa 2 giá thanh toán (gây mê, gây tê) cho cùng một mã gốc.
  const pricesByBase = new Map<string, Set<number>>();
  for (const v of views) {
    if (!v.base_ref || !v.anesthesia || !(Number(v.price_bhyt) > 0)) continue;
    const k = `${v.base_ref.toLowerCase()}|${v.anesthesia}`;
    const set = pricesByBase.get(k) ?? new Set<number>();
    set.add(Number(v.price_bhyt));
    pricesByBase.set(k, set);
  }
  for (const v of views) {
    if (!v.base_ref || !v.anesthesia) continue;
    if ((pricesByBase.get(`${v.base_ref.toLowerCase()}|${v.anesthesia}`)?.size ?? 0) > 1) {
      v.flags.push(v.anesthesia === "GT" ? "Cùng mã gây tê nhưng có nhiều giá BHYT" : "Cùng mã gây mê nhưng có nhiều giá BHYT");
    }
  }
  return views.sort((a, b) => Number(b.shown_in_list) - Number(a.shown_in_list) || Number(b.price_bhyt ?? 0) - Number(a.price_bhyt ?? 0) || a.code.localeCompare(b.code));
}

// ---- Xem trước khi nhập lại file HIS ----

export const HIS_DIFF_FIELDS = ["ref_code", "price_bhyt", "price_fee", "name", "department_name"] as const;
export type HisDiffField = (typeof HIS_DIFF_FIELDS)[number];
export const HIS_DIFF_LABEL: Record<HisDiffField, string> = {
  ref_code: "Mã tương đương",
  price_bhyt: "Giá BHYT",
  price_fee: "Giá viện phí",
  name: "Tên",
  department_name: "Khoa",
};

export type HisChange = { code: string; name: string | null; edited_on_qarica: boolean; qarica_only: boolean; fields: { field: HisDiffField; old: string | number | null; new: string | number | null }[] };
export type HisDiff = {
  changed: HisChange[];
  changedCount: number;
  editedChangedCount: number;
  editedCodes: string[]; // mã HIS (chữ thường) sẽ bị đổi nhưng đã sửa trên QARICA
  unchangedCount: number;
  added: number;
  addedOutOfScope: number;
  missing: { code: string; name: string | null; ref_code: string | null; qarica_only: boolean; edited_on_qarica: boolean }[];
  missingCount: number;
  editedMissingCodes: string[]; // mã HIS (chữ thường) đã sửa trên QARICA, không có trong file
};

const sameValue = (field: HisDiffField, a: unknown, b: unknown) => {
  if (field === "price_bhyt" || field === "price_fee") return a !== null && a !== undefined && b !== null && b !== undefined && Number(a) === Number(b);
  return String(a ?? "").trim() === String(b ?? "").trim();
};

/**
 * So file HIS sắp nhập với dữ liệu đang có, đúng như hàm nhập sẽ làm: cập nhật theo mã HIS, ô trống trong file giữ giá trị cũ,
 * không xóa dòng nào; dòng mới chỉ được lưu nếu thuộc danh sách BYT đã duyệt (inScope).
 */
export function diffHisImport(existing: HisRecord[], incoming: Record<string, unknown>[], ctx: { lastImportAt: string | null; keptCodes: Set<string>; inScope: (key: string) => boolean; listLimit?: number }): HisDiff {
  const limit = ctx.listLimit ?? 500;
  const byCode = new Map(existing.map((r) => [r.code.trim().toLowerCase(), r]));
  const seen = new Set<string>();
  const changed: HisChange[] = [];
  let unchanged = 0, added = 0, addedOut = 0;
  for (const rec of incoming) {
    const code = String(rec.code ?? "").trim();
    const lc = code.toLowerCase();
    if (!code || seen.has(lc)) continue;
    seen.add(lc);
    const old = byCode.get(lc);
    if (!old) {
      const ref = String(rec.ref_code ?? "").trim();
      if (ctx.inScope(techniqueKey(ref || code))) added++;
      else addedOut++;
      continue;
    }
    const fields: HisChange["fields"] = [];
    for (const f of HIS_DIFF_FIELDS) {
      const nv = rec[f];
      if (nv === null || nv === undefined || String(nv).trim() === "") continue; // ô trống: hàm nhập giữ giá trị cũ
      if (!sameValue(f, old[f], nv)) fields.push({ field: f, old: (old[f] ?? null) as string | number | null, new: nv as string | number });
    }
    if (!fields.length) { unchanged++; continue; }
    changed.push({ code: old.code, name: old.name, edited_on_qarica: isEditedOnQarica(old, ctx.lastImportAt, ctx.keptCodes), qarica_only: isQaricaOnly(old, ctx.lastImportAt), fields });
  }
  changed.sort((a, b) => Number(b.edited_on_qarica) - Number(a.edited_on_qarica) || a.code.localeCompare(b.code));
  const missingAll = existing
    .filter((r) => !seen.has(r.code.trim().toLowerCase()))
    .map((r) => ({ code: r.code, name: r.name, ref_code: r.ref_code, qarica_only: isQaricaOnly(r, ctx.lastImportAt), edited_on_qarica: isEditedOnQarica(r, ctx.lastImportAt, ctx.keptCodes) }))
    .sort((a, b) => Number(b.qarica_only) - Number(a.qarica_only) || Number(b.edited_on_qarica) - Number(a.edited_on_qarica) || a.code.localeCompare(b.code));
  return {
    changed: changed.slice(0, limit),
    changedCount: changed.length,
    editedChangedCount: changed.filter((c) => c.edited_on_qarica).length,
    editedCodes: changed.filter((c) => c.edited_on_qarica).map((c) => c.code.trim().toLowerCase()),
    unchangedCount: unchanged,
    added,
    addedOutOfScope: addedOut,
    missing: missingAll.slice(0, limit),
    missingCount: missingAll.length,
    editedMissingCodes: missingAll.filter((m) => m.edited_on_qarica).map((m) => m.code.trim().toLowerCase()),
  };
}
