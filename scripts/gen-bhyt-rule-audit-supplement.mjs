// Sinh docs/bhyt/rule-audit-supplement.md: kiểm toán từng quy tắc KHÔNG nằm trong rule-audit-238.md (quy tắc thêm sau 13/12/2026).
// Chạy: node scripts/gen-bhyt-rule-audit-supplement.mjs   (cần esbuild)
import { build } from "esbuild";
import fs from "fs"; import path from "path"; import os from "os";
const bundle = async (entry) => { const out = path.join(os.tmpdir(), `sup-${path.basename(entry)}-${process.pid}.mjs`); await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile: out, alias: { "@": "./src" }, logLevel: "error" }); const m = await import(out); fs.rmSync(out, { force: true }); return m; };
const cat = (await bundle("src/lib/bhyt-rule-catalog.ts")).buildRuleCatalog();
const { RULE_LEGAL } = await bundle("src/lib/bhyt-rule-legal.ts");
const { labDrugRuleParams } = await bundle("src/lib/bhyt-lab-drug-rules.ts");
const audited = fs.readFileSync("docs/bhyt/rule-audit-238.md", "utf8") + fs.readFileSync("docs/bhyt/audit-238-triage.md", "utf8");
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const tests = walk("src").filter((f) => /\.test\.ts$/.test(f)).map((f) => fs.readFileSync(f, "utf8"));
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const rows = cat.filter((r) => !audited.includes(r.code));
const noMoney = /(không|chưa) (tự )?(xác định|tính) tiền|chỉ cảnh báo|cảnh báo chuyên môn/i;
const out = [];
out.push("# Kiểm toán bổ sung — quy tắc không có trong rule-audit-238");
out.push("");
out.push(`Sinh bằng \`node scripts/gen-bhyt-rule-audit-supplement.mjs\` từ mã nguồn hiện hành (${cat.length} quy tắc; ${rows.length} quy tắc chưa nằm trong bảng kiểm toán 238 ngày 13/12/2026). Mỗi dòng nêu: quy tắc kiểm gì, tham số điều kiện thực tế đang chạy (đọc từ mã), cách xử lý thiếu dữ liệu, số test tham chiếu, trạng thái xác minh pháp lý và khả năng tính tiền. **Đây là kiểm toán cách bắt của quy tắc, KHÔNG phải xác minh pháp lý**: chỉ quy tắc có mục trong \`bhyt-rule-legal.ts\` mới có đối chiếu văn bản gốc.`);
out.push("");
const byGroup = {}; for (const r of rows) byGroup[r.group] = (byGroup[r.group] ?? 0) + 1;
out.push("Phân bố theo nhóm: " + Object.entries(byGroup).map(([g, n]) => `${g} ${n}`).join(" · "));
out.push("");
out.push("| Quy tắc | Nhóm | Kiểm gì | Tham số điều kiện đang chạy | Thiếu dữ liệu | Test tham chiếu | Xác minh pháp lý | Tiền |");
out.push("|---|---|---|---|---|---|---|---|");
let noTest = 0, withLegal = 0;
for (const r of rows) {
  let params = ""; try { params = labDrugRuleParams(r.code); } catch { params = ""; }
  let short = "";
  if (params) { try { const p = JSON.parse(params); const bits = []; if (p.allow) bits.push("ICD cho phép: " + [].concat(p.allow).join(", ")); if (p.deny) bits.push("ICD chống chỉ định: " + [].concat(p.deny).join(", ")); if (p.route) bits.push("đường dùng: " + p.route); if (p.minAge) bits.push("tuổi tối thiểu " + p.minAge); if (p.underAge) bits.push("chỉ trẻ <" + p.underAge + " tuổi"); if (p.icd !== undefined) bits.push(p.icd ? "phụ thuộc ICD" : "không phụ thuộc ICD"); if (p.tt24) bits.push("áp theo phiên bản TT 24/2025"); if (Array.isArray(p)) bits.push(p.length + " mục tỷ lệ/mức"); if (!bits.length) bits.push(params.slice(0, 120)); short = bits.join("; "); } catch { short = params.slice(0, 120); } }
  const missing = /ICD/.test(short) && /phụ thuộc ICD/.test(short) || /ICD cho phép|ICD chống/.test(short) ? "Ca không có ICD → ghi 'thiếu dữ liệu', không kết luận" : /tuổi/.test(short) ? "Thiếu ngày sinh/tuổi → không kết luận" : "Theo logic quy tắc (xem mã nguồn); không suy diễn khi thiếu trường";
  const refs = tests.filter((t) => t.includes(r.code) || t.includes(`"${r.code.replace(/^(LAB_NEED_|DRUG_INDIC_|DRUG_CONTRA_)/, "")}"`) || t.includes(r.code)).length;
  if (!refs) noTest++;
  const lg = RULE_LEGAL[r.code]; if (lg) withLegal++;
  const legal = lg ? lg.map((x) => `${x.verification} — ${x.source}`).join("; ") : "Chưa gắn văn bản gốc";
  const money = noMoney.test(r.guide ?? "") ? "Không (chỉ cảnh báo)" : "Theo mô tả quy tắc";
  out.push(`| ${r.code} | ${r.group} | ${esc((r.label ?? "").slice(0, 110))} | ${esc(short || "—")} | ${esc(missing)} | ${refs} | ${esc(legal.slice(0, 120))} | ${money} |`);
}
out.push("");
out.push(`Tổng kết: ${rows.length} quy tắc; ${rows.length - noTest} có test tham chiếu, ${noTest} chưa có test tham chiếu trực tiếp theo mã; ${withLegal} có đối chiếu văn bản gốc (PARTIAL/ORIGINAL_READ); ${rows.length - withLegal} chưa gắn văn bản gốc (không có nghĩa là sai).`);
fs.writeFileSync("docs/bhyt/rule-audit-supplement.md", out.join("\n") + "\n");
console.log(rows.length, "rules; noTest", noTest, "legal", withLegal);
