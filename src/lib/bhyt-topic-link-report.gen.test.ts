// Sinh docs/bhyt/topic-link-report.md từ bản xuất bảng bhyt_review_topics (chỉ văn bản chuyên đề công khai, không dữ liệu bệnh nhân).
// Chỉ chạy khi đặt TOPIC_JSON=/đường/dẫn/topics.json; bình thường bị bỏ qua.
import { describe, it } from "vitest";
import { readFileSync, writeFileSync } from "fs";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
import { classifyDisposition, DISPOSITION_LABEL, type Disposition } from "./bhyt-topic-disposition";
import { linkTopics, summarize, TOPIC_LINK_STATUS_LABEL, type LinkTopic } from "./bhyt-topic-rule-link";

type Row = { k: string; c: string | null; g: string | null; n: string; a: string; l: string; p: string; cc: number };
describe.skipIf(!process.env.TOPIC_JSON)("sinh báo cáo liên kết chuyên đề", () => {
  it("ghi báo cáo", () => {
    const rows: Row[] = JSON.parse(readFileSync(process.env.TOPIC_JSON!, "utf8"));
    const rules = buildRuleCatalog().map((r) => ({ code: r.code, label: r.label, topic: r.topic, config: r.config }));
    const topics: LinkTopic[] = rows.map((r) => ({ topic_key: r.k, code: r.c, group_name: r.g, name: r.n, audit_rule: r.a, legal_basis: r.l, payment_basis: r.p, cost_codes: r.cc ? ["x"] : [] }));
    const linked = linkTopics(topics, rules);
    const sum = summarize(linked);
    const byGroup = new Map<string, Record<string, number>>();
    rows.forEach((r, i) => { const g = r.g ?? "(không nhóm)"; const m = byGroup.get(g) ?? {}; m[linked[i].status] = (m[linked[i].status] ?? 0) + 1; byGroup.set(g, m); });
    const out: string[] = ["# Liên kết chuyên đề ↔ catalog quy tắc (linkTopics)", "", `Tổng ${sum.total}; cụm trùng nội dung ${sum.duplicate_clusters} (${sum.duplicate_topics} chuyên đề). Ứng viên tự động CHƯA phải xác nhận.`, "", "| Trạng thái | Số |", "|---|---|"];
    for (const [k, v] of Object.entries(sum.by_status)) out.push(`| ${k} — ${TOPIC_LINK_STATUS_LABEL[k as keyof typeof TOPIC_LINK_STATUS_LABEL]} | ${v} |`);
    out.push("", "## Theo nhóm", "", "| Nhóm | " + Object.keys(sum.by_status).join(" | ") + " |", "|---|" + Object.keys(sum.by_status).map(() => "---").join("|") + "|");
    for (const [g, m] of [...byGroup].sort()) out.push(`| ${g} | ` + Object.keys(sum.by_status).map((s) => m[s] ?? 0).join(" | ") + " |");
    out.push("", "## Ứng viên tự động (cần người xác nhận)", "", "| Mã | Nhóm | Chuyên đề | Quy tắc ứng viên |", "|---|---|---|---|");
    linked.forEach((l, i) => { if (l.status === "CANDIDATE") out.push(`| ${l.code ?? ""} | ${rows[i].g ?? ""} | ${rows[i].n.replace(/\|/g, "/")} | ${l.links.map((x) => `\`${x.rule_code}\``).join(", ")} |`); });
    writeFileSync("docs/bhyt/topic-link-report.md", out.join("\n") + "\n");
    // Ma trận nghiệm thu từng chuyên đề + kết luận xử lý (disposition).
    const triage: Record<string, string> = {};
    for (const it of JSON.parse(readFileSync("docs/bhyt/topic-legal-triage-20261217.json", "utf8")).items) triage[it.key] = it.status;
    const byCluster = new Map<string, number[]>();
    linked.forEach((l, i) => { if (l.duplicate_cluster) byCluster.set(l.duplicate_cluster, [...(byCluster.get(l.duplicate_cluster) ?? []), i]); });
    const cell = (x: string | null | undefined, n = 110) => (x ?? "").replace(/\s+/g, " ").replace(/\|/g, "/").trim().slice(0, n);
    const DATA: Record<string, string> = { "Thuốc": "XML2 (thuốc: mã, liều, ngày dùng), XML1 (ICD, ngày)", "VTYT": "XML3 (VTYT: mã, số lượng, giá)", "Xét nghiệm": "XML3 (DVKT/XN: mã, ngày y lệnh), XML4 (kết quả)", "CĐHA": "XML3, XML4", "PTTT": "XML3 (mã PTTT), XML1", "Tiền giường": "XML3 (mã giường), XML1 (ngày vào/ra, khoa)", "Tiền khám": "XML3 (công khám), XML1", "Dữ liệu": "XML1–XML5 (định dạng/logic trường)", "PHCN": "XML3 (DVKT PHCN), XML1" };
    const counts: Record<string, number> = {}; const perGroup = new Map<string, Record<string, number>>();
    const mrows: string[] = [];
    linked.forEach((l, i) => {
      const r = rows[i];
      const dupLinked = !!l.duplicate_cluster && (byCluster.get(l.duplicate_cluster) ?? []).some((j) => j !== i && (linked[j].status === "COVERED" || linked[j].status === "PARTIAL"));
      const d = classifyDisposition({ status: l.status, group: r.g, name: r.n, audit_rule: r.a ?? "", legal_basis: r.l ?? "", payment_basis: r.p ?? "", triage: triage[r.k] ?? null, duplicateOfLinked: dupLinked, linkNotes: l.links.map((x) => x.note ?? "").filter(Boolean) });
      counts[d.disposition] = (counts[d.disposition] ?? 0) + 1;
      const gm = perGroup.get(r.g ?? "(không nhóm)") ?? {}; gm[d.disposition] = (gm[d.disposition] ?? 0) + 1; perGroup.set(r.g ?? "(không nhóm)", gm);
      const rulesTxt = l.links.map((x) => `\`${x.rule_code}\`${x.coverage === "PARTIAL" ? "(một phần)" : ""}`).join(", ");
      const prod = l.links.length ? "Quy tắc đã chạy trong luồng rà soát; chuyên đề là dữ liệu thư viện" : "Chỉ là dữ liệu thư viện; chưa có logic";
      const tst = l.links.length ? "Test đơn vị của quy tắc (acceptance-matrix.md); chưa có dữ liệu BHYT thật ẩn danh" : "Không áp dụng (chưa có logic)";
      mrows.push(`| ${l.code ?? "—"} | ${cell(r.g, 20)} | ${cell(r.n, 90)} | ${cell(r.a, 120)} | ${cell(r.l || r.p, 100)} | ${triage[r.k] ?? ""} | ${rulesTxt || "—"} | ${DATA[r.g ?? ""] ?? "Theo điều kiện chuyên đề"} | ${DISPOSITION_LABEL[d.disposition]} — ${cell(d.note, 160)} | ${tst} | ${prod} |`);
    });
    const m: string[] = ["# Ma trận nghiệm thu chuyên đề BHYT (toàn bộ chuyên đề đang hoạt động)", "", `Sinh tự động từ \`bhyt_review_topics\` (đang hoạt động ${rows.length}) + catalog quy tắc (${rules.length}) + \`topic-legal-triage-20261217.json\`. **Phân loại kết luận là heuristic từ văn bản chuyên đề, chưa phải xác minh pháp lý**: chưa chuyên đề nào đạt LEGAL_VERIFIED; số chuyên đề đã thử trên dữ liệu BHYT thật = 0.`, "", "| Kết luận xử lý | Số |", "|---|---|"];
    for (const k of Object.keys(DISPOSITION_LABEL) as Disposition[]) m.push(`| ${k} — ${DISPOSITION_LABEL[k]} | ${counts[k] ?? 0} |`);
    m.push("", "## Theo nhóm", "", "| Nhóm | " + Object.keys(DISPOSITION_LABEL).join(" | ") + " |", "|---|" + Object.keys(DISPOSITION_LABEL).map(() => "---").join("|") + "|");
    for (const [g, gm] of [...perGroup].sort()) m.push(`| ${g} | ` + Object.keys(DISPOSITION_LABEL).map((k) => gm[k] ?? 0).join(" | ") + " |");
    m.push("", "## Từng chuyên đề", "", "| Mã | Nhóm | Chuyên đề | Điều kiện kiểm toán | Căn cứ (trong thư viện) | Phân loại nguồn | Quy tắc thi hành | Trường dữ liệu | Kết luận | Kiểm thử | Production |", "|---|---|---|---|---|---|---|---|---|---|---|", ...mrows);
    writeFileSync("docs/bhyt/topic-acceptance-matrix.md", m.join("\n") + "\n");
    writeFileSync("/tmp/tl/linked.json", JSON.stringify(linked.map((l, i) => ({ ...l, g: rows[i].g, n: rows[i].n, a: rows[i].a, lb: rows[i].l, pb: rows[i].p, cc: rows[i].cc }))));
  });
});
