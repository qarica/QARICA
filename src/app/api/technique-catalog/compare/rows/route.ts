import { NextResponse } from "next/server";
import { clean } from "@/lib/technique-catalog";
import { loadHisRecords, techniqueApiContext } from "@/lib/technique-catalog-server";
import { anesthesiaOf, hisKey, keyCodeForms, techniqueKey } from "@/lib/technique-his-lines";

const PAGE_SIZE = 50;
const ISSUES = ["on_portal", "not_portal", "no_shared", "no_price", "ready", "portal_no_price", "price_mismatch", "price_mismatch_gt", "price_mismatch_other", "portal_not_his"] as const;
const like = (value: string) => `%${value.replace(/[%_\\,()]/g, " ").trim()}%`;

// Phạm vi quản trị lâm sàng = kỹ thuật BYT đã phê duyệt: mỗi dòng là một kỹ thuật được duyệt kèm trạng thái đã có trên HIS, đã áp cổng BHYT
// và giá thanh toán BHYT theo Nghị quyết (không xét giá viện phí); chưa áp cổng thì kèm nguyên nhân. Lọc theo vấn đề cần xử lý (issue) và từ khóa, phân trang ở máy chủ. Dịch vụ HIS ngoài danh sách này không hiển thị.
export async function GET(request: Request) {
  const ctx = await techniqueApiContext("technique_catalog.view");
  if (!ctx.ok) return ctx.response;
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const issue = clean(sp.get("issue"));
  const q = clean(sp.get("q"));
  if (issue && !(ISSUES as readonly string[]).includes(issue)) return NextResponse.json({ error: "Bộ lọc không hợp lệ." }, { status: 400 });
  let query = ctx.admin.rpc("qlcl_technique_scope_rows_v1", { p_organization_id: ctx.organizationId }, { count: "exact" });
  if (issue === "on_portal") query = query.eq("on_portal", true);
  else if (issue === "not_portal") query = query.eq("on_portal", false);
  else if (issue === "no_shared" || issue === "no_price" || issue === "ready") query = query.eq("not_portal_reason", issue);
  else if (issue === "portal_no_price") query = query.eq("on_portal", true).eq("nq_price_count", 0);
  else if (issue === "price_mismatch") query = query.eq("price_mismatch", true);
  else if (issue === "price_mismatch_gt") query = query.eq("price_mismatch", true).eq("gt_possible", true);
  else if (issue === "price_mismatch_other") query = query.eq("price_mismatch", true).eq("gt_possible", false);
  else if (issue === "portal_not_his") query = query.eq("on_portal", true).eq("on_his", false);
  // Mọi dòng HIS (không chỉ dòng giá cao nhất đang hiện): để đếm số dòng HIS của từng kỹ thuật và tìm được theo mã/tên HIS của dòng bị ẩn.
  const his = await loadHisRecords(ctx.admin, ctx.organizationId);
  if (his.error) return NextResponse.json({ error: his.error }, { status: 400 });
  const perKey = new Map<string, { n: number; gt: number }>();
  for (const r of his.rows) {
    const k = hisKey(r);
    const c = perKey.get(k) ?? { n: 0, gt: 0 };
    c.n++; if (anesthesiaOf(r.ref_code).kind === "GT") c.gt++;
    perKey.set(k, c);
  }
  if (q) {
    const ql = q.toLowerCase();
    const hitKeys = new Set(his.rows.filter((r) => [r.code, r.name, r.ref_code].some((v) => String(v ?? "").toLowerCase().includes(ql))).map(hisKey));
    const forms = Array.from(hitKeys).flatMap(keyCodeForms).filter((f) => /^\d{1,2}\.\d{1,5}$/.test(f)).slice(0, 400);
    const byHis = forms.length ? `,code.in.(${forms.map((f) => `"${f}"`).join(",")})` : "";
    query = query.or(`code.ilike.${like(q)},name.ilike.${like(q)},equiv_code.ilike.${like(q)},his_code.ilike.${like(q)},his_name.ilike.${like(q)}${byHis}`);
  }
  const { data, error, count } = await query.order("code", { ascending: true }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const rows = ((data ?? []) as { code: string }[]).map((r) => {
    const c = perKey.get(techniqueKey(r.code));
    return { ...r, his_lines: c?.n ?? 0, his_gt_lines: c?.gt ?? 0 };
  });
  return NextResponse.json({ ok: true, rows, total: count ?? 0, page, pageSize: PAGE_SIZE });
}
