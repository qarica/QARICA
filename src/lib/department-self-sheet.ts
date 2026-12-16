// Phiếu tự chấm theo khoa (file .xlsx): QLCL xuất cho mỗi khoa phụ trách một file chỉ gồm tiêu chí của khoa đó,
// khoa điền trên Excel quen thuộc, QLCL nhập lại một lần cho cả khoa. Khoa không cần tài khoản QARICA.
// File này thuần hàm (không import "@/..."), để vitest kiểm thử được và dùng chung cho route xuất/nhập.

export type SelfKind = "LEVELED" | "SCORE";

export type SelfSheetItem = {
  itemId: string;
  code: string;
  standard: string;
  level: number | null;
  title: string;
  evidenceHint: string;
  kind: SelfKind;
  maxScore: number | null;
  support: string;
  // giá trị đang có (để xuất lại phiếu đã điền một phần)
  current: string;
  sampleTotal: number | null;
  samplePass: number | null;
  note: string;
  evidenceUrl: string;
};

export type SelfSheetMeta = {
  recordCode: string;
  recordTitle: string;
  departmentCode: string;
  departmentName: string;
  setCode: string;
};

export const SELF_HEADERS = {
  stt: "STT",
  code: "Mã tiêu chí",
  standard: "Tiêu chuẩn",
  level: "Mức",
  title: "Nội dung tiêu chí",
  hint: "Gợi ý minh chứng",
  support: "Khoa/phòng phối hợp",
  value: "Kết quả tự chấm",
  sampleTotal: "Cỡ mẫu",
  samplePass: "Số mẫu đạt",
  note: "Ghi chú / giải trình",
  evidence: "Link minh chứng",
} as const;

export const META_LABELS = { record: "Mã đợt", department: "Mã khoa/phòng", set: "Bộ tiêu chí" } as const;
export const MAX_SELF_ROWS = 3000;

const fold = (s: unknown) => String(s ?? "").normalize("NFC").trim().toLocaleLowerCase("vi").replace(/\s+/g, " ");
const ascii = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");

/** Cách điền cột "Kết quả tự chấm" theo loại tiêu chí (hiển thị trong phiếu). */
export function valueGuide(kinds: SelfKind[]): string {
  const parts: string[] = [];
  if (kinds.includes("LEVELED")) parts.push("Tiêu chí Đạt/Không đạt: ghi Đạt, Không đạt hoặc Không áp dụng (có cỡ mẫu thì ghi thêm Cỡ mẫu và Số mẫu đạt; đạt từ 80% mẫu trở lên tự tính là Đạt)");
  if (kinds.includes("SCORE")) parts.push("Tiêu chí chấm điểm/mức: ghi số (mức 1 đến 5, hoặc điểm không vượt điểm tối đa ghi ở cột Mức)");
  return parts.join(". ") + ". Không sửa cột Mã tiêu chí và hai dòng mã ở đầu phiếu.";
}

export type ParsedValue =
  | { ok: true; empty: true }
  | { ok: true; empty: false; leveled: "PASS" | "FAIL" | "NA"; score: null; result: null; norm: string }
  | { ok: true; empty: false; leveled: null; score: number; result: string | null; norm: string }
  | { ok: false; error: string };

/** Chuẩn hóa ô "Kết quả tự chấm". norm là dạng so sánh lưu ở self_value (PASS/FAIL/NA hoặc số). */
export function parseSelfValue(raw: unknown, kind: SelfKind, maxScore: number | null): ParsedValue {
  const text = typeof raw === "number" ? String(raw) : String(raw ?? "").trim();
  if (!text) return { ok: true, empty: true };
  if (kind === "LEVELED") {
    const k = ascii(fold(text)).replace(/[.\s_-]+/g, "");
    if (["dat", "d", "pass"].includes(k)) return { ok: true, empty: false, leveled: "PASS", score: null, result: null, norm: "PASS" };
    if (["khongdat", "kdat", "kd", "fail"].includes(k)) return { ok: true, empty: false, leveled: "FAIL", score: null, result: null, norm: "FAIL" };
    if (["khongapdung", "kad", "na", "n/a"].includes(k)) return { ok: true, empty: false, leveled: "NA", score: null, result: null, norm: "NA" };
    return { ok: false, error: `"${text}" không hợp lệ: ghi Đạt, Không đạt hoặc Không áp dụng.` };
  }
  const m = ascii(fold(text)).match(/^(?:muc\s*)?(-?\d+(?:[.,]\d+)?)$/);
  if (!m) {
    if (/khong\s*ap\s*dung|^kad$|^na$/.test(ascii(fold(text)))) return { ok: false, error: "Tiêu chí chấm điểm không ghi Không áp dụng trong phiếu; QLCL đánh dấu Không áp dụng ở phần phân công của đợt." };
    return { ok: false, error: `"${text}" không phải số điểm/mức.` };
  }
  const n = Number(m[1].replace(",", "."));
  if (maxScore != null) {
    if (n < 0 || n > maxScore) return { ok: false, error: `Điểm ${n} nằm ngoài 0 đến ${maxScore}.` };
    return { ok: true, empty: false, leveled: null, score: n, result: null, norm: String(n) };
  }
  if (!Number.isInteger(n) || n < 1 || n > 5) return { ok: false, error: `Mức ${text} không hợp lệ: ghi số nguyên từ 1 đến 5.` };
  return { ok: true, empty: false, leveled: null, score: n, result: `Mức ${n}`, norm: String(n) };
}

const intCell = (v: unknown): { ok: boolean; value: number | null } => {
  const s = typeof v === "number" ? String(v) : String(v ?? "").trim();
  if (!s) return { ok: true, value: null };
  return /^\d+$/.test(s) ? { ok: true, value: Number(s) } : { ok: false, value: null };
};

const safeUrl = (v: unknown): { ok: boolean; value: string | null } => {
  const s = String(v ?? "").trim();
  if (!s) return { ok: true, value: null };
  if (s.length > 1000) return { ok: false, value: null };
  return /^https?:\/\/\S+$/i.test(s) ? { ok: true, value: s } : { ok: false, value: null };
};

export type SelfImportRow = {
  rowNumber: number;
  code: string;
  itemId: string | null;
  errors: string[];
  value: null | {
    itemId: string;
    leveled: "PASS" | "FAIL" | "NA" | null;
    score: number | null;
    result: string | null;
    norm: string;
    sampleTotal: number | null;
    samplePass: number | null;
    note: string | null;
    evidenceUrl: string | null;
  };
};

export type SelfParseResult = {
  missing: string[];
  metaError: string | null;
  meta: { recordCode: string; departmentCode: string };
  rows: SelfImportRow[];
  blank: number;
};

/** Đọc Mã đợt / Mã khoa/phòng ở đầu phiếu (để nhận khoa tự động khi nhập nhiều phiếu một lần). */
export function readSelfSheetMeta(sheet: unknown[][]): { recordCode: string; departmentCode: string } {
  const findMeta = (label: string) => {
    for (const row of sheet.slice(0, 6)) {
      const i = (row ?? []).findIndex((c) => fold(c).replace(/:$/, "") === fold(label));
      if (i >= 0) return String(row[i + 1] ?? "").trim();
    }
    return "";
  };
  return { recordCode: findMeta(META_LABELS.record), departmentCode: findMeta(META_LABELS.department) };
}

/** Khớp mã khoa/phòng ghi trong phiếu với danh sách khoa chủ trì của đợt (theo mã, hoặc theo id khi khoa chưa có mã). */
export function matchSheetDepartment<T extends { id: string; code?: string | null }>(code: string, departments: T[]): T | null {
  const k = fold(code);
  if (!k) return null;
  return departments.find((d) => fold(d.code || d.id) === k) ?? departments.find((d) => fold(d.id) === k) ?? null;
}

/** Tên file trong gói zip tải tất cả phiếu: thêm tên khoa (ASCII) để khoa nhận đúng phiếu. */
export function selfSheetZipName(recordCode: string): string {
  const safe = (s: string) => ascii(s).replace(/[^0-9A-Za-z_-]+/g, "-").replace(/^-+|-+$/g, "");
  return `phieu-tu-cham_${safe(recordCode) || "dot"}_tat-ca-khoa.zip`;
}

/** Đọc phiếu khoa gửi về. items: tiêu chí của khoa trong đợt (theo mã). Dòng để trống kết quả được bỏ qua (đếm vào blank). */
export function parseSelfSheet(sheet: unknown[][], expect: { recordCode: string; departmentCode: string }, items: Map<string, Pick<SelfSheetItem, "itemId" | "kind" | "maxScore">>): SelfParseResult {
  const meta = readSelfSheetMeta(sheet);
  let metaError: string | null = null;
  if (!meta.recordCode || !meta.departmentCode) metaError = "Phiếu thiếu dòng Mã đợt / Mã khoa/phòng ở đầu file. Hãy dùng phiếu xuất từ QARICA.";
  else if (fold(meta.recordCode) !== fold(expect.recordCode)) metaError = `Phiếu này của đợt ${meta.recordCode}, không phải đợt ${expect.recordCode}.`;
  else if (fold(meta.departmentCode) !== fold(expect.departmentCode)) metaError = `Phiếu này của khoa/phòng mã ${meta.departmentCode}, không phải khoa/phòng đang chọn (${expect.departmentCode}).`;

  const headerIdx = sheet.findIndex((r) => (r ?? []).some((c) => fold(c).replace(/\s*\*$/, "") === fold(SELF_HEADERS.code)));
  const header = headerIdx >= 0 ? sheet[headerIdx].map((c) => fold(c).replace(/\s*\*$/, "")) : [];
  const col = (h: string) => header.indexOf(fold(h));
  const need = [SELF_HEADERS.code, SELF_HEADERS.value];
  const missing = need.filter((h) => col(h) < 0);
  const rows: SelfImportRow[] = [];
  let blank = 0;
  if (missing.length) return { missing, metaError, meta, rows, blank };

  const c = { code: col(SELF_HEADERS.code), value: col(SELF_HEADERS.value), st: col(SELF_HEADERS.sampleTotal), sp: col(SELF_HEADERS.samplePass), note: col(SELF_HEADERS.note), ev: col(SELF_HEADERS.evidence) };
  const seen = new Set<string>();
  sheet.slice(headerIdx + 1).forEach((r, i) => {
    const rowNumber = headerIdx + 2 + i;
    const code = String(r?.[c.code] ?? "").trim();
    if (!code) return;
    const errors: string[] = [];
    const item = items.get(code);
    if (!item) {
      rows.push({ rowNumber, code, itemId: null, errors: ["Mã tiêu chí không thuộc phần việc của khoa/phòng này trong đợt."], value: null });
      return;
    }
    if (seen.has(code)) { rows.push({ rowNumber, code, itemId: item.itemId, errors: ["Mã tiêu chí bị lặp trong phiếu."], value: null }); return; }
    seen.add(code);
    const v = parseSelfValue(r?.[c.value], item.kind, item.maxScore);
    const note = c.note >= 0 ? String(r?.[c.note] ?? "").trim() : "";
    const ev = safeUrl(c.ev >= 0 ? r?.[c.ev] : "");
    const st = intCell(c.st >= 0 ? r?.[c.st] : ""), sp = intCell(c.sp >= 0 ? r?.[c.sp] : "");
    if (!v.ok) errors.push(v.error);
    else if (v.empty) {
      if (note || ev.value) errors.push("Có ghi chú/minh chứng nhưng chưa ghi kết quả tự chấm.");
      else { blank++; return; }
    }
    if (!ev.ok) errors.push("Link minh chứng phải bắt đầu bằng http:// hoặc https://.");
    if (item.kind === "LEVELED") {
      if (!st.ok || !sp.ok) errors.push("Cỡ mẫu và số mẫu đạt phải là số nguyên.");
      else if (sp.value != null && (st.value == null || st.value <= 0 || sp.value > st.value)) errors.push("Số mẫu đạt không được lớn hơn cỡ mẫu.");
    }
    if (note.length > 4000) errors.push("Ghi chú quá dài (tối đa 4.000 ký tự).");
    if (errors.length || !v.ok || v.empty) { rows.push({ rowNumber, code, itemId: item.itemId, errors, value: null }); return; }
    const isLv = item.kind === "LEVELED";
    const total = isLv ? st.value : null, pass = isLv ? sp.value : null;
    // Cùng quy tắc với CSDL: có cỡ mẫu và số đạt thì kết quả theo ngưỡng 80% (không áp dụng cho Không áp dụng).
    let leveled = v.leveled, norm = v.norm;
    if (isLv && leveled && leveled !== "NA" && total && pass != null) { leveled = pass / total >= 0.8 ? "PASS" : "FAIL"; norm = leveled; }
    rows.push({ rowNumber, code, itemId: item.itemId, errors: [], value: { itemId: item.itemId, leveled, score: v.score, result: v.result, norm, sampleTotal: total, samplePass: pass, note: note || null, evidenceUrl: ev.value } });
  });
  return { missing, metaError, meta, rows, blank };
}

const LV_TEXT: Record<string, string> = { PASS: "Đạt", FAIL: "Không đạt", NA: "Không áp dụng" };
/** Hiển thị giá trị khoa tự chấm (self_value) cho người đọc. */
export function selfValueLabel(norm: string | null | undefined): string {
  if (!norm) return "";
  return LV_TEXT[norm] ?? (/^\d+(\.\d+)?$/.test(norm) ? norm : norm);
}

/** Một trang tính phiếu tự chấm (định dạng write-excel-file). */
export function buildSelfSheet(meta: SelfSheetMeta, items: SelfSheetItem[]) {
  const kinds = Array.from(new Set(items.map((i) => i.kind)));
  const leveled = kinds.includes("LEVELED");
  const heads = [SELF_HEADERS.stt, SELF_HEADERS.code, SELF_HEADERS.standard, SELF_HEADERS.level, SELF_HEADERS.title, SELF_HEADERS.hint, SELF_HEADERS.support, SELF_HEADERS.value, ...(leveled ? [SELF_HEADERS.sampleTotal, SELF_HEADERS.samplePass] : []), SELF_HEADERS.note, SELF_HEADERS.evidence];
  const widths = [6, 14, 30, 8, 60, 40, 24, 16, ...(leveled ? [10, 10] : []), 40, 36];
  const n = heads.length;
  const bold = { fontWeight: "bold" as const };
  const input = { backgroundColor: "#FEF9C3" };
  const body = items.map((it, i) => [
    { value: i + 1, type: Number },
    { value: it.code },
    { value: it.standard, wrap: true },
    { value: it.kind === "SCORE" ? (it.maxScore != null ? `Tối đa ${it.maxScore}` : "1 đến 5") : it.level != null ? `Mức ${it.level}` : "" },
    { value: it.title, wrap: true },
    { value: it.evidenceHint, wrap: true },
    { value: it.support, wrap: true },
    { value: it.current, ...input },
    ...(leveled ? [{ value: it.kind === "LEVELED" && it.sampleTotal != null ? String(it.sampleTotal) : "", ...input }, { value: it.kind === "LEVELED" && it.samplePass != null ? String(it.samplePass) : "", ...input }] : []),
    { value: it.note, wrap: true, ...input },
    { value: it.evidenceUrl, ...input },
  ]);
  return {
    sheet: "Phiếu tự chấm",
    data: [
      [{ value: `PHIẾU TỰ CHẤM TIÊU CHÍ - ${meta.departmentName} - ${meta.recordCode} ${meta.recordTitle}`.trim(), ...bold, columnSpan: n }],
      [{ value: META_LABELS.record, ...bold }, { value: meta.recordCode }, { value: META_LABELS.department, ...bold }, { value: meta.departmentCode }, { value: META_LABELS.set, ...bold }, { value: meta.setCode, columnSpan: n - 5 }],
      [{ value: valueGuide(kinds), wrap: true, columnSpan: n }],
      heads.map((h) => ({ value: h, ...bold, backgroundColor: "#E5E7EB", wrap: true })),
      ...(body.length ? body : [[{ value: "Khoa/phòng chưa được phân công tiêu chí nào trong đợt này.", columnSpan: n }]]),
    ],
    columns: widths.map((width) => ({ width })),
    stickyRowsCount: 4,
  };
}

/** Tên file an toàn (ASCII), vd "phieu-tu-cham_ASSESSMENT-2026-0009_KHOA_DUOC.xlsx". */
export function selfSheetFileName(recordCode: string, departmentCode: string): string {
  const safe = (s: string) => ascii(s).replace(/[^0-9A-Za-z_-]+/g, "-").replace(/^-+|-+$/g, "");
  return `phieu-tu-cham_${safe(recordCode) || "dot"}_${safe(departmentCode) || "khoa"}.xlsx`;
}
