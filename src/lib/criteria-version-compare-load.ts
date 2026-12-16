import { fetchAllPages } from "@/lib/paging";
import { buildVersionComparison, COMPARE_SETS, type CompareFlags, type CompareRow } from "@/lib/criteria-version-compare";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;
export type CompareData = { rows: CompareRow[]; departments: { id: string; name: string }[]; missing: string[]; error: string | null };

// Đọc qua client của người dùng (theo RLS). Mỗi bộ lấy phiên bản đã phát hành mới nhất.
export async function loadVersionComparison(supabase: Client): Promise<CompareData> {
  const codes = [COMPARE_SETS.v83, COMPARE_SETS.v20, COMPARE_SETS.tccs];
  const [{ data: versions, error: vErr }, { data: depts }] = await Promise.all([
    supabase.from("criteria_set_versions").select("id,version_no,status,criteria_sets!inner(code)").in("criteria_sets.code", codes).eq("status", "PUBLISHED").order("version_no", { ascending: false }),
    supabase.from("departments").select("id,name,short_name").eq("is_active", true).order("name"),
  ]);
  const departments = ((depts ?? []) as any[]).map((d) => ({ id: String(d.id), name: String(d.short_name || d.name) }));
  if (vErr) return { rows: [], departments, missing: [], error: vErr.message };
  const versionOf = new Map<string, string>();
  for (const v of (versions ?? []) as any[]) { const code = v.criteria_sets?.code; if (code && !versionOf.has(code)) versionOf.set(code, v.id); }
  const missing = codes.filter((c) => !versionOf.has(c));
  if (missing.length) return { rows: [], departments, missing, error: null };

  const criteria = (versionId: string) => fetchAllPages((from, to) => supabase.from("criteria_items").select("code,title,owner_department_id,sequence_no").eq("criteria_version_id", versionId).eq("item_type", "CRITERION").eq("is_active", true).order("sequence_no").range(from, to));
  const [c83, c20, cT, flags, links] = await Promise.all([
    criteria(versionOf.get(COMPARE_SETS.v83)!),
    criteria(versionOf.get(COMPARE_SETS.v20)!),
    criteria(versionOf.get(COMPARE_SETS.tccs)!),
    fetchAllPages((from, to) => supabase.from("criteria_items").select("standard_code,update_flag").eq("criteria_version_id", versionOf.get(COMPARE_SETS.v20)!).eq("item_type", "SUBITEM").not("update_flag", "is", null).range(from, to)),
    fetchAllPages((from, to) => supabase.from("criteria_crosswalk").select("source_set_code,source_item_code,target_set_code,target_item_code,confidence").eq("target_set_code", COMPARE_SETS.tccs).range(from, to)),
  ]);
  const err = [c83, c20, cT, flags, links].find((r) => r.error)?.error;
  if (err) return { rows: [], departments, missing: [], error: String(err.message || err) };

  const flags20 = new Map<string, CompareFlags>();
  for (const f of flags.data as any[]) {
    const key = String(f.standard_code || ""); if (!key) continue;
    const cur = flags20.get(key) ?? { updated: 0, pending: 0 };
    if (/PENDING/i.test(String(f.update_flag))) cur.pending++; else cur.updated++;
    flags20.set(key, cur);
  }
  const crit = (rows: any[]) => rows.map((r) => ({ code: String(r.code || ""), title: String(r.title || ""), ownerDepartmentId: r.owner_department_id ?? null, sequence: r.sequence_no ?? null })).filter((r) => r.code);
  const rows = buildVersionComparison({
    v83: crit(c83.data), v20: crit(c20.data), tccs: crit(cT.data), flags20,
    links: (links.data as any[]).map((l) => ({ sourceSet: String(l.source_set_code), sourceCode: String(l.source_item_code), targetSet: String(l.target_set_code), targetCode: String(l.target_item_code), confidence: String(l.confidence || "") })),
  });
  return { rows, departments, missing: [], error: null };
}
