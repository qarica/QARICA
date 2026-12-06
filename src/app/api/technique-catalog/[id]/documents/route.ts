import { NextResponse } from "next/server";
import { QTKT_DOC_TYPES, clean } from "@/lib/technique-catalog";
import { techniqueApiContext, techniqueAudit } from "@/lib/technique-catalog-server";

const DOC_SELECT = "id,title,document_code,version_label,document_type,stage,review_date";

// Văn bản (QTKT/phác đồ...) đã gắn với kỹ thuật này.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const { data: links, error } = await ctx.admin.from("document_publication_techniques").select("document_publication_id").eq("technique_id", id).eq("organization_id", ctx.organizationId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const ids = (links ?? []).map((l: any) => l.document_publication_id);
  const { data: docs } = ids.length ? await ctx.admin.from("document_publications").select(DOC_SELECT).in("id", ids).eq("organization_id", ctx.organizationId) : { data: [] as any[] };
  return NextResponse.json({ ok: true, documents: docs ?? [] });
}

// Gắn văn bản vào kỹ thuật. Chỉ nhận văn bản thuộc cùng tổ chức và đúng nhóm QTKT/phác đồ/hướng dẫn.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const documentId = clean(body.document_id);
  if (!documentId) return NextResponse.json({ error: "Chọn văn bản cần gắn." }, { status: 400 });
  const { data: tech } = await ctx.admin.from("technique_catalog_items").select("id").eq("id", id).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!tech) return NextResponse.json({ error: "Không tìm thấy kỹ thuật." }, { status: 404 });
  const { data: doc } = await ctx.admin.from("document_publications").select("id,document_type").eq("id", documentId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!doc) return NextResponse.json({ error: "Không tìm thấy văn bản." }, { status: 404 });
  if (!(QTKT_DOC_TYPES as readonly string[]).includes(doc.document_type)) return NextResponse.json({ error: "Chỉ gắn quy trình kỹ thuật, phác đồ, hướng dẫn lâm sàng hoặc quy trình điều dưỡng." }, { status: 400 });
  const { data, error } = await ctx.admin.from("document_publication_techniques").upsert({ organization_id: ctx.organizationId, document_publication_id: documentId, technique_id: id, created_by: ctx.user.id }, { onConflict: "document_publication_id,technique_id" }).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "document_publication_techniques", data.id, "TECHNIQUE_QTKT_LINK", null, { technique_id: id, document_id: documentId }, "Gắn văn bản QTKT/phác đồ vào kỹ thuật.");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await techniqueApiContext("technique_catalog.manage");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  const documentId = clean(new URL(request.url).searchParams.get("document_id"));
  if (!documentId) return NextResponse.json({ error: "Thiếu văn bản cần bỏ gắn." }, { status: 400 });
  const { data: before } = await ctx.admin.from("document_publication_techniques").select("id").eq("technique_id", id).eq("document_publication_id", documentId).eq("organization_id", ctx.organizationId).maybeSingle();
  if (!before) return NextResponse.json({ error: "Văn bản chưa được gắn với kỹ thuật này." }, { status: 404 });
  const { error } = await ctx.admin.from("document_publication_techniques").delete().eq("id", before.id).eq("organization_id", ctx.organizationId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await techniqueAudit(ctx.admin, ctx.user.id, "document_publication_techniques", before.id, "TECHNIQUE_QTKT_UNLINK", { technique_id: id, document_id: documentId }, null, "Bỏ gắn văn bản QTKT/phác đồ khỏi kỹ thuật.");
  return NextResponse.json({ ok: true });
}
