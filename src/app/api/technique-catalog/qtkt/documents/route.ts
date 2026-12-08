import { NextResponse } from "next/server";
import { QTKT_DOC_TYPES, clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Tìm văn bản đã phát hành (QTKT, phác đồ, hướng dẫn lâm sàng, điều dưỡng) để gắn với kỹ thuật. Chỉ đọc.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const q = clean(new URL(request.url).searchParams.get("q"));
  let query = ctx.admin.from("document_publications").select("id,title,document_code,version_label,document_type,review_date").eq("organization_id", ctx.organizationId).eq("stage", "PUBLISHED").in("document_type", QTKT_DOC_TYPES as unknown as string[]);
  if (q) {
    const needle = `%${q.replace(/[%_\\,()]/g, " ").trim()}%`;
    query = query.or(`title.ilike.${needle},document_code.ilike.${needle}`);
  }
  const { data, error } = await query.order("title").limit(30);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, documents: data ?? [] });
}
