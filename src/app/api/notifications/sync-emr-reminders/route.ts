import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { syncEmrGatePendingForUser, syncEmrRemindersForUser } from "@/lib/notification-sync";

export async function POST() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  const admin = createAdminClient();
  const result = await syncEmrRemindersForUser(admin, auth.user.id);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  // Nhắc Go-live gate đã hoàn thành nhưng chưa PASS (chỉ người có emr.manage mới nhận); lỗi ở đây không làm hỏng nhắc hạn.
  const gate = await syncEmrGatePendingForUser(admin, auth.user.id);
  const gateCreated = "created" in gate ? gate.created || 0 : 0;

  return NextResponse.json({ ok: true, ...result, created: (("created" in result && result.created) || 0) + gateCreated });
}
