// So mô tả phẫu thuật trong tường trình (XML5.PHAU_THUAT) với DVKT phẫu thuật, thủ thuật đã tính tiền (XML3) và phương pháp vô cảm (XML3.PP_VO_CAM).
// Căn cứ: chuẩn dữ liệu đầu ra QĐ 130/QĐ-BYT (sửa bởi QĐ 4750, 3176, 3556): XML5.PHAU_THUAT "Ghi mô tả cách thức phẫu thuật, thủ thuật",
// XML3.PP_VO_CAM "Ghi mã phương pháp vô cảm được sử dụng trong phẫu thuật, thủ thuật" (1 gây mê, 2 gây tê, 3 châm tê, 4 khác).
// Chỉ cảnh báo để đối chiếu hồ sơ, không tính tiền: mô tả là chữ tự do nên phần mềm không tự kết luận sai mã.
import { maNhomKind } from "./bhyt-ma-nhom";
import type { EvidenceRecorder } from "./bhyt-rule-evidence";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import { expandName, lowerVi, normVi, parseShortName, SHORT_FORMS } from "./technique-shortname";

export const PTTT_REPORT_CODE = "PTTT_REPORT_MISMATCH";

/** Mở rộng chữ viết tắt trong mô tả tự do (PTNS, KHX, RT…; viết thường hay hoa đều nhận) rồi trả về dạng có dấu và không dấu. */
export function expandFreeText(text: string): { lower: string[]; plain: string[] } {
  const words = lowerVi(text).split(" ").filter(Boolean).flatMap((w) => { const k = normVi(w); return k === w && Object.hasOwn(SHORT_FORMS, k) ? SHORT_FORMS[k].split(" ") : [w]; });
  return { lower: words, plain: words.map(normVi) };
}
const has = (plain: string[], re: RegExp) => re.test(` ${plain.join(" ")} `);
const SUPPORT = /^(gay me|gay te|hoi suc|gmhs|cham te)\b/;

/** Từ chính của tên DVKT có trong mô tả: tỉ lệ 0..1 (từ có dấu so có dấu). */
export function nameCoverage(name: string, text: { lower: string[]; plain: string[] }): { ratio: number; total: number } {
  const core = parseShortName(expandName(name)).core;
  if (!core.length) return { ratio: 1, total: 0 };
  const hit = core.filter((t) => { const accent = normVi(t) !== t; const words = accent ? text.lower : text.plain; const key = accent ? t : normVi(t); return words.some((w) => w === key || (key.length >= 4 && w.startsWith(key))); }).length;
  return { ratio: hit / core.length, total: core.length };
}

export function runPtttReportChecks(lines: ReviewLine[], R: EvidenceRecorder, mk: (l: ReviewLine, code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null) => FindingDraft): FindingDraft[] {
  const out: FindingDraft[] = [];
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = l.case_ref.toLowerCase(); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
  for (const g of byCase.values()) {
    const procs = g.filter((l) => maNhomKind(l.group_code) === "PROCEDURE" && !SUPPORT.test(normVi(l.item_name ?? "")));
    if (!procs.length) continue;
    const raw = g.find((l) => l.surgery_text)?.surgery_text ?? "";
    if (!raw.trim()) { R.noData(PTTT_REPORT_CODE, "File không có Bảng 5 (PHAU_THUAT) của ca có phẫu thuật, thủ thuật", procs.length); continue; }
    const text = expandFreeText(raw);
    const tEndo = has(text.plain, / noi soi /);
    const tOpen = has(text.plain, / (mo mo|mo ho|mo bung|duong giua|duong trang giua|duong mo) /);
    const tGM = has(text.plain, / (gay me|me noi khi quan|noi khi quan|mask thanh quan|me tinh mach) /);
    const tGT = has(text.plain, / (gay te|te tuy song|te ngoai mang cung|te tai cho|te dam roi|te vung) /);
    const anyEndoBilled = procs.some((l) => / noi soi /.test(` ${normVi(expandName(l.item_name ?? ""))} `));
    const excerpt = raw.replace(/\s+/g, " ").slice(0, 140) + (raw.length > 140 ? "…" : "");
    for (const l of procs) {
      R.ok(PTTT_REPORT_CODE);
      const name = l.item_name ?? "";
      const nEndo = / noi soi /.test(` ${normVi(expandName(name))} `);
      const why: string[] = [];
      if (nEndo && !tEndo && tOpen) why.push("DVKT tính tiền là nội soi nhưng tường trình ghi mổ mở");
      else if (nEndo && !tEndo && raw.trim().length >= 10) why.push("DVKT tính tiền là nội soi nhưng tường trình không ghi nội soi");
      if (!nEndo && !anyEndoBilled && tEndo && maNhomKind(l.group_code) === "PROCEDURE" && /\bphau thuat\b/.test(normVi(name))) why.push("tường trình ghi nội soi nhưng DVKT tính tiền không phải bản nội soi");
      if (l.anesthesia_code === 1 && tGT && !tGM) why.push("PP_VO_CAM ghi gây mê nhưng tường trình ghi gây tê");
      if (l.anesthesia_code === 2 && tGM && !tGT) why.push("PP_VO_CAM ghi gây tê nhưng tường trình ghi gây mê");
      if (/_GT$/i.test(l.item_code ?? "") && tGM && !tGT) why.push("mã giá gây tê (_GT) nhưng tường trình ghi gây mê");
      const cov = nameCoverage(name, text);
      if (cov.total >= 2 && cov.ratio < 0.5) why.push(`tên DVKT chỉ khớp ${Math.round(cov.ratio * 100)}% từ chính với mô tả phẫu thuật`);
      if (!why.length) continue;
      out.push({ ...mk(l, PTTT_REPORT_CODE, "LOW", `Tường trình và DVKT tính tiền chưa khớp: ${why.join("; ")}. Mô tả phẫu thuật (XML5): "${excerpt}". Đối chiếu tường trình, chọn đúng DVKT và phương pháp vô cảm. Chỉ cảnh báo, không tính tiền.`, null), issue_type: "SAI_MA_DICH_VU" });
    }
  }
  return out;
}
