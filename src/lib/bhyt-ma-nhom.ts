// MỘT nguồn duy nhất phân loại MA_NHOM (mã nhóm chi phí, Phụ lục 3 chuẩn dữ liệu đầu ra QĐ 130/4750/3176/3556).
// Trước đây mỗi module tự giữ một tập mã mâu thuẫn nhau (mã 3 vừa là "thuốc" vừa là "thăm dò chức năng"; mã 9 vừa là VTYT, vừa PTTT, vừa chăm sóc).
// NGUYÊN TẮC: chỉ phân loại mã có căn cứ; mã chưa xác minh → UNKNOWN (rule phụ thuộc phải không kết luận), tuyệt đối không đoán theo từ khóa.
// Bảng đầy đủ của Phụ lục 3 chưa tra cứu được từ nguồn gốc trong phiên này → chỉ nạp 3 mã cận lâm sàng đã được ghi chú nguồn trong code cũ
// (bhyt-data-quality: "Phụ lục 3 QĐ 5937: 1 xét nghiệm, 2 chẩn đoán hình ảnh, 3 thăm dò chức năng"). Các mã còn lại bổ sung khi có bản gốc (đổi MA_NHOM_TABLE, tăng version).
export const MA_NHOM_KINDS = ["LAB", "IMAGING", "FUNCTIONAL", "EXAM", "BED", "DRUG", "BLOOD", "PROCEDURE", "SUPPLY", "TRANSPORT", "OTHER", "UNKNOWN"] as const;
export type MaNhomKind = (typeof MA_NHOM_KINDS)[number];
export const MA_NHOM_TABLE_VERSION = "partial-2026-12";
const BASE_TABLE: Readonly<Record<string, { kind: MaNhomKind; verified: boolean; note: string }>> = {
  "1": { kind: "LAB", verified: false, note: "Xét nghiệm — nguồn: chú thích code cũ (PL3 QĐ 5937), chưa đối chiếu bản gốc" },
  "2": { kind: "IMAGING", verified: false, note: "Chẩn đoán hình ảnh — như trên" },
  "3": { kind: "FUNCTIONAL", verified: false, note: "Thăm dò chức năng — như trên" },
};
let active: Readonly<Record<string, { kind: MaNhomKind; verified?: boolean; note?: string }>> = BASE_TABLE;
/** Bảng đang áp dụng (mặc định = bảng đã có căn cứ). */
export const MA_NHOM_TABLE = new Proxy({} as Record<string, { kind: MaNhomKind; verified?: boolean; note?: string }>, { get: (_, k) => active[k as string], has: (_, k) => k in active, ownKeys: () => Reflect.ownKeys(active), getOwnPropertyDescriptor: (_, k) => (k in active ? { enumerable: true, configurable: true, value: active[k as string] } : undefined) });
/** CHỈ dùng trong test để kiểm logic rule độc lập với bảng mã; truyền null để khôi phục. */
export function __setMaNhomTableForTest(t: Record<string, { kind: MaNhomKind }> | null) { active = t ?? BASE_TABLE; }
export const normMaNhom = (raw: unknown): string => String(raw ?? "").trim().replace(/\.0+$/, "").replace(/^0+(?=\d)/, "");
/** Loại chi phí theo MA_NHOM; mã trống/không có trong bảng → UNKNOWN. `table` cho phép cấu hình theo chuẩn/tổ chức. */
export function maNhomKind(raw: unknown, table?: Readonly<Record<string, { kind: MaNhomKind }>>): MaNhomKind {
  const t = table ?? active; const g = normMaNhom(raw);
  return g && Object.prototype.hasOwnProperty.call(t, g) ? t[g].kind : "UNKNOWN";
}
export const isParaclinicalGroup = (raw: unknown) => { const k = maNhomKind(raw); return k === "LAB" || k === "IMAGING" || k === "FUNCTIONAL"; };
export const isDrugGroup = (raw: unknown) => maNhomKind(raw) === "DRUG";
export const isSupplyGroup = (raw: unknown) => maNhomKind(raw) === "SUPPLY";
export const isProcedureGroup = (raw: unknown) => maNhomKind(raw) === "PROCEDURE";
export const isBedGroup = (raw: unknown) => maNhomKind(raw) === "BED";
/** Chắc chắn là dịch vụ (không phải thuốc/VTYT)? UNKNOWN → false: không được coi là dịch vụ. */
export const isSureService = isParaclinicalGroup;
