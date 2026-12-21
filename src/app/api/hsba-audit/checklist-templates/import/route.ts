import { NextResponse } from "next/server";
import { callerOrganizationId, requireApiPermission } from "@/lib/api-auth";
import { isInternalAuditType } from "@/lib/internal-audit-types";
import { validateImportCriteria } from "@/lib/hsba-checklist-import";
import { createAdminClient } from "@/lib/supabase/admin";
import { rpcErrorMessage } from "@/lib/rpc-compat";

export async function POST(request: Request) {
  const auth = await requireApiPermission("hsba_audit.manage");
  if (!auth.ok) return auth.response;
  const admin = createAdminClient();
  const { organizationId, error } = await callerOrganizationId(admin, auth.user.id);
  if (error || !organizationId) return NextResponse.json({error:"Tài khoản chưa gắn tổ chức."},{status:403});
  const body = await request.json().catch(()=>null);
  if (!body || !isInternalAuditType(body.audit_type)) return NextResponse.json({error:"Loại bảng kiểm không hợp lệ."},{status:400});
  const target = body.template_id;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if ((target != null && (typeof target !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target))) || (!target && (!name || name.length>200))) return NextResponse.json({error:"Mẫu đích hoặc tên mẫu không hợp lệ."},{status:400});
  let criteria;
  try { criteria=validateImportCriteria(body.criteria); }
  catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Tiêu chí không hợp lệ."},{status:400}); }
  const {data, error:rpcError} = await admin.rpc("qlcl_import_hsba_checklist_v1",{
    p_actor_user_id:auth.user.id,p_audit_type:body.audit_type,p_template_id:target||null,p_name:name,p_criteria:criteria
  });
  if (rpcError) return NextResponse.json({error:rpcErrorMessage(rpcError,"Không import được bảng kiểm.")},{status:409});
  if (!data?.ok || !data.id) return NextResponse.json({error:"Không xác nhận được kết quả import."},{status:500});
  return NextResponse.json(data);
}
