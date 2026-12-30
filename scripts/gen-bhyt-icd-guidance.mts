// Sinh src/lib/bhyt-icd-guidance.generated.ts từ docs/bhyt/icd-guidance-source.json (trích nguyên văn từ 2 file Excel trong Drive BHYT_EXCEL).
// Chạy: node --experimental-strip-types --import <bộ nạp ts> scripts/gen-bhyt-icd-guidance.mts
import { readFileSync, writeFileSync } from "node:fs";
import { parseIcdPatterns } from "../src/lib/bhyt-review-engine.ts";
import { icdCodesOf, isIcdCancelled2026, isIcdInEdition, normalizeIcd } from "../src/lib/bhyt-icd10-vn.ts";
import { outdatedDocsIn, docKeysIn, docKey } from "../src/lib/byt-guideline-library.ts";
import { DVKT_PAY_ITEMS } from "../src/lib/bhyt-dvkt-pay-conditions.generated.ts";
import { DRUG_PAY_ITEMS } from "../src/lib/bhyt-drug-pay-conditions.generated.ts";

// Văn bản pháp quy được nhắc trong file mà thư viện phác đồ không có: trạng thái theo văn bản gốc đã đọc trong QARICA (bhyt-legal-sources,
// dữ liệu điều kiện thanh toán). Văn bản không có ở đây thì ghi "chưa đối chiếu hiệu lực", không tự cho là còn hay hết hiệu lực.
const lawKey = (t: string) => { const m = /(QĐ|Quyết định|TT|Thông tư|CV|Công văn|VBHN)\s*(?:số\s*)?(\d+)(?:\/(\d{4}))?/iu.exec(t); if (!m) return null; const k = /^(TT|Thông tư)$/iu.test(m[1]) ? "TT" : /^(CV|Công văn)$/iu.test(m[1]) ? "CV" : /^VBHN$/iu.test(m[1]) ? "VBHN" : "QĐ"; return `${k}${m[2]}${m[3] ? "/" + m[3] : ""}`; };
const LAW_STATUS: Record<string, string> = {
  "TT35/2016": "TT 35/2016 còn hiệu lực, đã sửa bởi TT 50/2017, TT 13/2020, TT 39/2024 (hợp nhất 17/VBHN-BYT)",
  "TT39/2024": "TT 39/2024 còn hiệu lực từ 01/01/2025",
  "VBHN17/2024": "17/VBHN-BYT là văn bản hợp nhất TT 35/2016 đang áp dụng",
  "TT50/2017": "TT 50/2017: phần sửa TT 35/2016 đã hợp nhất vào 17/VBHN-BYT",
  "TT20/2022": "TT 20/2022 còn hiệu lực, đã sửa bởi TT 37/2024, TT 01/2025",
};
const tokens = (t: string) => new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").split(/[^a-z0-9]+/).filter((w) => w.length > 2));
const sim = (a: string, b: string) => { const A = tokens(a), B = tokens(b); if (!A.size || !B.size) return 1; let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.max(A.size, B.size); };

const src = JSON.parse(readFileSync("docs/bhyt/icd-guidance-source.json", "utf8"));
const lib = JSON.parse(readFileSync("src/data/byt-guideline-library.json", "utf8"));
const out: any[] = [];
for (const e of src.entries) {
  const icdText = (e.icdText ?? []).join("\n");
  const icd = icdText ? parseIcdPatterns(icdText) : [];
  // Mã cụ thể (có phần thập phân) đã huỷ hoặc không có trong danh mục ICD-10 theo TT 06/2026: ghi để người dùng biết, không tự đổi.
  const all26 = [...icdCodesOf("2026")], all20 = [...icdCodesOf("2020")];
  const exists = (set: string[], c: string) => set.some((x) => x === c || x.startsWith(c.length === 3 ? c : `${c}`));
  // Chỉ xét mã ghi nguyên văn trong file (mã sinh ra khi tách khoảng "K72.0-K72.3" không phải lỗi của file).
  const literal = icdText.toUpperCase();
  const cancelled: string[] = [], missing26: string[] = [], missingAll: string[] = [];
  for (const p of icd.filter((p) => !p.includes("~") && new RegExp(`(^|[^A-Z0-9.])${p.replace(".", "\\.")}(?![0-9])`).test(literal))) {
    const c = normalizeIcd(p);
    if (isIcdCancelled2026(c)) cancelled.push(c);
    else if (!exists(all26, c)) (exists(all20, c) ? missing26 : missingAll).push(c);
  }
  const list = (xs: string[]) => (xs.length > 8 ? `${xs.slice(0, 8).join(", ")}… (${xs.length} mã)` : xs.join(", "));
  const issues = [
    cancelled.length ? `Đã huỷ theo TT 06/2026: ${list(cancelled)}` : "",
    missing26.length ? `Không còn trong danh mục ICD-10 theo TT 06/2026: ${list(missing26)}` : "",
    missingAll.length ? `Không có trong danh mục ICD-10 của Bộ Y tế: ${list(missingAll)}` : "",
  ].filter(Boolean);
  const basisText = [e.basis, ...(e.note ?? [])].join("\n");
  const outdated = outdatedDocsIn(basisText, lib.docs).map((d: any) => ({ no: d.no, replacedBy: d.replacedBy || null, status: d.status }));
  // Văn bản được nhắc mà không có trong thư viện phác đồ lẫn danh sách văn bản pháp quy đã đọc: ghi chưa đối chiếu hiệu lực.
  const libKeys = new Set(lib.docs.map((d: any) => docKey(d.no)));
  const cited = [...new Set(docKeysIn(basisText))];
  const mentions = [...new Set((basisText.match(/(?:QĐ|Quyết định|TT|Thông tư|CV|Công văn|VBHN)\s*(?:số\s*)?\d+[\p{L}\d/.\-]*/gu) ?? []).map((x) => x.replace(/\s+/g, " ").replace(/[.,;]$/, "")))];
  const laws = [...new Set(mentions.map(lawKey).filter((k): k is string => !!k && !!LAW_STATUS[k]).map((k) => LAW_STATUS[k]))];
  const libNums = new Set(lib.docs.map((d: any) => (/\d+/.exec(d.no) ?? [""])[0]));
  const unverified = [...new Set(mentions.filter((x) => { const k = lawKey(x); if (!k || LAW_STATUS[k]) return false; if (k.startsWith("QĐ") && libNums.has((/\d+/.exec(k) ?? [""])[0]) && cited.length) return false; return true; }))];
  // ICD lập theo điều kiện Danh mục 1, 2 hoặc ghi chú thuốc trong file: nếu câu chữ khác nhiều với nguyên văn hiện hành thì báo để đối chiếu lại.
  let condDiff: string | undefined;
  if (e.kind === "DVKT" && e.dm) {
    const cur = DVKT_PAY_ITEMS.find((x) => x.dm === e.dm && x.stt === e.stt);
    const fileCond = e.cond ?? "";
    if (!cur) condDiff = "Mục này không còn trong Danh mục hiện hành (17/VBHN-BYT): không dùng ICD gợi ý để kết luận.";
    else if (fileCond && sim(fileCond, cur.parts.map((p) => p.cond).join(" ")) < 0.5) condDiff = `Điều kiện trong file khác nguyên văn hiện hành (${cur.doc}); ICD gợi ý cần đối chiếu lại.`;
  }
  if (e.kind === "THUOC" && e.stt && e.sheet === "Thuốc có điều kiện thanh toán") {
    const cur = DRUG_PAY_ITEMS.find((x) => x.list === "TT20" && x.stt === e.stt);
    if (!cur) condDiff = "Số thứ tự này không còn ghi chú điều kiện trong TT 20/2022 hiện hành: không dùng ICD gợi ý để kết luận.";
    else if (e.cond && sim(e.cond, cur.note) < 0.5) condDiff = "Ghi chú trong file khác nguyên văn TT 20/2022 hiện hành; ICD gợi ý cần đối chiếu lại.";
  }
  out.push({
    id: e.id, sheet: e.sheet, file: e.file, kind: e.kind, type: e.type,
    ...(e.dm ? { dm: e.dm } : {}), ...(e.stt ? { stt: e.stt } : {}),
    name: e.name, names: e.names ?? [e.name], codes: e.codes ?? (e.code ? [e.code] : []), route: e.route || undefined,
    icd, icdText, indication: (e.indication ?? []).join("\n") || undefined, note: (e.note ?? []).join("\n") || undefined,
    cond: e.cond || undefined, basis: e.basis || undefined, topic: e.topic || undefined, reason: e.reasonName ? `${e.reasonCode} ${e.reasonName}`.trim() : undefined,
    scope: e.scope || undefined, issues: issues.length ? issues : undefined, outdated: outdated.length ? outdated : undefined,
    laws: laws.length ? laws : undefined, unverified: unverified.length ? unverified : undefined, condDiff,
  });
}
const clean = JSON.stringify(out, (_k, v) => (v === undefined ? undefined : v));
writeFileSync("src/lib/bhyt-icd-guidance.generated.ts",
  `// DỮ LIỆU THAM CHIẾU — sinh bằng scripts/gen-bhyt-icd-guidance.mts từ docs/bhyt/icd-guidance-source.json, KHÔNG sửa tay.\n` +
  `// Nguồn: Google Drive BHYT_EXCEL, ${src.files.length} file: "${src.files.join('", "')}" (đọc ${src.source.split(", đọc ")[1] ?? ""}).\n` +
  `import type { IcdGuidance } from "./bhyt-icd-guidance";\nexport const ICD_GUIDANCE: IcdGuidance[] = ${clean};\n`);
console.log(out.filter((x) => x.condDiff).length, "condDiff;", out.filter((x) => x.unverified).length, "unverified;", out.length, "entries;", out.filter((x) => x.icd.length).length, "with ICD;", out.filter((x) => x.issues).length, "with TT06 issues;", out.filter((x) => x.outdated).length, "with outdated basis");
