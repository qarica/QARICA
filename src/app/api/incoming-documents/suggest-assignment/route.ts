import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { suggestIncomingAssignment } from "@/lib/incoming-document-assignment";

// Chỉ đọc: gợi ý khoa/hạn theo lịch sử cùng cơ quan ban hành. Cùng ranh giới với GET /api/incoming-documents
// (quyền incoming_documents.view, chỉ trong tổ chức của người gọi). Không ghi gì.
export async function GET(request: Request) {
  const auth = await requireApiPermission("incoming_documents.view");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { organizationId, error: callerError } = await callerOrganizationId(admin, auth.user.id);
  if (callerError) return NextResponse.json({ error: callerError.message }, { status: 400 });
  if (!organizationId) return NextResponse.json({ error: "Tài khoản chưa gắn tổ chức." }, { status: 400 });
  const issuingAuthority = String(new URL(request.url).searchParams.get("issuing_authority") || "").slice(0, 200);
  if (issuingAuthority.trim().length < 2) return NextResponse.json({ ok: true, suggestion: null });
  const { data, error } = await admin
    .from("incoming_documents")
    .select("received_at,issuing_authority,department_id,due_date")
    .eq("organization_id", organizationId)
    .ilike("issuing_authority", issuingAuthority.trim().replace(/[%_]/g, ""))
    .order("received_at", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ error: "Không tải được gợi ý phân công." }, { status: 500 });
  return NextResponse.json({ ok: true, suggestion: suggestIncomingAssignment((data ?? []) as any[], issuingAuthority) });
}
