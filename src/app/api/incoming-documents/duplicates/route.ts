import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { rankIncomingDuplicates } from "@/lib/incoming-document-duplicates";

// Chỉ đọc: gợi ý công văn đến có thể trùng. Cùng ranh giới với GET /api/incoming-documents:
// quyền incoming_documents.view và chỉ trong tổ chức của người gọi. Không ghi gì, không chặn lưu.
export async function GET(request: Request) {
  const auth = await requireApiPermission("incoming_documents.view");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const documentNo = String(searchParams.get("document_no") || "").slice(0, 120);
  const issuingAuthority = String(searchParams.get("issuing_authority") || "").slice(0, 200);
  const summary = String(searchParams.get("summary") || "").slice(0, 400);
  const dateIso = String(searchParams.get("date") || "").slice(0, 10) || null;
  if (documentNo.trim().length < 2 && summary.trim().length < 8) return NextResponse.json({ ok: true, matches: [] });

  const since = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
  const { data, error } = await admin
    .from("incoming_documents")
    .select("id,received_at,document_no,issuing_authority,summary")
    .eq("organization_id", organizationId)
    .gte("received_at", since)
    .order("received_at", { ascending: false })
    .limit(300);
  if (error) return NextResponse.json({ error: "Không tải được gợi ý công văn." }, { status: 500 });
  const matches = rankIncomingDuplicates((data ?? []) as any[], { documentNo, issuingAuthority, summary, dateIso });
  return NextResponse.json({ ok: true, matches });
}
