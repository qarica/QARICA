// Sinh src/lib/bhyt-logic-manifest.generated.ts: băm nội dung các file chứa LOGIC thực thi quy tắc BHYT.
// Chạy lại sau MỖI lần sửa logic quy tắc (test bhyt-logic-manifest.test.ts sẽ FAIL nếu quên) — nhờ vậy ruleMasterVersion
// tự đổi khi logic đổi mà không phụ thuộc người nhớ tăng RULE_LOGIC_REV.
import fs from "node:fs";
import crypto from "node:crypto";
export const ENGINE_FILES = [
  "bhyt-review-engine", "bhyt-lab-drug-rules", "bhyt-dvkt-rules", "bhyt-notice-rules", "bhyt-exam-fee-rules", "bhyt-data-quality", "bhyt-inpatient-rules",
  "bhyt-reference-rules", "bhyt-admin-rules", "bhyt-pttt-cdha-rules", "bhyt-vtyt-tender-rules", "bhyt-interval-rules", "bhyt-shared-bed", "bhyt-xml-standard",
  "bhyt-staff-scope", "bhyt-staff-registration", "bhyt-rule-evidence", "bhyt-rule-assurance", "bhyt-ma-nhom", "bhyt-bed-code", "bhyt-drug-grade-data", "bhyt-amount-guard", "bhyt-excess", "bhyt-risk-aggregate", "bhyt-p0-qualified-review", "bhyt-p0-source.generated", "bhyt-drug-interaction-data", "bhyt-guideline-2026-rules", "bhyt-payment-condition-rules", "bhyt-vtyt-pay-caps", "bhyt-icd-advice",
].map((n) => `src/lib/${n}.ts`);
export function computeManifest(root = ".") {
  const m = {};
  for (const f of ENGINE_FILES) m[f] = crypto.createHash("sha256").update(fs.readFileSync(`${root}/${f}`, "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
  const all = crypto.createHash("sha256").update(Object.entries(m).map(([k, v]) => `${k}:${v}`).join("\n")).digest("hex").slice(0, 16);
  return { files: m, hash: all };
}
if (process.argv[1] && process.argv[1].endsWith("gen-bhyt-logic-manifest.mjs")) {
  const { files, hash } = computeManifest();
  fs.writeFileSync("src/lib/bhyt-logic-manifest.generated.ts", `// TỰ SINH bởi scripts/gen-bhyt-logic-manifest.mjs — KHÔNG sửa tay. Chạy lại sau khi sửa logic quy tắc.\nexport const LOGIC_MANIFEST: Record<string, string> = ${JSON.stringify(files, null, 2)};\nexport const LOGIC_HASH = ${JSON.stringify(hash)};\n`);
  console.log("manifest", hash);
}
