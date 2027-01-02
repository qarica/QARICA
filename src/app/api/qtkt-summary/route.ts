import { NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/api-auth";
import { qtktSearch } from "@/lib/technique-qtkt-summary";

// Tóm tắt quy trình kỹ thuật của Bộ Y tế (dữ liệu tĩnh trong mã nguồn, không đọc/ghi CSDL), dùng cho Chi tiết kỹ thuật
// (Danh mục kỹ thuật) và soạn Bảng kiểm quy trình kỹ thuật (Audit lâm sàng). ?code= mã DVKT hoặc ?q= tên quy trình.
export async function GET(request: Request) {
  let auth = await requireApiPermission("technique_catalog.view");
  if (!auth.ok) auth = await requireApiPermission("hsba_audit.view");
  if (!auth.ok) return auth.response;
  const sp = new URL(request.url).searchParams;
  const q = String(sp.get("code") || sp.get("q") || "").trim().slice(0, 80);
  return NextResponse.json({ ok: true, items: q.length >= 2 ? qtktSearch(q) : [] }, { headers: { "Cache-Control": "private, max-age=300" } });
}
