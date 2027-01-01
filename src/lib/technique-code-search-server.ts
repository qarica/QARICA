import type { createAdminClient } from "@/lib/supabase/admin";
import { equivToPl1 } from "@/lib/bhyt-review-engine";

type Admin = ReturnType<typeof createAdminClient>;

/** Mã PL1 (mã trong danh mục kỹ thuật) ứng với một mã người dùng gõ vào ô tìm: mã tương đương / mã dịch vụ giá
 *  (ví dụ 02.0085.1778 → 2.85), hoặc mã HIS của bệnh viện. Danh mục chỉ lưu mã PL1 nên tìm thẳng mã đầy đủ không ra. */
export async function pl1CodesForQuery(admin: Admin, organizationId: string, q: string): Promise<string[]> {
  const term = q.trim();
  // Chỉ xét chuỗi trông như mã: không có khoảng trắng và có chữ số hoặc dấu -, _, . (mã HIS như DO-ECG không có số).
  if (term.length < 3 || /\s/.test(term) || !/[\d._-]/.test(term)) return [];
  const needle = `%${term.replace(/[%_\\,()]/g, " ").trim()}%`;
  const [shared, his] = await Promise.all([
    admin.from("technique_shared_codes").select("pl1_code").or(`ma_dich_vu.ilike.${needle},equiv_code.ilike.${needle}`).limit(40),
    admin.from("technique_source_records").select("ref_code").eq("organization_id", organizationId).eq("source", "HIS").ilike("code", needle).limit(40),
  ]);
  const out = new Set<string>();
  for (const r of (shared.data ?? []) as any[]) if (r.pl1_code) out.add(String(r.pl1_code));
  // Mã HIS trỏ tới mã tương đương (DO-ECG → 02.0085.1778), không phải mã PL1: đổi tiếp sang PL1.
  const hisRefs = [...new Set(((his.data ?? []) as any[]).map((r) => String(r.ref_code ?? "")).filter(Boolean))];
  for (const ref of hisRefs) { out.add(ref); const p = equivToPl1(ref); if (p && /^\d{1,2}\.\d{1,4}\./.test(ref)) out.add(p); }
  if (hisRefs.length) {
    const { data: viaHis } = await admin.from("technique_shared_codes").select("pl1_code").in("ma_dich_vu", hisRefs).limit(40);
    for (const r of (viaHis ?? []) as any[]) if (r.pl1_code) out.add(String(r.pl1_code));
  }
  // Mã tương đương có dạng chương.số.xxxx: suy ra PL1 ngay cả khi bảng mã dùng chung chưa có dòng đó.
  if (/^\d{1,2}\.\d{1,4}\.\S+$/.test(term)) { const p = equivToPl1(term); if (p) out.add(p); }
  return [...out].slice(0, 40);
}
