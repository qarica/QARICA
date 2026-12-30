import type { createAdminClient } from "@/lib/supabase/admin";
import { nameKey } from "@/lib/bhyt-review-engine";
import { groupTechniqueIcd, type IcdRuleRow, type TechniqueIcd } from "@/lib/technique-icd";

type Admin = ReturnType<typeof createAdminClient>;
export type IcdTarget = { key: string; codes: string[]; names: string[] };

// Lọc .in() theo lô nhỏ để địa chỉ gọi PostgREST không quá dài (tên dịch vụ tiếng Việt có thể dài).
async function inChunks(values: string[], run: (part: string[]) => PromiseLike<{ data: unknown }>, size = 60): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; i < values.length; i += size) { const { data } = await run(values.slice(i, i + size)); out.push(...((data ?? []) as any[])); }
  return out;
}

/** Đọc quy tắc ICD cho nhiều kỹ thuật trong một lượt (mã tương đương lấy thêm từ danh mục mã dùng chung theo mã PL1). */
export async function loadTechniqueIcd(admin: Admin, organizationId: string, targets: IcdTarget[], pl1ByKey?: Map<string, string>): Promise<Map<string, TechniqueIcd>> {
  const result = new Map<string, TechniqueIcd>();
  if (!targets.length) return result;
  const pl1 = [...new Set([...(pl1ByKey?.values() ?? [])].filter(Boolean))];
  // Mã tương đương + tên giá theo danh mục mã dùng chung (theo mã PL1).
  const sharedRows = await inChunks(pl1, (part) => admin.from("technique_shared_codes").select("pl1_code,ma_dich_vu,equiv_code,name_price,name_tt23").in("pl1_code", part).limit(3000));
  const extraOfPl1 = new Map<string, { codes: string[]; names: string[] }>();
  const add = (pl: string, code?: unknown, name?: unknown) => { const e = extraOfPl1.get(pl) ?? { codes: [], names: [] }; if (code && !e.codes.includes(String(code))) e.codes.push(String(code)); if (name && !e.names.includes(String(name))) e.names.push(String(name)); extraOfPl1.set(pl, e); };
  for (const r of sharedRows) { add(String(r.pl1_code), r.equiv_code, r.name_price); add(String(r.pl1_code), r.ma_dich_vu, r.name_tt23); }
  // Dòng HIS ánh xạ về kỹ thuật (theo mã PL1 hoặc mã tương đương): bộ máy rà soát khớp quy tắc ICD theo tên dịch vụ trên HIS/XML.
  const refCodes = [...new Set([...pl1, ...[...extraOfPl1.values()].flatMap((e) => e.codes), ...targets.flatMap((t) => t.codes)])];
  const hisRows0 = await inChunks(refCodes, (part) => admin.from("technique_source_records").select("code,name,ref_code").eq("organization_id", organizationId).eq("source", "HIS").in("ref_code", part).limit(5000));
  const hisOfRef = new Map<string, { code: string; name: string | null }[]>();
  for (const h of hisRows0) { const list = hisOfRef.get(String(h.ref_code)) ?? []; list.push({ code: String(h.code), name: h.name ?? null }); hisOfRef.set(String(h.ref_code), list); }
  const full = targets.map((t) => {
    const ex = extraOfPl1.get(pl1ByKey?.get(t.key) ?? "") ?? { codes: [], names: [] };
    const baseCodes = [...new Set([...t.codes, ...ex.codes, pl1ByKey?.get(t.key) ?? ""].filter(Boolean))];
    const hisRows = baseCodes.flatMap((c) => hisOfRef.get(c) ?? []);
    const codes = [...new Set([...baseCodes, ...hisRows.map((h) => h.code)])];
    const names = [...t.names, ...ex.names, ...hisRows.map((h) => h.name ?? "")];
    return { ...t, codes, keys: [...new Set(names.map((n) => nameKey(n)).filter(Boolean))] };
  });
  const allCodes = [...new Set(full.flatMap((t) => t.codes))];
  const allKeys = [...new Set(full.flatMap((t) => t.keys))];
  const cols = "item_code,item_name,item_name_key,rule_type,icd_prefix,note";
  const [byCode, byName] = await Promise.all([
    inChunks(allCodes, (part) => admin.from("bhyt_review_rules").select(cols).eq("organization_id", organizationId).in("item_code", part).limit(5000)),
    inChunks(allKeys, (part) => admin.from("bhyt_review_rules").select(cols).eq("organization_id", organizationId).in("item_name_key", part).limit(5000), 40),
  ]);
  const rows = [...(byCode as IcdRuleRow[]), ...(byName as IcdRuleRow[])];
  for (const t of full) result.set(t.key, groupTechniqueIcd(rows, t.codes, t.keys));
  return result;
}
