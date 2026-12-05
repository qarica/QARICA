// Phạm vi hành nghề theo Thông tư 32/2023/TT-BYT (Phụ lục V–XVIII): danh mục kỹ thuật chuyên môn của từng chức danh/chuyên khoa.
// Đây là dữ liệu tham chiếu dùng chung (không theo tổ chức); khoa/phòng và bác sĩ của từng bệnh viện được cấu hình riêng.
import { normHeader } from "./technique-sources";

export type ScopeItem = { profession: string; specialty: string; appendix: string; tt43_code: string | null; name: string; name_norm: string; level: string | null; flags: string | null };

export const PROFESSIONS: Record<string, { label: string; appendix: string }> = {
  BS_DA_KHOA: { label: "Bác sĩ y khoa (đa khoa)", appendix: "V" },
  BS_YHCT: { label: "Bác sĩ y học cổ truyền", appendix: "VI" },
  BS_YHDP: { label: "Bác sĩ y học dự phòng", appendix: "VII" },
  BS_RHM: { label: "Bác sĩ răng hàm mặt", appendix: "VIII" },
  BS_CHUYEN_KHOA: { label: "Bác sĩ theo chuyên khoa", appendix: "IX" },
  YS_DA_KHOA: { label: "Y sĩ đa khoa", appendix: "X" },
  YS_YHCT: { label: "Y sĩ y học cổ truyền", appendix: "XI" },
  DIEU_DUONG: { label: "Điều dưỡng", appendix: "XII" },
  HO_SINH: { label: "Hộ sinh", appendix: "XIII" },
  KY_THUAT_Y: { label: "Kỹ thuật y", appendix: "XIV" },
  DINH_DUONG: { label: "Dinh dưỡng lâm sàng", appendix: "XV" },
  TAM_LY: { label: "Tâm lý lâm sàng", appendix: "XVI" },
  LUONG_Y: { label: "Lương y", appendix: "XVII" },
  CAP_CUU_NGOAI_VIEN: { label: "Cấp cứu ngoại viện", appendix: "XVIII" },
};

// Tên sheet -> chức danh. Thứ tự quan trọng: sheet có tên chức danh được xét trước, sheet "I. NỘI KHOA"... (Phụ lục IX) xét sau cùng.
const SHEET_RULES: [RegExp, string][] = [
  [/y sy da khoa/, "YS_DA_KHOA"], [/y sy yhct|y sy y hoc co truyen/, "YS_YHCT"],
  [/^bs y khoa|bac si y khoa/, "BS_DA_KHOA"], [/^bs yhct/, "BS_YHCT"], [/^bs yhdp/, "BS_YHDP"], [/^bs rhm/, "BS_RHM"],
  [/^xii dieu duong|^danh muc dd$/, "DIEU_DUONG"], [/ho sinh/, "HO_SINH"], [/ky thuat y/, "KY_THUAT_Y"], [/dinh duong lam sang/, "DINH_DUONG"],
  [/tam ly lam sang/, "TAM_LY"], [/luong y/, "LUONG_Y"], [/cap cuu ngoai vien/, "CAP_CUU_NGOAI_VIEN"],
];
const SKIP_SHEET = /^dm dd |dm dd/;

export function classifySheet(sheet: string): { profession: string; specialty: string } | null {
  const n = normHeader(sheet);
  if (SKIP_SHEET.test(n)) return null;
  for (const [re, p] of SHEET_RULES) if (re.test(n)) return { profession: p, specialty: "" };
  const m = sheet.trim().match(/^[IVX]+\s*\.?\s*[-–]?\s*(.+)$/);
  return m ? { profession: "BS_CHUYEN_KHOA", specialty: m[1].replace(/\s+/g, " ").trim().replace(/\.$/, "") } : null;
}

const cell = (v: unknown) => String(v ?? "").trim();
const isOrdinal = (v: unknown) => /^\d+\.?$/.test(cell(v));

export function parseScopeSheet(sheet: string, rows: unknown[][]): { items: ScopeItem[]; skipped: number } {
  const cls = classifySheet(sheet);
  if (!cls) return { items: [], skipped: 0 };
  if (cls.profession === "BS_CHUYEN_KHOA") {
    // Tên sheet có thể mất dấu ("X.BONG"): ưu tiên dòng tiêu đề trong sheet bắt đầu bằng cùng số La Mã.
    const numeral = sheet.trim().match(/^[IVX]+/)?.[0];
    for (const r of rows.slice(0, 8)) {
      const t = r.map(cell).filter(Boolean).join(" ");
      const m = numeral && t.match(new RegExp(`^${numeral}\\s*\\.?\\s*(.+)$`));
      if (m && !/^phu luc/.test(normHeader(t))) { cls.specialty = m[1].replace(/\s+/g, " ").trim().replace(/\.$/, ""); break; }
    }
  }
  const header = rows.slice(0, 20).findIndex((r) => r.some((c) => /^danh muc ky thuat$/.test(normHeader(cell(c)))));
  if (header < 0) return { items: [], skipped: rows.length };
  const h = rows[header].map((c) => normHeader(cell(c)));
  const nameCol = h.findIndex((c) => c === "danh muc ky thuat");
  const codeCol = h.findIndex((c) => /tt 43|thong tu 43|ma tt/.test(c));
  const decideCols = h.map((c, i) => (i > nameCol && /chi dinh/.test(c) ? i : -1)).filter((i) => i >= 0);
  const items: ScopeItem[] = [];
  let skipped = 0;
  for (const row of rows.slice(header + 1)) {
    const name = cell(row[nameCol]);
    // Dòng kỹ thuật = có số thứ tự ở cột trước tên; dòng tiêu đề nhóm (A. HÔ HẤP, I. Chương chung) không có.
    const ordinal = row.slice(0, nameCol).some(isOrdinal);
    if (!name || !ordinal || !/[a-zA-ZÀ-ỹ]{3}/.test(name)) { if (name) skipped++; continue; }
    const flags = (name.match(/[+*]+$/)?.[0] ?? "") || null;
    const clean = name.replace(/[+*\s]+$/, "").replace(/\s+/g, " ");
    const code = codeCol >= 0 ? cell(row[codeCol]) : "";
    const marks = decideCols.map((i) => /^x$/i.test(cell(row[i])));
    const level = decideCols.length ? (marks[1] ? "ra_chi_dinh_doc_lap" : marks[0] ? "thuc_hien_doc_lap" : null) : null;
    items.push({ profession: cls.profession, specialty: cls.specialty, appendix: PROFESSIONS[cls.profession].appendix, tt43_code: /^\d+\.\d+$/.test(code) ? code : null, name: clean, name_norm: normHeader(clean), level, flags });
  }
  return { items, skipped };
}

export function parsePracticeScopeWorkbook(sheets: { sheet: string; data: unknown[][] }[]) {
  const seen = new Set<string>();
  const items: ScopeItem[] = [];
  let skipped = 0;
  for (const s of sheets) {
    const r = parseScopeSheet(s.sheet, s.data);
    skipped += r.skipped;
    for (const it of r.items) {
      const k = `${it.profession}|${it.specialty}|${it.tt43_code ?? ""}|${it.name_norm}`;
      if (!seen.has(k)) { seen.add(k); items.push(it); }
    }
  }
  return { items, skipped };
}
