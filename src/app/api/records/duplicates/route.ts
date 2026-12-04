import { NextResponse } from "next/server";
import { requireApiContext } from "@/lib/api-auth";
import { canViewRecordType } from "@/lib/record-view-permissions";
import { rankDuplicates } from "@/lib/record-duplicates";

// Chỉ đọc: gợi ý hồ sơ cùng loại có thể trùng. Dùng client của người dùng (RLS giữ giới hạn tổ chức/phạm vi)
// và chỉ trả loại hồ sơ mà người dùng được xem (cùng bảng quyền với tìm kiếm). Không ghi gì, không chặn lưu.
const ALLOWED_TYPES = new Set(["INCIDENT", "CAPA", "FINDING", "RISK", "FMEA", "AUDIT", "IMPROVEMENT_PROJECT", "IMPROVEMENT_PROPOSAL", "SAFETY_ALERT", "DIRECTIVE", "REPORT"]);

export async function GET(request: Request) {
  const auth = await requireApiContext();
  if (!auth.ok) return auth.response;
  const { searchParams } = new URL(request.url);
  const type = String(searchParams.get("type") || "").toUpperCase();
  const title = String(searchParams.get("title") || "").slice(0, 300);
  const departmentId = String(searchParams.get("department_id") || "") || null;
  const dateIso = String(searchParams.get("date") || "").slice(0, 10) || null;
  if (!ALLOWED_TYPES.has(type)) return NextResponse.json({ error: "Loại hồ sơ không hỗ trợ." }, { status: 400 });
  if (!canViewRecordType(auth.context.user, type)) return NextResponse.json({ ok: true, matches: [] });
  if (title.trim().length < 6 && !departmentId) return NextResponse.json({ ok: true, matches: [] });

  const since = new Date(Date.now() - 45 * 86400000).toISOString();
  const { data, error } = await auth.supabase
    .from("records")
    .select("id,record_code,title,owner_department_id,created_at,lifecycle_status")
    .eq("record_type", type)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) return NextResponse.json({ error: "Không tải được gợi ý hồ sơ." }, { status: 500 });
  const matches = rankDuplicates((data ?? []) as any[], { title, departmentId, dateIso });
  return NextResponse.json({ ok: true, matches: matches.map((m) => ({ id: m.id, record_code: m.record_code, title: m.title, created_at: m.created_at, lifecycle_status: m.lifecycle_status, reasons: m.reasons })) });
}
