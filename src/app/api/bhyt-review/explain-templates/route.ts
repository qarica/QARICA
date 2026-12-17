import { NextResponse } from "next/server";
import { clean } from "@/lib/bhyt-review";
import { bhytApiContext, bhytAudit } from "@/lib/bhyt-review-server";

// Câu giải trình mẫu dùng chung của tổ chức, theo loại lỗi (rule_code): lưu trên máy chủ để mở ở máy nào, điện thoại nào cũng thấy.
// Bảng chưa có (chưa áp migration 20261217000003) → GET trả available: false để giao diện dùng tạm mẫu trên trình duyệt.
const RULE_RE = /^[A-Za-z0-9_]{1,80}$/;
const missingTable = (e: { code?: string; message?: string } | null) => !!e && (e.code === "42P01" || e.code === "PGRST205" || /bhyt_explain_templates/.test(e.message ?? ""));

function parse(b: any): { codes: string[]; body: string } | string {
  const codes = [...new Set((Array.isArray(b?.rule_codes) ? b.rule_codes : []).map((x: unknown) => clean(x)).filter((x: string) => RULE_RE.test(x)))].slice(0, 20) as string[];
  const body = clean(b?.body);
  if (!codes.length) return "Thiếu loại lỗi của câu mẫu.";
  if (!body) return "Câu mẫu đang trống.";
  if (body.length > 1000) return "Câu mẫu tối đa 1.000 ký tự.";
  return { codes, body };
}

export async function GET() {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const { data, error } = await ctx.admin.from("bhyt_explain_templates").select("rule_code,body,created_at").eq("organization_id", ctx.organizationId).order("created_at", { ascending: false }).limit(2000);
  if (missingTable(error)) return NextResponse.json({ ok: true, available: false, templates: [] });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, available: true, templates: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const p = parse(await request.json().catch(() => null));
  if (typeof p === "string") return NextResponse.json({ error: p }, { status: 400 });
  const rows = p.codes.map((rule_code) => ({ organization_id: ctx.organizationId, rule_code, body: p.body, created_by: ctx.user.id }));
  const { error } = await ctx.admin.from("bhyt_explain_templates").upsert(rows, { onConflict: "organization_id,rule_code,body", ignoreDuplicates: true });
  if (missingTable(error)) return NextResponse.json({ error: "Máy chủ chưa có nơi lưu câu mẫu (chưa cập nhật cơ sở dữ liệu)." }, { status: 503 });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_EXPLAIN_TEMPLATE_SAVE", null, { rule_codes: p.codes, body: p.body }, "Lưu câu giải trình mẫu.");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.manage");
  if (!ctx.ok) return ctx.response;
  const p = parse(await request.json().catch(() => null));
  if (typeof p === "string") return NextResponse.json({ error: p }, { status: 400 });
  const { error } = await ctx.admin.from("bhyt_explain_templates").delete().eq("organization_id", ctx.organizationId).in("rule_code", p.codes).eq("body", p.body);
  if (missingTable(error)) return NextResponse.json({ error: "Máy chủ chưa có nơi lưu câu mẫu (chưa cập nhật cơ sở dữ liệu)." }, { status: 503 });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await bhytAudit(ctx.admin, ctx.user.id, ctx.organizationId, "BHYT_EXPLAIN_TEMPLATE_DELETE", { rule_codes: p.codes, body: p.body }, null, "Bỏ câu giải trình mẫu.");
  return NextResponse.json({ ok: true });
}
