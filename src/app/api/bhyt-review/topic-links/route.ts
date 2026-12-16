import { NextResponse } from "next/server";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { buildRuleCatalog } from "@/lib/bhyt-rule-catalog";
import { linkTopics, reverseIndex, summarize, type LinkedTopic } from "@/lib/bhyt-topic-rule-link";

type Row = { topic_key: string; code: string | null; group_name: string | null; name: string; audit_rule: string | null; legal_basis: string | null; payment_basis: string | null; cost_codes: string[] | null };

// Liên kết chuyên đề ↔ quy tắc runtime (chỉ đọc; bhyt_review.view). Tính tại chỗ từ thư viện chuyên đề của tổ chức + catalog quy tắc — không ghi DB.
export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  let rows: Row[];
  try {
    rows = await fetchAllRows<Row>("liên kết chuyên đề", (a, b) => ctx.admin.from("bhyt_review_topics").select("topic_key,code,group_name,name,audit_rule,legal_basis,payment_basis,cost_codes").eq("organization_id", ctx.organizationId).eq("is_active", true).order("id").range(a, b));
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được chuyên đề." }, { status: 500 }); }
  const catalog = buildRuleCatalog();
  const linked = linkTopics(rows.map((r) => ({ ...r, cost_codes: r.cost_codes ?? [] })), catalog.map((r) => ({ code: r.code, label: r.label, topic: r.topic, config: r.config })));
  const slim: Record<string, LinkedTopic> = Object.fromEntries(linked.map((l) => [l.topic_key, l]));
  const info = Object.fromEntries(rows.map((r) => [r.topic_key, { code: r.code, name: r.name, group_name: r.group_name }]));
  return NextResponse.json({ ok: true, summary: summarize(linked), links: slim, reverse: reverseIndex(linked), topics: info, rules: Object.fromEntries(catalog.map((r) => [r.code, r.label])) });
}
