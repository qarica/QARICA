import { isLinesSheet } from "./bhyt-file-detect";
import { aliasColumns, departmentColumns, findLinesHeader, itemCodeColumns, itemNameColumns, LINE_ALIASES, locateColumns, SRC_ROW_HEADER } from "./bhyt-review-engine";
import { normHeader } from "./technique-sources";

// File nhiều sheet (vd XML1 thông tin ca, XML2 thuốc, XML3 DVKT/VTYT): trước đây mỗi sheet dòng dịch vụ được rà RIÊNG, nên quy tắc theo ca
// không thấy thuốc và DVKT của cùng một MA_LK, còn ICD/ngày vào/ngày ra nằm ở sheet XML1 thì không tới được dòng chi phí.
// Ở đây (thuần, chạy trên trình duyệt trước khi xoá định danh/chia lô):
//  1. Ghép thông tin ca từ sheet "thông tin ca" (có MA_LK nhưng không có mã dịch vụ) vào từng dòng theo MA_LK — chỉ điền ô trống, không ghi đè.
//  2. Gộp các sheet dòng chi phí thành MỘT bảng để rà chung theo ca. Mỗi dòng giữ cột __SRC_ROW = "<thứ tự sheet>.<dòng Excel>" đã gắn từ trước,
//     nên sổ rà soát và file giải trình vẫn trỏ đúng sheet/dòng gốc.
// Không gộp (rà riêng từng sheet như cũ) khi các sheet lặp lại cùng dòng chi phí (file BHXH chia chuyên đề) hoặc tên cột không khớp an toàn.

export type TaggedSheet = { sheet: string; rows: unknown[][] };
export type SheetPlan = {
  /** Các bảng sẽ chia lô và gửi rà soát (đã ghép thông tin ca; bảng gộp nếu gộp được). */
  tables: unknown[][][];
  /** Tên các sheet chi phí đã gộp thành một bảng (rỗng = không gộp). */
  merged: string[];
  /** Chỉ tiêu đã ghép từ sheet thông tin ca (tên cột gốc). */
  joined: string[];
  /** Ghi chú độ phủ khi có nhiều sheet chi phí nhưng không gộp được. */
  note?: { key: string; count: number; reason: string };
};

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());
type Field = keyof typeof LINE_ALIASES;

/** Chỉ tiêu cấp ca được ghép từ sheet thông tin ca. Không ghép khoa (khoa của dòng có thể khác khoa ra viện) và số thẻ/hạn thẻ (bị xoá định danh trên trình duyệt). */
const CASE_FIELDS: Field[] = ["patient_code", "icd", "gender", "birth_date", "age_years", "admit_date", "discharge_date", "visit_type", "treat_days", "treat_result", "discharge_type", "benefit_rate"];
const OTHER_ICD = ["ma benhkhac", "ma benh khac", "ma benh kem theo", "ma benh kt"];
/** Chỉ tiêu có nhiều cột hợp lệ, chọn theo từng dòng (mã thuốc/mã DVKT/mã VTYT…): giữ nguyên tên cột, không đổi tên. */
const MULTI: Field[] = ["item_code", "item_name", "department", "ordering_staff", "performing_staff"];

type Sheet = { idx: number; name: string; rows: unknown[][]; h: number };

const isCaseSheet = (rows: unknown[][]): boolean => {
  if (isLinesSheet(rows)) return false;
  const h = findLinesHeader(rows);
  const cols = locateColumns(rows[h] ?? []);
  return cols.case_ref !== undefined && (CASE_FIELDS.some((f) => cols[f] !== undefined) || (rows[h] ?? []).some((c) => OTHER_ICD.includes(normHeader(text(c)))));
};

/** Sheet dòng CHI PHÍ (có số lượng hoặc thành tiền) — sheet dòng khác (vd XML4 kết quả cận lâm sàng có MA_DICH_VU nhưng không có tiền) vẫn rà riêng như cũ. */
const isCostSheet = (rows: unknown[][]): boolean => {
  const cols = locateColumns(rows[findLinesHeader(rows)] ?? []);
  return cols.quantity !== undefined || cols.amount !== undefined;
};

type CaseInfo = { label: string; byRef: Map<string, string | null> };

/** Thông tin ca theo MA_LK từ các sheet thông tin ca. Cùng một ca mà các dòng ghi khác nhau → bỏ chỉ tiêu đó của ca (không đoán). */
export function collectCaseInfo(sheets: { rows: unknown[][] }[]): Map<string, CaseInfo> {
  const info = new Map<string, CaseInfo>();
  for (const s of sheets) {
    const h = findLinesHeader(s.rows);
    const header = s.rows[h] ?? [];
    const cols = locateColumns(header);
    const sources: { key: string; col: number }[] = CASE_FIELDS.flatMap((f) => (cols[f] === undefined ? [] : [{ key: f as string, col: cols[f]! }]));
    header.forEach((c, i) => { const n = normHeader(text(c)); if (OTHER_ICD.includes(n) && i !== cols.icd) sources.push({ key: `other:${n}`, col: i }); });
    for (const { key, col } of sources) {
      const e = info.get(key) ?? { label: text(header[col]), byRef: new Map<string, string | null>() };
      for (const r of s.rows.slice(h + 1)) {
        const ref = text(r?.[cols.case_ref!]);
        const v = text(r?.[col]);
        if (!ref || !v) continue;
        const k = ref.toLowerCase();
        if (!e.byRef.has(k)) e.byRef.set(k, v); else if (e.byRef.get(k) !== v) e.byRef.set(k, null);
      }
      info.set(key, e);
    }
  }
  return info;
}

/** Sheet XML5 (diễn biến lâm sàng): có MA_LK, PHAU_THUAT và DIEN_BIEN_LS/THOI_DIEM_DBLS. */
const isSurgerySheet = (rows: unknown[][]): boolean => {
  if (isLinesSheet(rows)) return false;
  const h = findLinesHeader(rows);
  const names = (rows[h] ?? []).map((c) => normHeader(text(c)));
  return locateColumns(rows[h] ?? []).case_ref !== undefined && names.includes("phau thuat") && (names.includes("dien bien ls") || names.includes("thoi diem dbls"));
};
/** Mô tả phẫu thuật theo MA_LK từ XML5: một ca có thể nhiều dòng diễn biến, gộp các mô tả khác nhau (không bỏ khi khác nhau như chỉ tiêu cấp ca). */
export function collectSurgeryInfo(sheets: { rows: unknown[][] }[]): CaseInfo | null {
  const byRef = new Map<string, string | null>();
  for (const s of sheets) {
    const h = findLinesHeader(s.rows);
    const header = s.rows[h] ?? [];
    const ref = locateColumns(header).case_ref;
    const col = header.findIndex((c) => normHeader(text(c)) === "phau thuat");
    if (ref === undefined || col < 0) continue;
    for (const r of s.rows.slice(h + 1)) {
      const k = text(r?.[ref]).toLowerCase(), v = text(r?.[col]).replace(/\s+/g, " ");
      if (!k || !v) continue;
      const prev = byRef.get(k);
      if (!prev) byRef.set(k, v); else if (!prev.split(" | ").includes(v)) byRef.set(k, `${prev} | ${v}`.slice(0, 4000));
    }
  }
  return byRef.size ? { label: "PHAU_THUAT_XML5", byRef } : null;
}

const sameCols = (a: Partial<Record<string, number>>, b: Partial<Record<string, number>>, keys: string[]) => keys.every((k) => a[k] === b[k]);

/** Ghép thông tin ca vào một sheet dòng: điền ô trống của cột có sẵn, thêm cột ở cuối khi sheet chưa có — chỉ khi cột thêm vào được nhận đúng chỉ tiêu và không làm lệch cột khác. */
export function joinCaseInfo(rows: unknown[][], info: Map<string, CaseInfo>): { rows: unknown[][]; joined: string[] } {
  if (!info.size) return { rows, joined: [] };
  const h = findLinesHeader(rows);
  let header = [...(rows[h] ?? [])];
  const cols0 = locateColumns(header);
  if (cols0.case_ref === undefined) return { rows, joined: [] };
  const plan: { col: number; e: CaseInfo }[] = [];
  const joined: string[] = [];
  for (const [key, e] of info) {
    if (key.startsWith("other:")) {
      const n = key.slice(6);
      const icdNow = locateColumns(header).icd;
      const existing = header.findIndex((c, i) => i !== icdNow && normHeader(text(c)) === n);
      if (existing >= 0) { plan.push({ col: existing, e }); joined.push(e.label); continue; }
      const next = [...header, e.label];
      if (!sameCols(locateColumns(next), locateColumns(header), Object.keys(LINE_ALIASES))) continue;
      header = next; plan.push({ col: header.length - 1, e }); joined.push(e.label);
      continue;
    }
    const f = key as Field;
    if (cols0[f] !== undefined) { plan.push({ col: cols0[f]!, e }); joined.push(e.label); continue; }
    const next = [...header, e.label];
    const after = locateColumns(next);
    const before = locateColumns(header);
    if (after[f] !== next.length - 1 || !sameCols(after, before, Object.keys(before))) continue;
    header = next; plan.push({ col: header.length - 1, e }); joined.push(e.label);
  }
  if (!plan.length) return { rows, joined: [] };
  const width = header.length;
  const out = rows.map((r, i) => {
    if (i < h) return r;
    if (i === h) return header;
    if (!r || !r.some((c) => text(c))) return r;
    const row = [...r];
    while (row.length < width) row.push(null);
    const ref = text(row[cols0.case_ref!]).toLowerCase();
    if (!ref) return row;
    for (const { col, e } of plan) { if (!text(row[col])) { const v = e.byRef.get(ref); if (v) row[col] = v; } }
    return row;
  });
  return { rows: out, joined };
}

/** Vân tay một dòng chi phí: trùng giữa hai sheet nghĩa là file chia chuyên đề (một dòng nằm ở nhiều sheet) → không gộp. */
const lineFingerprints = (s: Sheet): Set<string> => {
  const header = s.rows[s.h] ?? [];
  const cols = locateColumns(header);
  const codeCols = itemCodeColumns(header);
  const out = new Set<string>();
  for (const r of s.rows.slice(s.h + 1)) {
    const ref = text(r?.[cols.case_ref!]);
    const code = codeCols.map((i) => text(r?.[i])).find(Boolean) || text(cols.item_code === undefined ? "" : r?.[cols.item_code]);
    if (!ref || !code) continue;
    const g = (f: Field) => (cols[f] === undefined ? "" : text(r?.[cols[f]!]));
    out.add([ref.toLowerCase(), code.toLowerCase(), g("order_date"), g("exec_date"), g("quantity"), g("amount")].join("|"));
  }
  return out;
};

const basisOf = (label: string): "BH" | "BV" | "UNKNOWN" => { const n = normHeader(label); return /\bbv\b/.test(n) ? "BV" : /\bbh(yt)?\b/.test(n) ? "BH" : "UNKNOWN"; };

/** Gộp các sheet chi phí thành một bảng (dòng tiêu đề + dòng dữ liệu). Trả về lý do khi không gộp an toàn được. */
export function mergeCostSheets(sheets: Sheet[]): { rows: unknown[][] } | { reason: string } {
  // Cùng một dòng chi phí xuất hiện ở hai sheet → các sheet là chuyên đề chồng nhau, gộp sẽ đếm trùng.
  const seen = new Map<string, number>();
  let dup = 0;
  for (const s of sheets) for (const fp of lineFingerprints(s)) { const o = seen.get(fp); if (o !== undefined && o !== s.idx) dup++; else seen.set(fp, s.idx); }
  if (dup) return { reason: `${dup} dòng chi phí lặp lại ở nhiều sheet (file chia theo chuyên đề)` };

  // Khóa cột = tên cột chuẩn hóa (trùng tên trong cùng sheet đánh số #2, #3…).
  const keysOf = (header: unknown[]) => { const n = new Map<string, number>(); return header.map((c) => { const lab = text(c); if (!lab) return ""; let k = lab === SRC_ROW_HEADER ? SRC_ROW_HEADER : normHeader(lab); if (!k) return ""; const c2 = (n.get(k) ?? 0) + 1; n.set(k, c2); if (c2 > 1) k = `${k}#${c2}`; return k; }); };
  const labels: string[] = []; const keyIdx = new Map<string, number>();
  const sheetKeys = sheets.map((s) => keysOf(s.rows[s.h] ?? []));
  sheets.forEach((s, si) => sheetKeys[si].forEach((k, i) => { if (k && !keyIdx.has(k)) { keyIdx.set(k, labels.length); labels.push(text((s.rows[s.h] ?? [])[i])); } }));
  const canon = locateColumns(labels);
  const singles = (Object.keys(LINE_ALIASES) as Field[]).filter((f) => !MULTI.includes(f));
  // Cột của từng sheet → cột trong bảng gộp. Chỉ tiêu đơn mà tên cột khác giữa các sheet (vd "Mã HSBA" và "MA_LK") dồn về cùng một cột.
  const maps = sheets.map((s, si) => {
    const header = s.rows[s.h] ?? [];
    const own = locateColumns(header);
    const map = sheetKeys[si].map((k) => (k ? keyIdx.get(k)! : -1));
    for (const f of singles) {
      const i = own[f], c = canon[f];
      if (i === undefined || c === undefined || map[i] === c || map.includes(c)) continue;
      if ((f === "unit_price" || f === "amount") && basisOf(text(header[i])) !== basisOf(labels[c])) {
        // Khác loại giá (giá BHYT/giá bệnh viện/chưa rõ): để ở cột dự phòng kèm loại giá, bộ đọc lấy theo từng dòng.
        const alt = `__ALT:${f}:${basisOf(text(header[i]))}`;
        if (!keyIdx.has(alt)) { keyIdx.set(alt, labels.length); labels.push(alt); }
        map[i] = keyIdx.get(alt)!;
      } else map[i] = c;
    }
    return { own, map };
  });
  // Bỏ cột không sheet nào dùng tới, đánh lại chỉ số.
  const used = [...new Set(maps.flatMap((m) => m.map.filter((x) => x >= 0)))].sort((a, b) => a - b);
  const reidx = new Map(used.map((u, i) => [u, i]));
  const header = used.map((u) => labels[u]);
  // Kiểm tra lại: mọi chỉ tiêu mà từng sheet tự nhận được vẫn đọc đúng cột của sheet đó trong bảng gộp; không thì không gộp.
  const fin = locateColumns(header);
  const altIdx = new Set(header.flatMap((l, i) => (l.startsWith("__ALT:") ? [i] : [])));
  if (Object.values(fin).some((i) => altIdx.has(i!))) return { reason: "tên cột giữa các sheet không khớp" };
  const multiCols: Record<string, number[]> = { item_code: itemCodeColumns(header), item_name: itemNameColumns(header), department: departmentColumns(header), ordering_staff: aliasColumns(header, LINE_ALIASES.ordering_staff), performing_staff: aliasColumns(header, LINE_ALIASES.performing_staff) };
  for (const { own, map } of maps) {
    for (const f of Object.keys(own) as Field[]) {
      const t = reidx.get(map[own[f]!]);
      if (t === undefined) return { reason: "tên cột giữa các sheet không khớp" };
      if (altIdx.has(t)) { if (fin[f] === undefined) return { reason: "tên cột giữa các sheet không khớp" }; continue; }
      if (fin[f] === t) continue;
      if (MULTI.includes(f) && multiCols[f].includes(t)) continue;
      return { reason: "tên cột giữa các sheet không khớp" };
    }
  }
  const out: unknown[][] = [header];
  sheets.forEach((s, si) => {
    const { map } = maps[si];
    for (const r of s.rows.slice(s.h + 1)) {
      if (!r || !r.some((c) => text(c))) continue;
      const row: unknown[] = new Array(header.length).fill(null);
      map.forEach((u, i) => { if (u >= 0) { const t = reidx.get(u)!; const v = r[i]; if (text(v) || row[t] === null) row[t] = v ?? null; } });
      out.push(row);
    }
  });
  return { rows: out };
}

/**
 * Chuẩn bị các bảng để rà soát từ mọi sheet ĐÃ GẮN __SRC_ROW (tagSourceRows với khóa = thứ tự sheet).
 * File một sheet: trả nguyên sheet đó (không đổi gì).
 */
export function planLineSheets(tagged: TaggedSheet[]): SheetPlan {
  const all: Sheet[] = tagged.map((s, idx) => ({ idx, name: s.sheet, rows: s.rows, h: findLinesHeader(s.rows) }));
  const lines = all.filter((s) => isLinesSheet(s.rows));
  if (tagged.length <= 1) return { tables: lines.map((s) => s.rows), merged: [], joined: [] };
  const info = collectCaseInfo(all.filter((s) => isCaseSheet(s.rows)));
  // Tường trình (XML5.PHAU_THUAT) ghép vào dòng chi phí để so với DVKT đã tính tiền.
  const surgery = collectSurgeryInfo(all.filter((s) => isSurgerySheet(s.rows)));
  if (surgery) info.set("surgery_text", surgery);
  const joinedLabels = new Set<string>();
  const joined: Sheet[] = lines.map((s) => { const j = joinCaseInfo(s.rows, info); j.joined.forEach((l) => joinedLabels.add(l)); return { ...s, rows: j.rows, h: findLinesHeader(j.rows) }; });
  const cost = joined.filter((s) => isCostSheet(s.rows));
  const other = joined.filter((s) => !isCostSheet(s.rows));
  const base = { joined: [...joinedLabels] };
  if (cost.length <= 1) return { tables: joined.map((s) => s.rows), merged: [], ...base };
  const m = mergeCostSheets(cost);
  if ("reason" in m) {
    return { tables: joined.map((s) => s.rows), merged: [], ...base, note: { key: "sheets_not_merged", count: cost.length, reason: `File có ${cost.length} sheet chi phí (${cost.map((s) => s.name).join(", ")}) nhưng không gộp để rà chung theo ca vì ${m.reason}; mỗi sheet được rà riêng, quy tắc theo ca chỉ thấy dòng trong cùng sheet.` } };
  }
  return { tables: [m.rows, ...other.map((s) => s.rows)], merged: cost.map((s) => s.name), ...base };
}
