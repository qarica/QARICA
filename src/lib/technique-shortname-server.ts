import type { createAdminClient } from "@/lib/supabase/admin";
import { equivToPl1 } from "@/lib/bhyt-review-engine";
import { fetchAllRows } from "@/lib/bhyt-async";
import { familyKey, parseShortName, rankShortName, variantTraits } from "@/lib/technique-shortname";

type Admin = ReturnType<typeof createAdminClient>;
type PoolRow = { code: string; name: string; via: string | null };
type Pool = { at: number; rows: PoolRow[]; byFamily: Map<string, { code: string; name: string }[]>; nameOf: Map<string, string> };

// Danh mục kỹ thuật của bệnh viện và tên dịch vụ trên HIS (thường viết tắt như tường trình) đổi đến mã PL1.
// Giữ trong bộ nhớ 10 phút cho mỗi tổ chức để mỗi lần gõ không phải đọc lại cả danh mục.
const cache = new Map<string, Pool>();
const TTL = 10 * 60 * 1000;

async function loadPool(admin: Admin, org: string): Promise<Pool> {
  const hit = cache.get(org);
  if (hit && Date.now() - hit.at < TTL) return hit;
  const [cat, his] = await Promise.all([
    fetchAllRows<any>("danh mục kỹ thuật", (x, y) => admin.from("technique_catalog_items").select("code,name").eq("organization_id", org).eq("is_active", true).order("code").range(x, y)),
    fetchAllRows<any>("dịch vụ HIS", (x, y) => admin.from("technique_source_records").select("name,ref_code").eq("organization_id", org).eq("source", "HIS").order("code").range(x, y)),
  ]);
  const nameOf = new Map<string, string>();
  const rows: PoolRow[] = [];
  const byFamily = new Map<string, { code: string; name: string }[]>();
  for (const r of cat) {
    const code = String(r.code ?? ""), name = String(r.name ?? "");
    if (!code || !name) continue;
    nameOf.set(code, name);
    rows.push({ code, name, via: null });
    const k = familyKey(name);
    if (k) { const list = byFamily.get(k) ?? []; if (!list.some((x) => x.code === code)) list.push({ code, name }); byFamily.set(k, list); }
  }
  for (const r of his) {
    const pl1 = equivToPl1(String(r.ref_code ?? ""));
    const name = String(r.name ?? "");
    if (pl1 && name && nameOf.has(pl1)) rows.push({ code: pl1, name, via: name });
  }
  const pool = { at: Date.now(), rows, byFamily, nameOf };
  cache.set(org, pool);
  return pool;
}

/** Mã PL1 khớp tên vắn tắt (so cả tên trong danh mục và tên dịch vụ trên HIS). Rỗng khi câu tìm là một mã. */
export async function shortNamePl1Codes(admin: Admin, org: string, q: string, limit = 12): Promise<{ code: string; via: string | null }[]> {
  const term = q.trim();
  if (term.length < 3 || !/\s/.test(term) && /[\d._-]/.test(term)) return [];
  if (!parseShortName(term).core.length || term.split(/\s+/).length < 2) return [];
  const pool = await loadPool(admin, org);
  return rankShortName(term, pool.rows, limit).map((r) => ({ code: r.code, via: r.via }));
}

export type TechniqueVariant = { code: string; name: string; traits: string[] };
/** DVKT cùng "họ" (cùng việc làm, khác cách làm hoặc mức độ) để người nhập tính tiền thấy ngay chỗ dễ nhầm. */
export async function techniqueVariants(admin: Admin, org: string, items: { code: string; name: string }[]): Promise<Map<string, TechniqueVariant[]>> {
  const out = new Map<string, TechniqueVariant[]>();
  if (!items.length) return out;
  const pool = await loadPool(admin, org);
  for (const it of items) {
    const k = familyKey(it.name);
    const sibs = (k ? pool.byFamily.get(k) ?? [] : []).filter((s) => s.code !== it.code).slice(0, 6);
    out.set(it.code, withOpenMark([{ code: it.code, name: it.name }, ...sibs]).slice(1));
  }
  return out;
}

/** Điểm nhận biết của từng DVKT trong một họ; họ có bản nội soi thì bản không ghi cách làm được đánh dấu "Không nội soi". */
export function withOpenMark(list: { code: string; name: string }[]): TechniqueVariant[] {
  const rows = list.map((s) => ({ code: s.code, name: s.name, traits: variantTraits(s.name, s.code) }));
  const anyEndo = rows.some((r) => r.traits.some((t) => t.startsWith("Nội soi")));
  if (anyEndo) for (const r of rows) if (!r.traits.some((t) => t.startsWith("Nội soi") || t === "Mổ mở")) r.traits.unshift("Không nội soi");
  return rows;
}
