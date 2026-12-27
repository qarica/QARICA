import { NextResponse } from "next/server";
import { bhytApiContext } from "@/lib/bhyt-review-server";

// Mở file PDF của văn bản đã nhập: trả link ký 10 phút (bhyt_review.view).
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Thiếu mã văn bản." }, { status: 400 });
  const { data, error } = await ctx.admin.from("byt_guideline_doc_updates").select("file_bucket,file_path").eq("organization_id", ctx.organizationId).eq("id", id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!data?.file_path || !data.file_bucket) return NextResponse.json({ error: "Văn bản không có file." }, { status: 404 });
  const { data: signed, error: sErr } = await ctx.admin.storage.from(data.file_bucket).createSignedUrl(data.file_path, 600);
  if (sErr || !signed) return NextResponse.json({ error: sErr?.message ?? "Không mở được file." }, { status: 400 });
  return NextResponse.redirect(signed.signedUrl);
}
