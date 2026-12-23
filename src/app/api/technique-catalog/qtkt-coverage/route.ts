import { techniqueApiContext } from "@/lib/technique-catalog-server";

export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const page = Number(new URL(request.url).searchParams.get("page") ?? 1);
  const pageSize = 25;
  if (!Number.isInteger(page) || page < 1 || page > 100000)
    return Response.json({error:"Trang không hợp lệ."}, {status:400});
  const args = {p_organization_id:ctx.organizationId};
  const [summary, gaps] = await Promise.all([
    ctx.admin.rpc("qlcl_technique_qtkt_summary_v1", args),
    ctx.admin.rpc("qlcl_technique_qtkt_gaps_v1", {...args,p_limit:pageSize,p_offset:(page-1)*pageSize}),
  ]);
  const {approved, covered} = summary.data ?? {};
  const {rows, total} = gaps.data ?? {};
  if (summary.error || gaps.error || ![approved,covered,total].every(Number.isSafeInteger)
      || covered < 0 || covered > approved || total !== approved-covered || !Array.isArray(rows))
    return Response.json({error:"Chưa xác định được độ phủ QTKT. Vui lòng tải lại."},{status:503});
  return Response.json({approved,covered,total,gaps:rows,page,pageSize},{headers:{"Cache-Control":"private, no-store"}});
}
