import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { techniqueApiContext } from "@/lib/technique-catalog-server";

// Kiểm tra các kỹ thuật có nằm trong phạm vi hành nghề của bác sĩ không (IN_SCOPE / OUT_OF_SCOPE / NO_DATA / NO_SCOPE_CONFIG). Chỉ cảnh báo, không chặn.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const credentialId = clean(sp.get("credential_id"));
  const ids = clean(sp.get("technique_ids")).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 500);
  if (!credentialId || !ids.length) return NextResponse.json({ ok: true, statuses: {} });
  const { data, error } = await ctx.admin.rpc("qlcl_practice_scope_check_v1", { p_organization_id: ctx.organizationId, p_credential_id: credentialId, p_technique_ids: ids });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, statuses: Object.fromEntries(((data ?? []) as { technique_id: string; status: string }[]).map((r) => [r.technique_id, r.status])) });
}
