import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { loadHisImportState, loadHisRecords, techniqueApiContext } from "@/lib/technique-catalog-server";
import { anesthesiaOf, describeHisLines, hisKey, techniqueKey } from "@/lib/technique-his-lines";

// Mọi dòng HIS của một kỹ thuật TT23 (màn đối chiếu chỉ hiện dòng giá cao nhất): mã HIS, mã tương đương, gây mê hay gây tê (_GT),
// giá BHYT so với giá NQ, giá viện phí, khoa, và dấu cho dòng chỉ có trên QARICA hoặc đã sửa trên QARICA sau lần nhập HIS gần nhất.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const code = clean(new URL(request.url).searchParams.get("code"));
  if (!code) return NextResponse.json({ error: "Thiếu mã kỹ thuật." }, { status: 400 });
  const key = techniqueKey(code);
  const his = await loadHisRecords(ctx.admin, ctx.organizationId);
  if (his.error) return NextResponse.json({ error: his.error }, { status: 400 });
  const lines = his.rows.filter((r) => hisKey(r) === key);
  const bases = Array.from(new Set(lines.map((l) => anesthesiaOf(l.ref_code).base).filter((b): b is string => !!b)));
  const [nq, refs, state] = await Promise.all([
    bases.length ? ctx.admin.from("technique_source_records").select("code,price_bhyt").eq("organization_id", ctx.organizationId).eq("source", "NQ_PRICE").in("code", bases) : Promise.resolve({ data: [], error: null }),
    bases.length ? ctx.admin.from("bhyt_reference_items").select("kind,code").eq("organization_id", ctx.organizationId).in("kind", ["ANESTHESIA_GT_TWIN", "NO_ANESTHESIA_PRICE"]).in("code", bases) : Promise.resolve({ data: [], error: null }),
    loadHisImportState(ctx.admin, ctx.organizationId),
  ]);
  if (nq.error || refs.error) return NextResponse.json({ error: (nq.error ?? refs.error)!.message }, { status: 400 });
  const nqPrice = new Map<string, number>();
  for (const r of (nq.data ?? []) as { code: string; price_bhyt: number | null }[]) if (Number(r.price_bhyt) > 0) nqPrice.set(r.code.toLowerCase(), Number(r.price_bhyt));
  const gtTwin = new Set<string>(), noGt = new Set<string>();
  for (const r of (refs.data ?? []) as { kind: string; code: string }[]) (r.kind === "NO_ANESTHESIA_PRICE" ? noGt : gtTwin).add(r.code.toLowerCase());
  const views = describeHisLines(lines, { nqPrice, gtTwin, noGt, lastImportAt: state.lastImportAt, keptCodes: state.keptCodes });
  return NextResponse.json({ ok: true, lines: views, lastImportAt: state.lastImportAt });
}
