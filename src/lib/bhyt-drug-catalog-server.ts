import type { createAdminClient } from "@/lib/supabase/admin";
import { nameKey } from "@/lib/bhyt-review-engine";
import type { DrugLookupItem } from "@/lib/bhyt-pay-conditions";

type Admin = ReturnType<typeof createAdminClient>;
export type DrugIcdPattern = { icd: string; note: string | null };
export type DrugWithIcd = DrugLookupItem & { icd_allow: DrugIcdPattern[]; icd_deny: DrugIcdPattern[]; icd_items: string[] };

/**
 * Gắn quy tắc ICD (bộ quy tắc ICD của bệnh viện, bhyt_review_rules) cho các thuốc theo tên hoạt chất, tên thuốc, tên trên HIS.
 * Cùng nguồn với Rà soát chi phí BHYT > Quy tắc; chỉ đọc. Mỗi mẫu ICD chỉ hiện một lần cho một thuốc.
 */
export async function attachDrugIcd(admin: Admin, organizationId: string, drugs: DrugLookupItem[]): Promise<{ data: DrugWithIcd[]; error: string | null }> {
  const keysOf = (d: DrugLookupItem) => [...new Set([d.active, ...d.brands, ...d.his_names].map((n) => nameKey(n)).filter((k) => k.length >= 3))];
  const all = [...new Set(drugs.flatMap(keysOf))];
  const rows: any[] = [];
  for (let i = 0; i < all.length; i += 60) {
    const { data, error } = await admin.from("bhyt_review_rules").select("item_name,item_name_key,rule_type,icd_prefix,note").eq("organization_id", organizationId).in("item_name_key", all.slice(i, i + 60)).limit(5000);
    if (error) return { data: [], error: error.message };
    rows.push(...((data ?? []) as any[]));
  }
  const uniq = (list: any[]): DrugIcdPattern[] => { const seen = new Set<string>(); return list.filter((r) => { const k = String(r.icd_prefix); if (seen.has(k)) return false; seen.add(k); return true; }).map((r) => ({ icd: String(r.icd_prefix), note: r.note ?? null })); };
  return {
    error: null,
    data: drugs.map((d) => {
      const keys = new Set(keysOf(d));
      const own = rows.filter((r) => keys.has(String(r.item_name_key)));
      return { ...d, icd_allow: uniq(own.filter((r) => r.rule_type === "ALLOW")), icd_deny: uniq(own.filter((r) => r.rule_type === "DENY")), icd_items: [...new Set(own.map((r) => String(r.item_name)))] };
    }),
  };
}
