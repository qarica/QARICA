// Sinh docs/bhyt/rule-evidence-classification.md: phân loại NGUỒN CĂN CỨ của từng quy tắc runtime.
// Chạy: node scripts/gen-bhyt-rule-evidence.mjs  (cần esbuild)
import { build } from "esbuild";
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), `evcat-${process.pid}.mjs`);
await build({ entryPoints: ["src/lib/bhyt-rule-catalog.ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, alias: { "@": "./src" }, logLevel: "error" });
const cat = (await import(tmp)).buildRuleCatalog(); fs.rmSync(tmp, { force: true });
const tmp2 = path.join(os.tmpdir(), `evlegal-${process.pid}.mjs`);
await build({ entryPoints: ["src/lib/bhyt-rule-legal.ts"], bundle: true, platform: "node", format: "esm", outfile: tmp2, logLevel: "error" });
const LEGAL = (await import(tmp2)).RULE_LEGAL; fs.rmSync(tmp2, { force: true });
const files = fs.readdirSync("src/lib").filter((f) => /\.ts$/.test(f) && !/\.test\./.test(f) && !/rule-(master|legal|catalog|meta|owner)/.test(f));
const lines = files.flatMap((f) => fs.readFileSync(path.join("src/lib", f), "utf8").split("\n").map((l) => [f, l]));
const PREFIX = /^(DVKT_PAIR_|LAB_NEED_|LAB_PAIR_|DRUG_INDIC_|DRUG_CONTRA_|LAB_INTERVAL_)/;
function declared(code) {
  const id = code.replace(PREFIX, "");
  const re = new RegExp(`\\bid: "${id}"`);
  for (let i = 0; i < lines.length; i++) {
    if (!re.test(lines[i][1])) continue;
    const blk = lines.slice(i, i + 6).map((x) => x[1]).join(" ");
    const m = blk.match(/basis: "((?:[^"\\]|\\.)*)"/);
    if (m) return m[1];
  }
  const g = cat.find((r) => r.code === code)?.guide ?? "";
  return /(TT|QĐ|NĐ|Luật|VBHN|CV|Thông tư|Quyết định)\s*\d/.test(g) ? `(guide) ${g}` : "";
}
export function classify(text) {
  if (!text) return "NONE";
  if (/thông báo|giám định/i.test(text)) return "NOTICE";
  if (/cảnh báo (của |trên )?HIS|cảnh báo nội bộ/i.test(text)) return "HIS_WARNING";
  if (/(TT|QĐ|NĐ|VBHN|CV|Luật|Thông tư|Quyết định|Nghị định|Công văn)\s*(số\s*)?\d/.test(text)) return "LAW_CITED";
  if (/hướng dẫn|dược thư|phác đồ|chuyên đề|chuyên môn|quy trình|HDSD/i.test(text)) return "PROFESSIONAL";
  return "OTHER";
}
const rows = cat.map((r) => {
  const L = LEGAL[r.code] ?? [];
  const verified = L.length > 0 && L.every((b) => b.verification === "ORIGINAL_READ");
  const partial = L.length > 0 && !verified;
  const d = declared(r.code);
  return { code: r.code, group: r.group, text: d, cls: classify(d), status: verified ? "VERIFIED" : partial ? "PARTIAL" : "UNVERIFIED", outcome: r.assurance.outcome };
});
const cnt = (k) => rows.reduce((a, r) => (a[r[k]] = (a[r[k]] ?? 0) + 1, a), {});
const out = ["# Phân loại nguồn căn cứ của quy tắc runtime\n", `Sinh bằng \`node scripts/gen-bhyt-rule-evidence.mjs\` (${rows.length} quy tắc). Phân loại theo **văn bản nguồn quy tắc tự nêu** (\`basis\`/mô tả), KHÔNG phải kết quả xác minh. Chỉ \`VERIFIED\` (đã đối chiếu văn bản gốc, \`bhyt-rule-legal.ts\`) mới là căn cứ pháp lý đã xác minh; \`LAW_CITED\` chỉ nghĩa là quy tắc có trích dẫn số hiệu văn bản mà hệ thống chưa đọc lại. \`outcome\` lấy từ \`ruleAssurance\`: mọi quy tắc không phải DETERMINISTIC chỉ là REVIEW_REQUIRED (cảnh báo cần đối chiếu, không kết luận xuất toán).\n`,
  `- Theo loại nguồn tự nêu: ${JSON.stringify(cnt("cls"))}\n- Theo trạng thái xác minh: ${JSON.stringify(cnt("status"))}\n- Theo outcome: ${JSON.stringify(cnt("outcome"))}\n`,
  "| Quy tắc | Nhóm | Loại nguồn tự nêu | Xác minh | Outcome | Nguồn tự nêu (rút gọn) |", "|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.code} | ${r.group} | ${r.cls} | ${r.status} | ${r.outcome} | ${r.text.replace(/\|/g, "\\|").slice(0, 110)} |`)];
fs.writeFileSync("docs/bhyt/rule-evidence-classification.md", out.join("\n") + "\n");
console.log(JSON.stringify({ cls: cnt("cls"), status: cnt("status"), outcome: cnt("outcome") }));
