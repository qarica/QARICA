import { NextResponse } from "next/server";
import { fetchAllRows } from "@/lib/bhyt-async";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";
import { buildRuleCatalog, RULE_GROUP_TITLES } from "@/lib/bhyt-rule-catalog";
import { DEFAULT_OFF_NOTE, defaultEnabled, withDefaultSettings } from "@/lib/bhyt-rule-defaults";

const RISKS = new Set(["LOW", "MEDIUM", "HIGH"]);

// Đọc danh mục quy tắc kèm cấu hình của tổ chức (bhyt_review.view).
export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  try {
    const data = await fetchAllRows<any>("cấu hình quy tắc", (a, b) => ctx.admin.from("bhyt_review_rule_settings").select("rule_code,enabled,risk_override,note,updated_at").eq("organization_id", ctx.organizationId).order("rule_code").range(a, b));
    return NextResponse.json({ ok: true, groups: RULE_GROUP_TITLES, catalog: buildRuleCatalog(), settings: withDefaultSettings(data) });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Không tải được cấu hình quy tắc." }, { status: 500 }); }
}

// Bật/tắt một quy tắc hoặc đổi mức nguy cơ (bhyt_review.manage). Quay về mặc định (trạng thái mặc định của quy tắc, không đổi mức, không ghi chú) thì xóa dòng cấu hình.
export async function PUT(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const body = await request.json().catch(() => ({}));
  const code = typeof body.rule_code === "string" ? body.rule_code.trim() : "";
  if (!code || !buildRuleCatalog().some((r) => r.code === code)) return NextResponse.json({ error: "Mã quy tắc không có trong danh mục." }, { status: 400 });
  if (typeof body.enabled !== "boolean") return NextResponse.json({ error: "Thiếu trạng thái bật/tắt." }, { status: 400 });
  const risk = body.risk_override === null || body.risk_override === undefined || body.risk_override === "" ? null : String(body.risk_override);
  if (risk !== null && !RISKS.has(risk)) return NextResponse.json({ error: "Mức nguy cơ không hợp lệ." }, { status: 400 });
  const rawNote = typeof body.note === "string" && body.note.trim() ? body.note.trim().slice(0, 500) : null;
  // Ghi chú "tắt mặc định" do máy chủ tự thêm, không phải ghi chú của tổ chức.
  const note = rawNote === DEFAULT_OFF_NOTE ? null : rawNote;
  const { data: old } = await ctx.admin.from("bhyt_review_rule_settings").select("enabled,risk_override,note").eq("organization_id", ctx.organizationId).eq("rule_code", code).maybeSingle();
  if (body.enabled === defaultEnabled(code) && risk === null && note === null) {
    const { error } = await ctx.admin.from("bhyt_review_rule_settings").delete().eq("organization_id", ctx.organizationId).eq("rule_code", code);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else {
    const { error } = await ctx.admin.from("bhyt_review_rule_settings").upsert({ organization_id: ctx.organizationId, rule_code: code, enabled: body.enabled, risk_override: risk, note, updated_by: ctx.user.id, updated_at: new Date().toISOString() }, { onConflict: "organization_id,rule_code" });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_RULE_SETTING", old ?? null, { rule_code: code, enabled: body.enabled, risk_override: risk, note }, `Cấu hình quy tắc rà soát ${code}.`);
  return NextResponse.json({ ok: true });
}
