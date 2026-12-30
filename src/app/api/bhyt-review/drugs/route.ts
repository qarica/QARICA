import { NextResponse } from "next/server";
import { clean } from "@/lib/bhyt-review";
import { bhytApiContext } from "@/lib/bhyt-review-server";
import { drugCatalogList } from "@/lib/bhyt-pay-conditions";
import { attachDrugIcd } from "@/lib/bhyt-drug-catalog-server";

const PAGE_SIZE = 30;

// Danh mục thuốc của cơ sở, CHỈ ĐỌC (bhyt_review.view): gộp theo hoạt chất, mỗi thuốc kèm ghi chú điều kiện thanh toán của
// danh mục thuốc BHYT (TT 20/2022 Phụ lục I, thuốc YHCT) và mẫu ICD trong bộ quy tắc của bệnh viện. Lọc "cond=1": chỉ thuốc có ghi chú.
export async function GET(request: Request) {
  const ctx = await bhytApiContext("bhyt_review.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const q = clean(sp.get("q")).slice(0, 80);
  const onlyCond = sp.get("cond") === "1";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const { data, error } = await ctx.admin.from("bhyt_reference_items").select("code,name,attrs").eq("organization_id", ctx.organizationId).eq("kind", "DRUG_CATALOG").limit(5000);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const all = drugCatalogList((data ?? []) as any[], q);
  const withCond = all.filter((d) => d.star || d.routes.some((r) => r.hits.length));
  const list = onlyCond ? withCond : all;
  const pageItems = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const icd = await attachDrugIcd(ctx.admin, ctx.organizationId, pageItems);
  if (icd.error) return NextResponse.json({ error: icd.error }, { status: 400 });
  return NextResponse.json({ ok: true, items: icd.data, total: list.length, total_all: all.length, total_with_condition: withCond.length, rows: (data ?? []).length, page, pageSize: PAGE_SIZE });
}
