import type { createAdminClient } from "@/lib/supabase/admin";
import { CATALOG_SELECT, catalogToTenderItem } from "@/lib/bhyt-vtyt-catalog";
import { summarizeTender } from "@/lib/bhyt-vtyt-tender";
import { codeKey, type CompanionVtyt } from "@/lib/bhyt-pay-sheet";

type Admin = ReturnType<typeof createAdminClient>;

/** Các dạng mã kỹ thuật có thể gặp trong cột DVKT của danh mục thầu: có chấm, không chấm, có hậu tố _GT. */
export function dvktCodeVariants(code: string): string[] {
  const c = code.trim();
  if (!c) return [];
  const base = c.replace(/_GT$/i, "");
  const plain = base.replace(/\./g, "");
  return [...new Set([base, `${base}_GT`, plain, `${plain}_GT`])];
}

/** VTYT được thanh toán riêng khi làm kỹ thuật: danh mục thầu của bệnh viện ghi mã kỹ thuật đi kèm (cột DVKT). Chỉ đọc. */
export async function loadCompanionVtyt(admin: Admin, organizationId: string, targets: { key: string; codes: string[] }[], today: string): Promise<Map<string, CompanionVtyt[]>> {
  const out = new Map<string, CompanionVtyt[]>();
  const variants = [...new Set(targets.flatMap((t) => t.codes.flatMap(dvktCodeVariants)))];
  if (!variants.length) return out;
  const rows: any[] = [];
  for (let i = 0; i < variants.length; i += 80) {
    const { data, error } = await admin.from("bhyt_vtyt_catalog").select(CATALOG_SELECT).eq("organization_id", organizationId).overlaps("dvkt_codes", variants.slice(i, i + 80)).limit(1000);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as any[]));
  }
  const summaries = rows.map((r) => ({ s: summarizeTender(catalogToTenderItem(r), today), keys: new Set(((r.dvkt_codes ?? []) as string[]).map((c) => codeKey(String(c)))) }));
  for (const t of targets) {
    const want = new Set(t.codes.map(codeKey));
    const best = new Map<string, CompanionVtyt>();
    for (const { s, keys } of summaries) {
      if (![...want].some((k) => keys.has(k))) continue;
      const cur = best.get(s.code);
      // Một mã có nhiều giai đoạn thầu: ưu tiên giai đoạn còn hiệu lực, rồi giai đoạn kết thúc muộn nhất.
      const rank = (x: CompanionVtyt) => (x.status === "ACTIVE" ? 2 : x.status === "UPCOMING" ? 1 : 0);
      const cand: CompanionVtyt = { code: s.code, name: s.name, price_bh: s.price_bh ?? s.price, status: s.status, valid_to: s.valid_to, payment_rule: s.payment_rule };
      if (!cur || rank(cand) > rank(cur) || (rank(cand) === rank(cur) && String(cand.valid_to ?? "") > String(cur.valid_to ?? ""))) best.set(s.code, cand);
    }
    out.set(t.key, [...best.values()].sort((a, b) => (a.name ?? a.code).localeCompare(b.name ?? b.code, "vi")));
  }
  return out;
}
