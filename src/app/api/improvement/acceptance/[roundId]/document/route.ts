import { DOC_KINDS, docFileName, docItems, renderDoc, wordDocument, type DocContext, type DocKind } from "@/lib/research-acceptance-docs";
import type { ItemRow } from "@/lib/research-acceptance";
import { acceptanceApiContext, bad, loadBundle } from "@/lib/research-acceptance-server";

// File Word (.doc) cho văn bản nghiệm thu:
// ?kind=score|minutes|decision&item=… một văn bản của một hồ sơ; ?kind=all&item=… trọn bộ (bảng điểm, biên bản, quyết định) của một hồ sơ;
// ?kind=score|minutes|decision (có thể kèm &council=…) mọi hồ sơ đã phân bổ, mỗi hồ sơ một trang.
export async function GET(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const ctx = await acceptanceApiContext("projects.view");
  if (!ctx.ok) return ctx.response;
  const { roundId } = await params;
  const bundle = await loadBundle(ctx, roundId);
  if (!bundle) return bad("Không tìm thấy đợt nghiệm thu.", 404);
  const sp = new URL(request.url).searchParams;
  const kindRaw = sp.get("kind") || "";
  const itemId = sp.get("item");
  const councilId = sp.get("council");
  if (kindRaw !== "all" && !(DOC_KINDS as readonly string[]).includes(kindRaw)) return bad("Loại văn bản không hợp lệ.");
  if (kindRaw === "all" && !itemId) return bad("Chọn hồ sơ để tải trọn bộ.");
  const [{ data: deps }, { data: org }] = await Promise.all([
    ctx.admin.from("departments").select("id,name").eq("organization_id", ctx.organizationId),
    ctx.admin.from("organizations").select("name").eq("id", ctx.organizationId).maybeSingle(),
  ]);
  const depName = new Map(((deps ?? []) as any[]).map((d) => [d.id, d.name]));
  const items = bundle.items as ItemRow[];
  let targets: ItemRow[];
  if (itemId) {
    const it = items.find((x) => x.id === itemId);
    if (!it) return bad("Không tìm thấy hồ sơ.", 404);
    if (!it.council_id) return bad("Hồ sơ chưa được phân bổ hội đồng.");
    targets = [it];
  } else {
    targets = docItems(items, bundle.councils as any, councilId);
    if (!targets.length) return bad("Chưa có hồ sơ nào được phân bổ hội đồng.");
  }
  const kinds: DocKind[] = kindRaw === "all" ? ["score", "minutes", "decision"] : [kindRaw as DocKind];
  const sections = targets.flatMap((it) => {
    const dc: DocContext = {
      round: bundle.round, orgName: (org as any)?.name ?? "", item: it,
      council: (bundle.councils as any[]).find((c) => c.id === it.council_id) ?? null,
      members: bundle.members, scores: bundle.scores,
      deptName: it.department_id ? depName.get(it.department_id) ?? "" : it.department_text ?? "",
    };
    return kinds.map((k) => renderDoc(k, dc));
  });
  const name = docFileName(kindRaw as DocKind | "all", targets.length === 1 ? targets[0].reg_code : null, bundle.round.work_year);
  return new Response(wordDocument(name, sections), { headers: { "Content-Type": "application/msword; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}
