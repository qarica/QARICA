import { ICD10_VN_2020_LEGACY, ICD10_VN_2026_ACTIVE, ICD10_VN_2026_CANCELLED, ICD10_VN_2026_FLAG_DISCOURAGED_PRIMARY, ICD10_VN_2026_FLAG_FEMALE_ONLY, ICD10_VN_2026_FLAG_MALE_ONLY, ICD10_VN_2026_FLAG_MORTALITY_ONLY, ICD10_VN_2026_FLAG_NOT_PRIMARY, ICD10_VN_2026_FLAG_SUPERSEDED_BY_MORE_SPECIFIC } from "./bhyt-icd10-vn-data";

/**
 * Danh mục ICD-10 áp dụng tại Việt Nam theo thời kỳ (TT 06/2026/TT-BYT).
 *  - Điều 5: hiệu lực từ 01/07/2026.
 *  - Điều 6 khoản 2: người bệnh vào trước 01/07/2026 mà KẾT THÚC lượt KCB trong hoặc sau ngày 01/07/2026 → dùng mã theo TT 06/2026 (tức xét theo NGÀY KẾT THÚC lượt KCB, không theo ngày vào).
 *  - Điều 6 khoản 3: mã đã ghi trong hồ sơ bệnh án theo văn bản cũ vẫn có giá trị pháp lý → KHÔNG áp dụng hồi tố cho lượt kết thúc trước 01/07/2026.
 * Chỉ dùng để nâng độ chính xác của bộ quy tắc hiện có; không phải phân hệ ICD độc lập.
 */
export const ICD_EDITION_CUTOVER = "2026-07-01";
export type IcdEdition = "2026" | "2020";

/** Ngày kết thúc lượt KCB (YYYY-MM-DD) → danh mục áp dụng; không biết ngày kết thúc → null (không suy diễn). */
export const icdEditionForVisitEnd = (endDay: string | null | undefined): IcdEdition | null => {
  const d = (endDay ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return d >= ICD_EDITION_CUTOVER ? "2026" : "2020";
};

const S = (s: string) => new Set(s.split(" ").filter(Boolean));
let cache: { a26: Set<string>; can26: Set<string>; l20: Set<string>; np: Set<string>; dp: Set<string>; sup: Set<string>; mo: Set<string>; fe: Set<string>; ma: Set<string> } | null = null;
const C = () => (cache ??= { a26: S(ICD10_VN_2026_ACTIVE), can26: S(ICD10_VN_2026_CANCELLED), l20: S(ICD10_VN_2020_LEGACY), np: S(ICD10_VN_2026_FLAG_NOT_PRIMARY), dp: S(ICD10_VN_2026_FLAG_DISCOURAGED_PRIMARY), sup: S(ICD10_VN_2026_FLAG_SUPERSEDED_BY_MORE_SPECIFIC), mo: S(ICD10_VN_2026_FLAG_MORTALITY_ONLY), fe: S(ICD10_VN_2026_FLAG_FEMALE_ONLY), ma: S(ICD10_VN_2026_FLAG_MALE_ONLY) });

/** Chuẩn hóa mã ICD trong file (A000 → A00.0; bỏ †/*; viết hoa). */
export const normalizeIcd = (code: string): string => code.trim().toUpperCase().replace(/[†*]/g, "").replace(/^([A-Z]\d{2})(\d+)$/, "$1.$2");

export const icdCodesOf = (edition: IcdEdition): ReadonlySet<string> => (edition === "2026" ? C().a26 : C().l20);

/** Mã có trong danh mục của thời kỳ (đúng mã đã chuẩn hóa; mã 3/4/5 ký tự đều là mã riêng trong danh mục). */
export const isIcdInEdition = (code: string, edition: IcdEdition): boolean => icdCodesOf(edition).has(normalizeIcd(code));
/** Mã đã bị huỷ trong danh mục 2026 (Điều 6 khoản 1: cơ sở chọn mã thay thế phù hợp nhất). */
export const isIcdCancelled2026 = (code: string): boolean => C().can26.has(normalizeIcd(code));

export type IcdUsageFlags = { notPrimary: boolean; discouragedPrimary: boolean; supersededBySpecific: boolean; mortalityOnly: boolean; femaleOnly: boolean; maleOnly: boolean };
/** Cờ sử dụng (cột 24–29 Phụ lục TT 06/2026); chỉ có cho danh mục 2026. */
export const icdFlags2026 = (code: string): IcdUsageFlags => { const k = normalizeIcd(code), c = C(); return { notPrimary: c.np.has(k), discouragedPrimary: c.dp.has(k), supersededBySpecific: c.sup.has(k), mortalityOnly: c.mo.has(k), femaleOnly: c.fe.has(k), maleOnly: c.ma.has(k) }; };
