import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Tài khoản bị khoá khi đang mở phiên: huỷ phiên trên trình duyệt này rồi về
// màn hình đăng nhập kèm thông báo. Middleware đẩy người đã đăng nhập khỏi
// /login, nên phải xoá cookie phiên ở đây trước, nếu không sẽ bị vòng lặp.
export async function GET(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  const url = new URL("/login", request.url);
  url.searchParams.set("locked", "1");
  const response = NextResponse.redirect(url);
  // Phòng khi Auth từ chối lệnh đăng xuất (tài khoản đang bị ban): tự xoá cookie phiên Supabase.
  for (const cookie of request.headers.get("cookie")?.split(";") ?? []) {
    const name = cookie.split("=")[0]?.trim();
    if (name && name.startsWith("sb-")) response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
