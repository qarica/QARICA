import writeXlsxFile from "write-excel-file/node";
import { NextResponse } from "next/server";
import { buildCompareSheet, filterRows, TAG_ORDER, type ChangeTag } from "@/lib/criteria-version-compare";
import { loadVersionComparison } from "@/lib/criteria-version-compare-load";
import { XLSX_MIME } from "@/lib/xlsx-rows";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// GET ?part=&tag=&department=&q=: xuất bảng so sánh 3 phiên bản, cùng bộ lọc với màn hình. Đọc theo RLS của người dùng.
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  const [{ data: canView }, { data: canManage }] = await Promise.all([
    supabase.rpc("has_permission", { p_permission_code: "criteria.view" }),
    supabase.rpc("has_permission", { p_permission_code: "criteria.manage" }),
  ]);
  if (!canView && !canManage) return NextResponse.json({ error: "Bạn chưa có quyền xem bộ tiêu chí." }, { status: 403 });
  const data = await loadVersionComparison(supabase);
  if (data.error) return NextResponse.json({ error: "Không đọc được dữ liệu so sánh." }, { status: 500 });
  if (data.missing.length) return NextResponse.json({ error: `Chưa có bản đã phát hành của bộ: ${data.missing.join(", ")}.` }, { status: 409 });
  const sp = new URL(request.url).searchParams;
  const tagRaw = sp.get("tag") || "";
  const tag = (TAG_ORDER as string[]).includes(tagRaw) ? (tagRaw as ChangeTag) : "";
  const rows = filterRows(data.rows, { part: sp.get("part") || "", tag, department: sp.get("department") || "", q: (sp.get("q") || "").slice(0, 200) });
  const names = new Map(data.departments.map((d) => [d.id, d.name]));
  const sheet = buildCompareSheet(rows, (id) => (id ? names.get(id) ?? "" : ""));
  const buffer = await writeXlsxFile([sheet as any]).toBuffer();
  return new Response(new Uint8Array(buffer), { headers: { "Content-Type": XLSX_MIME, "Content-Disposition": 'attachment; filename="so-sanh-phien-ban-bo-tieu-chi.xlsx"', "Cache-Control": "no-store" } });
}
