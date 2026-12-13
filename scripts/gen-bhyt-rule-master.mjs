// Sinh docs/bhyt-rule-master.md từ buildRuleCatalog() + docs/bhyt/rule-audit-238.md + quét mã nguồn/test.
// Chạy: node scripts/gen-bhyt-rule-master.mjs   (cần esbuild trong node_modules)
import { build } from "esbuild";
import fs from "fs"; import path from "path"; import os from "os";
const tmp = path.join(os.tmpdir(), `catbundle-${process.pid}.mjs`);
await build({ entryPoints: ["src/lib/bhyt-rule-catalog.ts"], bundle: true, platform: "node", format: "esm", outfile: tmp, alias: { "@": "./src" }, logLevel: "error" });
const cat = (await import(tmp)).buildRuleCatalog(); fs.rmSync(tmp, { force: true });
const tmp2 = path.join(os.tmpdir(), `legalbundle-${process.pid}.mjs`);
await build({ entryPoints: ["src/lib/bhyt-rule-legal.ts"], bundle: true, platform: "node", format: "esm", outfile: tmp2, logLevel: "error" });
const LEGAL = (await import(tmp2)).RULE_LEGAL; fs.rmSync(tmp2, { force: true });
const audit = fs.readFileSync("docs/bhyt/rule-audit-238.md", "utf8").split("\n");
const secB = audit.findIndex((l) => l.startsWith("## B."));
const rows = {};
for (const l of audit.slice(0, secB)) { const m = l.match(/^\|\s*\d+\s*\|\s*`([A-Z0-9_]+)`[^|]*\|\s*([^|]*)\|\s*((?:[^|]|\\\|)*)\|\s*([^|]*)\|\s*([^|]*)\|?/); if (m) rows[m[1]] = { lvl: m[2].trim(), logic: m[3].trim(), inputs: m[4].trim(), refs: m[5].trim() }; }
const tail = audit.slice(secB);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk("src").filter((f) => /\.(ts|tsx)$/.test(f));
const META = /bhyt-rule-(catalog|assurance|meta|owner|labels|guide)|rule-master/;
const src = files.filter((f) => !/\.test\./.test(f) && !META.test(f)).map((f) => [f, fs.readFileSync(f, "utf8")]);
const tests = files.filter((f) => /\.test\./.test(f)).map((f) => [f, fs.readFileSync(f, "utf8")]);
const DATA = ["LAB_PAIR_", "LAB_INTERVAL_", "DRUG_INDIC_", "DRUG_CONTRA_", "DVKT_PAIR_"];
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const fnAt = (t, i) => { const re = /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)/g; let r, last = ""; const b = t.slice(0, i); while ((r = re.exec(b))) last = r[1]; return last; };
const CHANGED = [
  [/^DVKT_SEX_MISMATCH$/, "Khớp từ nguyên vẹn (word boundary) thay vì chuỗi con."],
  [/^PRICE_ABOVE_NQ$|^TECHNIQUE_NOT_APPROVED_FOR_DEPT$/, "Tra giá theo kỳ hiệu lực ngày dịch vụ (không dùng decision_date); phê duyệt khoa xét effective_date; ngày thiếu → không kết luận; tải đủ trang."],
  [/^BED_|^SHARED_BED|^INPATIENT_/, "Dùng MA_BN (không dùng case_ref), thiếu giờ/số lượng/tỷ lệ → không kết luận; không mặc định 100%; đơn giá theo dòng; giờ treo tường; đánh giá liên người bệnh trên toàn file (lượt cross)."],
  [/^DQ_(ZERO_TREAT_DAYS|TREAT_DAYS_MISMATCH|RESULT_AFTER_DISCHARGE|ORDER_OUTSIDE_STAY|EXAM_AFTER_DEATH)/, "Phân loại MA_LOAI_KCB dùng một hàm chung; thiếu dữ liệu → không kết luận."],
  [/^ADMIN_(OUTPATIENT_EXAM_ONLY|STAFF_SAME_TIME)/, "Dòng không tên không bị suy diễn; liên kết theo mã bệnh nhân; ADMIN_STAFF_SAME_TIME đánh giá trên toàn file (lượt cross)."],
  [/INTERVAL/, "Liên kết theo mã bệnh nhân tin cậy, dùng ngày cuối của đợt trước; thiếu ngày không gom cùng ngày."],
  [/^DRUG_CONTRA_DIACEREIN/, "Allow/deny độc lập."],
  [/ENDOSCOPY_|SINUS|EAR_WAX/, "Cùng ngày + cùng cơ quan; không suy luận khác ngày."],
  [/^REF_|^EQUIP/, "Hiệu lực thiết bị; danh mục thiếu → REFERENCE_MISSING; phân loại nhóm qua bảng MA_NHOM chung (PL3 QĐ 5937)."],
  [/^STAFF_|^PRACTITIONER_/, "Nguyên nhân thiếu dữ liệu tách riêng; RPC thiếu kỹ thuật → lỗi rõ."],
];
const LEGAL_RE = /(Nghị định|Thông tư|Quyết định|Công văn|Luật|NĐ|TT|QĐ|CV)\s*(số\s*)?\d+[\w\/.\-]*/g;
const LEGAL_VERIFIED = cat.filter((r) => ((LEGAL[r.code] ?? []).length > 0 && (LEGAL[r.code] ?? []).every((b) => b.verification === "ORIGINAL_READ"))).length;
const out = [];
out.push("# Rule Master — Rà soát chi phí BHYT (QARICA)\n");
out.push(`Sinh bằng \`node scripts/gen-bhyt-rule-master.mjs\` từ \`buildRuleCatalog()\` (${cat.length} quy tắc) + \`src/lib/bhyt-rule-legal.ts\` (căn cứ đã đối chiếu văn bản gốc) + \`docs/bhyt/rule-audit-238.md\` (kiểm toán 238 quy tắc gốc) + quét mã nguồn/test. **Số quy tắc có căn cứ pháp lý đã đối chiếu văn bản gốc: ${LEGAL_VERIFIED}/${cat.length}**; các quy tắc còn lại ghi "Chưa xác minh" (không có nghĩa là sai). \`legal_source\` của quy tắc chưa xác minh chỉ là căn cứ do catalog/Sổ tay BHYT tự nêu.\n`);
out.push("Các trạng thái tách riêng: **logic kỹ thuật đã rà** · **căn cứ pháp lý đã xác minh** (chỉ quy tắc có trong `bhyt-rule-legal.ts`) · **mã nguồn đã sửa** · **test đã chạy** (có test tham chiếu; kèm có/không ca âm tính) · **nghiệm thu** (chưa — chờ người dùng).\n");
const H = ["rule_id", "rule_name", "source_file", "function_name", "current_logic", "detected_defect", "corrected_logic", "required_fields", "reference_dependencies", "applicability", "exclusions", "legal_source", "legal_clause", "effective_from", "effective_to", "verification_status", "risk_formula", "remediation", "test_ids", "implementation_status"];
out.push("| " + H.join(" | ") + " |"); out.push("|" + H.map(() => "---").join("|") + "|");
const st = { verified: [], noAudit: [], noTest: [], noNeg: [], changed: 0, legalByDoc: {}, noLegal: [] };
for (const r of cat) {
  const a = rows[r.code]; if (!a) st.noAudit.push(r.code);
  const p = DATA.find((x) => r.code.startsWith(x)); const id = p ? r.code.slice(p.length) : null;
  const sf = new Set(), fn = new Set();
  for (const [f, t] of src) {
    let i = -1;
    for (const q of [`"${r.code}"`, `'${r.code}'`, "`" + r.code + "`"]) { i = t.indexOf(q); if (i >= 0) break; }
    if (i < 0 && p) { i = t.indexOf("`" + p + "${"); if (i < 0) i = t.indexOf(`"${id}"`); }
    if (i >= 0) { sf.add(f.replace(/^src\//, "")); fn.add(fnAt(t, i)); }
  }
  const tr = tests.filter(([f, t]) => t.includes(r.code) || (id && t.includes(`"${id}"`)));
  const hasTest = tr.length > 0; if (!hasTest) st.noTest.push(r.code);
  const neg = tr.some(([, t]) => /\.not\.(toContain|toBe|toEqual)|toEqual\(\[\]\)|toHaveLength\(0\)|toBe\(0\)/.test(t)); if (hasTest && !neg) st.noNeg.push(r.code);
  const defects = tail.filter((l) => l.includes(r.code)).map((l) => l.replace(/^\|\s*/, "").slice(0, 240));
  const ch = CHANGED.filter(([re]) => re.test(r.code)).map((x) => x[1]); if (ch.length) st.changed++;
  const canCu = (r.config.match(/can_cu=([^;]+)/) || [])[1];
  const named = [...new Set((r.guide.match(LEGAL_RE) || []))].slice(0, 6);
  const legal = [canCu ? `Sổ tay BHYT v5: ${canCu}` : "", named.length ? `nêu trong mô tả: ${named.join(", ")}` : ""].filter(Boolean).join("; ") || "Chưa có căn cứ trong catalog";
  if (canCu) st.legalByDoc[canCu] = (st.legalByDoc[canCu] ?? []).concat(r.code); else if (!named.length) st.noLegal.push(r.code);
  const excl = a ? (a.logic.split(/(?<=[.;])\s+/).filter((s) => /bỏ qua|không (bắt|báo|xét|kết luận|tính)|ngoại trừ|trừ /i.test(s)).join(" ") || "Không ghi riêng trong kiểm toán") : "—";
  const LB = LEGAL[r.code] ?? [];
  const orig = LB.filter((b) => b.verification === "ORIGINAL_READ");
  const LG = LB.length ? { src: LB.map((b) => `[${b.kind}] ${b.source}${b.note ? ` — ${b.note}` : ""}`).join("<br>"), clause: LB.map((b) => b.clause).join("<br>"), from: LB.map((b) => b.effective_from || "—").join("<br>"), status: orig.length ? "Căn cứ pháp lý: ĐÃ ĐỐI CHIẾU VĂN BẢN GỐC" + (LB.some((b) => b.verification === "PARTIAL") ? " (một phần căn cứ chưa có bản gốc)" : "") : "Căn cứ pháp lý: một phần, chưa đủ bản gốc" } : { src: "Chưa xác minh", clause: "Chưa xác minh", from: "Chưa xác minh", status: "Chưa xác minh pháp lý" };
  if (LB.length && orig.length === LB.length) st.verified.push(r.code);
  const impl = `${a ? "Logic kỹ thuật đã rà" : "Chưa rà"}; ${ch.length ? "mã nguồn đã sửa trong PR #839" : "mã nguồn không đổi"}; ${hasTest ? `test: ${tr.length} file${neg ? " (có ca âm tính)" : " (CHƯA thấy ca âm tính)"}` : "CHƯA có test"}; ${orig.length ? "pháp lý đã đối chiếu văn bản gốc" : "pháp lý CHƯA xác minh"}; CHƯA nghiệm thu`;
  out.push("| " + [r.code, r.label, [...sf].join("<br>") || "(không tìm thấy)", [...fn].filter(Boolean).join(", ") || "—", a ? a.logic : "(không có dòng kiểm toán)", defects.length ? defects.slice(0, 2).join(" // ") : "Không có điểm nghi ngờ ghi trong kiểm toán", ch.join(" ") || "Chưa thay đổi", a ? a.inputs : "—", a ? a.refs : "—", `${r.group} / owner ${r.owner}`, excl, legal, LG.src, LG.clause, LG.from, `${LG.status} | ${r.assurance.verification} → ${r.assurance.outcome}`, "amount_at_risk do hàm sinh phát hiện (null nếu thiếu đơn giá/số lượng/tỷ lệ); cộng gộp xem bhyt-risk-aggregate (giữ giá trị gốc theo từng quy tắc)", r.guide, tr.map(([f]) => path.basename(f)).join(", ") || "—", impl].map(esc).join(" | ") + " |");
}
out.push("\n## Quy tắc động (INTERVAL_*) và legacy (BHXH_*) — ngoài catalog 238\n");
out.push("| rule_id | nguồn | trạng thái |\n|---|---|---|");
out.push("| `INTERVAL_*` | `bhyt-interval-rules.ts` (sinh từ cấu hình khoảng cách giữa hai dịch vụ; liên kết theo mã bệnh nhân) | Logic liên kết đã sửa; ngưỡng ngày do cấu hình/công văn, **chưa xác minh pháp lý**; test `bhyt-v2-data-quality.test.ts` |");
out.push("| `BHXH_*` | `importFlagged` (route import, kind=INSURER) — luồng riêng, còn dùng bởi bhyt-review-client/bhyt-report | Giữ nguyên, không xóa (còn được dùng); không thuộc catalog; chưa xác minh pháp lý |");
out.push("\n## Căn cứ pháp lý còn thiếu (theo nhóm văn bản Sổ tay BHYT v5)\n");
out.push("Chưa đối chiếu được văn bản gốc nào. Danh sách văn bản cần bổ sung bản gốc, kèm quy tắc phụ thuộc:\n");
for (const [k, v] of Object.entries(st.legalByDoc)) out.push(`- **${k}** (${v.length} quy tắc): ${v.join(", ")}`);
out.push(`- **Không nêu căn cứ nào trong catalog** (${st.noLegal.length} quy tắc): ${st.noLegal.join(", ")}`);
out.push("- Bảng MA_NHOM: đối chiếu qua nguồn thứ cấp (HL7 VN Core FHIR 0.10.0, trích Phụ lục 3 QĐ 5937; mã 19 theo QĐ 3176). Mã 5, 6, 9, 11 không có trong nguồn thứ cấp → UNKNOWN. **Cần Phụ lục 3 QĐ 5937 bản gốc.**");
out.push("- Ngưỡng giường (4 giờ / 50% / 33%), ngày giường ban ngày/lưu, loại giường, công suất giường: **cần CV 644 / KT251 bản gốc** (chưa có trong hệ thống).");
fs.writeFileSync("docs/bhyt-rule-master.md", out.join("\n") + "\n");
console.log(JSON.stringify({ legallyVerified: st.verified.length, total: cat.length, noAudit: st.noAudit.length, noTest: st.noTest.length, noNegativeCase: st.noNeg.length, changed: st.changed, noLegalAtAll: st.noLegal.length }));
if (st.noNeg.length) console.log("Không thấy ca âm tính:", st.noNeg.join(" "));
