// Sinh src/lib/bhyt-drug-tt20-icd.generated.ts: thuốc Phụ lục I TT 20/2022 có điều kiện thanh toán theo nhóm bệnh, ICD theo bảng
// "Thuốc có điều kiện thanh toán" của phòng (đã nạp ở bhyt-icd-guidance.generated.ts), chữ ghi chú theo bhyt-drug-pay-conditions.generated.ts.
// Chạy: node scripts/gen-bhyt-drug-tt20-icd.mjs
import { readFileSync, writeFileSync } from "node:fs";
const arrAfter = (file, marker) => { const s = readFileSync(file, "utf8"); const i = s.indexOf(marker) + marker.length; let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === "[") d++; else if (s[j] === "]" && --d === 0) break; } return JSON.parse(s.slice(i, j + 1)); };
const guide = arrAfter("src/lib/bhyt-icd-guidance.generated.ts", "ICD_GUIDANCE: IcdGuidance[] = ");
const pay = arrAfter("src/lib/bhyt-drug-pay-conditions.generated.ts", "DRUG_PAY_ITEMS: DrugPayItem[] = ");
const notes = new Map();
for (const p of pay) if (p.list === "TT20") notes.set(p.stt, [...(notes.get(p.stt) ?? []), p]);
const include = [], exclude = [];
for (const g of guide) {
  if (g.kind !== "THUOC" || g.sheet !== "Thuốc có điều kiện thanh toán" || g.type !== "ALLOW") continue;
  const ns = notes.get(g.stt) ?? [];
  const note = ns.map((n) => n.note).join(" ");
  let why = null;
  if (!ns.length) why = "Không thấy STT này trong ghi chú TT 20/2022 đã đối chiếu bản gốc";
  else if (note.startsWith("Quỹ bảo hiểm y tế thanh toán trong điều trị COVID-19") && ![287, 562].includes(g.stt)) why = "Ghi chú COVID-19 của kháng sinh, kháng nấm chưa đọc được bản gốc (quy tắc này đã gỡ từ trước)";
  else if (g.condDiff) why = "Ghi chú trong file khác nguyên văn TT 20/2022 hiện hành";
  else if (g.outdated?.length && g.outdated.every((o) => o.status === "replaced")) why = "Căn cứ đã bị thay thế";
  else if (!g.icd.length || g.icdText.startsWith("Không có ICD")) why = "Không có nhóm ICD xác định";
  else if (/^\s*(đối với|phòng khám|thuốc được cấp phát|-)/i.test(note)) why = "Điều kiện chỉ áp cho trạm y tế xã, phòng khám đa khoa hoặc bệnh viện hạng III, IV";
  else if (/tờ hướng dẫn sử dụng/i.test(note)) why = "Văn bản cho thanh toán theo tờ hướng dẫn sử dụng, không giới hạn bằng nhóm bệnh";
  else if (/các trường hợp khác|các dạng còn lại|khi dùng để tiêm/i.test(note)) why = "Văn bản không giới hạn chỉ định cho mọi trường hợp (chỉ đổi tỷ lệ hoặc có nhánh không điều kiện)";
  else if (!note.toLowerCase().includes("thanh toán")) why = "Ghi chú không nêu điều kiện thanh toán";
  if (why) exclude.push([g.stt, why]); else include.push([g.stt, g.icd, g.icdText]);
}
const head = readFileSync("src/lib/bhyt-drug-tt20-icd.generated.ts", "utf8").split("export const DRUG_TT20_ICD_INCLUDE")[0];
writeFileSync("src/lib/bhyt-drug-tt20-icd.generated.ts", `${head}export const DRUG_TT20_ICD_INCLUDE: readonly (readonly [number, readonly string[], string])[] = ${JSON.stringify(include)};\nexport const DRUG_TT20_ICD_EXCLUDE: readonly (readonly [number, string])[] = ${JSON.stringify(exclude)};\n`);
console.log(`include ${include.length}, exclude ${exclude.length}`);
