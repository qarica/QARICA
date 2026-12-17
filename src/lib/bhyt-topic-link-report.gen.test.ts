// Sinh docs/bhyt/topic-link-report.md từ bản xuất bảng bhyt_review_topics (chỉ văn bản chuyên đề công khai, không dữ liệu bệnh nhân).
// Chỉ chạy khi đặt TOPIC_JSON=/đường/dẫn/topics.json; bình thường bị bỏ qua.
import { describe, it } from "vitest";
import { readFileSync, writeFileSync } from "fs";
import { buildRuleCatalog } from "./bhyt-rule-catalog";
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
    const out: string[] = ["# Liên kết 1.062 chuyên đề ↔ catalog quy tắc (linkTopics)", "", `Tổng ${sum.total}; cụm trùng nội dung ${sum.duplicate_clusters} (${sum.duplicate_topics} chuyên đề). Ứng viên tự động CHƯA phải xác nhận.`, "", "| Trạng thái | Số |", "|---|---|"];
    for (const [k, v] of Object.entries(sum.by_status)) out.push(`| ${k} — ${TOPIC_LINK_STATUS_LABEL[k as keyof typeof TOPIC_LINK_STATUS_LABEL]} | ${v} |`);
    out.push("", "## Theo nhóm", "", "| Nhóm | " + Object.keys(sum.by_status).join(" | ") + " |", "|---|" + Object.keys(sum.by_status).map(() => "---").join("|") + "|");
    for (const [g, m] of [...byGroup].sort()) out.push(`| ${g} | ` + Object.keys(sum.by_status).map((s) => m[s] ?? 0).join(" | ") + " |");
    out.push("", "## Ứng viên tự động (cần người xác nhận)", "", "| Mã | Nhóm | Chuyên đề | Quy tắc ứng viên |", "|---|---|---|---|");
    linked.forEach((l, i) => { if (l.status === "CANDIDATE") out.push(`| ${l.code ?? ""} | ${rows[i].g ?? ""} | ${rows[i].n.replace(/\|/g, "/")} | ${l.links.map((x) => `\`${x.rule_code}\``).join(", ")} |`); });
    writeFileSync("docs/bhyt/topic-link-report.md", out.join("\n") + "\n");
    writeFileSync("/tmp/tl/linked.json", JSON.stringify(linked.map((l, i) => ({ ...l, g: rows[i].g, n: rows[i].n, a: rows[i].a, lb: rows[i].l, pb: rows[i].p, cc: rows[i].cc }))));
  });
});
