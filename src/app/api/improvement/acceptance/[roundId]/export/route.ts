import writeXlsxFile from "write-excel-file/node";
import { acceptanceExcelFileName, buildAppendixSheet, buildChecklistSheet, buildScheduleSheet, dmy, type ItemRow } from "@/lib/research-acceptance";
import { acceptanceApiContext, bad, loadBundle } from "@/lib/research-acceptance-server";
import { buildScoreSheet, membersLine } from "@/lib/research-acceptance-scoring";
import { XLSX_MIME } from "@/lib/xlsx-rows";

export const runtime = "nodejs";

// Xuất Excel đợt nghiệm thu: Phụ lục tổng hợp (?eligible=1 chỉ lấy hồ sơ đủ điều kiện), Lịch báo cáo, Chi tiết phiếu kiểm tra, Tổng hợp điểm.
export async function GET(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const ctx = await acceptanceApiContext("projects.view");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const bundle = await loadBundle(ctx, roundId);
  if (!bundle) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const eligibleOnly = new URL(request.url).searchParams.get("eligible") === "1";
  const { data: deps } = await ctx.admin.from("departments").select("id,name").eq("organization_id", ctx.organizationId);
  const depName = new Map(((deps ?? []) as any[]).map((d) => [d.id, d.name]));
  const councilName = new Map(bundle.councils.map((c: any) => [c.id, c.name]));
  const deptName = (it: ItemRow) => (it.department_id ? depName.get(it.department_id) ?? "" : it.department_text ?? "");
  const items = bundle.items as ItemRow[];
  const r = bundle.round;
  const caption = `(Tổng hợp kết quả kiểm duyệt hồ sơ${r.screening_cutoff_date ? ` tính đến ngày ${dmy(r.screening_cutoff_date)}` : ""} - ${eligibleOnly ? "chỉ hồ sơ đủ điều kiện" : "tất cả hồ sơ"})`;
  const sheets = [
    buildAppendixSheet({ roundTitle: r.title, caption, items: eligibleOnly ? items.filter((it) => it.conclusion === "ELIGIBLE") : items, deptName, councilName: (id) => (id ? councilName.get(id) ?? "" : "") }),
    buildScheduleSheet({ councils: bundle.councils as any, items, deptName, sessionLabel: r.session_date ? `NGÀY ${dmy(r.session_date)}` : "", councilLine: (c) => membersLine(bundle.members, c.id) }),
    buildChecklistSheet({ criteria: r.criteria, items, deptName }),
    buildScoreSheet({ items, councils: bundle.councils as any, members: bundle.members, scores: bundle.scores, forms: r.score_forms, deptName }),
  ];
  const buffer = await writeXlsxFile(sheets as any).toBuffer();
  return new Response(new Uint8Array(buffer), { headers: { "Content-Type": XLSX_MIME, "Content-Disposition": `attachment; filename="${acceptanceExcelFileName(r.work_year)}"`, "Cache-Control": "no-store" } });
}
