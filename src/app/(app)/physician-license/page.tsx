import { redirect } from "next/navigation";
import { requirePermission, requireUserContext } from "@/lib/auth";

// Liên kết cũ từ thông báo, bookmark và các module khác vẫn mở đúng luồng đăng ký.
export default async function PhysicianLicensePage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const { user } = await requireUserContext();
  requirePermission(user, "physician_license.view");
  const sp = await searchParams;
  const query = new URLSearchParams({ registration: "all" });
  if (sp.filter === "overdue" || sp.filter === "soon") query.set("filter", sp.filter);
  if (typeof sp.q === "string" && sp.q) query.set("q", sp.q.slice(0, 120));
  redirect(`/practitioner-credentials?${query.toString()}`);
}
