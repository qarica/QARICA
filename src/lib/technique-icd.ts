// ICD chỉ định / chống chỉ định của một kỹ thuật, lấy từ bộ quy tắc ICD BHYT của bệnh viện (bảng bhyt_review_rules),
// cùng nguồn với Rà soát chi phí BHYT > Tra cứu nhanh. Khớp theo mã tương đương (item_code) hoặc tên dịch vụ (item_name_key).
// Chỉ đưa mã ICD và ghi chú chỉ định; không đưa căn cứ phác đồ/hướng dẫn chuyên môn vào danh mục kỹ thuật (quy tắc của chủ sở hữu).
export type TechniqueIcdRule = { icd: string; note: string | null; item: string | null };
export type TechniqueIcd = { allow: TechniqueIcdRule[]; deny: TechniqueIcdRule[] };
export type IcdRuleRow = { item_code: string | null; item_name: string | null; item_name_key: string | null; rule_type: string; icd_prefix: string | null; note: string | null };

const MAX_PER_TYPE = 40;

export function splitCodes(value: string | null | undefined): string[] {
  return String(value ?? "").split(/[;,\s]+/).map((s) => s.trim()).filter(Boolean);
}

/** Gom quy tắc theo kỹ thuật: mỗi kỹ thuật có danh sách mã tương đương và khóa tên; trả về ICD chỉ định / chống chỉ định đã bỏ trùng. */
export function groupTechniqueIcd(rows: IcdRuleRow[], codes: string[], nameKeys: string[]): TechniqueIcd {
  const codeSet = new Set(codes.map((c) => c.toLowerCase()));
  const keySet = new Set(nameKeys.filter(Boolean));
  const out: TechniqueIcd = { allow: [], deny: [] };
  const seen = new Set<string>();
  for (const r of rows) {
    const hit = (r.item_code && codeSet.has(String(r.item_code).toLowerCase())) || (r.item_name_key && keySet.has(r.item_name_key));
    if (!hit || !r.icd_prefix) continue;
    const type = r.rule_type === "DENY" ? "deny" : r.rule_type === "ALLOW" ? "allow" : null;
    if (!type) continue;
    const note = r.note ? String(r.note).replace(/\s+/g, " ").trim().slice(0, 160) || null : null;
    const k = `${type}|${r.icd_prefix}|${note ?? ""}`;
    if (seen.has(k)) continue;
    seen.add(k);
    if (out[type].length < MAX_PER_TYPE) out[type].push({ icd: String(r.icd_prefix), note, item: r.item_name ?? r.item_code ?? null });
  }
  return out;
}
