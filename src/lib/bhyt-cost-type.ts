// Loại chi phí của một dòng (thuốc / dịch vụ kỹ thuật / vật tư y tế / khác), tự nhận ở cấp dòng khi nhập file.
// Thứ tự ưu tiên: (1) cột nhóm chi phí MA_NHOM nếu file có sẵn; (2) khớp mã với danh mục VTYT thầu (bhyt_vtyt_catalog) → vật tư y tế;
// (3) khớp mã với danh mục kỹ thuật của tổ chức → dịch vụ kỹ thuật; còn lại để trống (dùng "Loại chi phí" mặc định của lô).
export const COST_TYPES = ["DRUG", "TECHNIQUE", "SUPPLY", "OTHER"] as const;
export type CostType = (typeof COST_TYPES)[number];
export const COST_TYPE_LABEL: Record<CostType, string> = { DRUG: "Thuốc", TECHNIQUE: "Dịch vụ kỹ thuật", SUPPLY: "Vật tư y tế", OTHER: "Khác" };
const DRUG_GROUPS = new Set(["3", "5"]); const SUPPLY_GROUPS = new Set(["9", "10"]); const TECHNIQUE_GROUPS = new Set(["1", "2"]);
export type CostLookup = { supplyCodes: Set<string>; techniqueCodes: Set<string> };

export function classifyCostType(line: { group_code?: string | null; item_code: string | null | undefined }, lookup: CostLookup): CostType | null {
  const g = String(line.group_code ?? "").trim().replace(/^0+(?=\d)/, "");
  if (DRUG_GROUPS.has(g)) return "DRUG";
  if (SUPPLY_GROUPS.has(g)) return "SUPPLY";
  if (TECHNIQUE_GROUPS.has(g)) return "TECHNIQUE";
  const code = String(line.item_code ?? "").trim().toLowerCase();
  if (!code) return null;
  if (lookup.supplyCodes.has(code)) return "SUPPLY";
  if (lookup.techniqueCodes.has(code)) return "TECHNIQUE";
  return null;
}

/** Nạp sẵn các mã cần tra (theo lô nhỏ) từ danh mục VTYT thầu và danh mục kỹ thuật của tổ chức. */
export async function loadCostLookup(admin: any, organizationId: string, itemCodes: string[]): Promise<CostLookup> {
  const supplyCodes = new Set<string>(), techniqueCodes = new Set<string>();
  const uniq = [...new Set(itemCodes.map((c) => String(c ?? "").trim()).filter(Boolean))];
  for (let i = 0; i < uniq.length; i += 200) {
    const part = uniq.slice(i, i + 200);
    const [s, t] = await Promise.all([
      admin.from("bhyt_vtyt_catalog").select("ma_vat_tu").eq("organization_id", organizationId).in("ma_vat_tu", part),
      admin.from("technique_catalog_items").select("code").eq("organization_id", organizationId).eq("is_active", true).in("code", part),
    ]);
    for (const r of (s.data ?? []) as { ma_vat_tu: string }[]) supplyCodes.add(String(r.ma_vat_tu).toLowerCase());
    for (const r of (t.data ?? []) as { code: string }[]) techniqueCodes.add(String(r.code).toLowerCase());
  }
  return { supplyCodes, techniqueCodes };
}
