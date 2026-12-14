// MỘT nguồn duy nhất phân loại MA_NHOM (mã nhóm chi phí, Phụ lục 3 QĐ 5937/QĐ-BYT; mã 19 bổ sung theo QĐ 3176/QĐ-BYT — xem docs/bhyt/xml-fields-3556.md).
// NGUỒN ĐỐI CHIẾU: bảng mã do Hướng dẫn triển khai FHIR cốt lõi Việt Nam (fhir.hl7.org.vn/core/CodeSystem/vn-bhyt-claim-cost-group-cs, v0.10.0)
// trích Phụ lục 3 QĐ 5937. Đây là NGUỒN THỨ CẤP: văn bản gốc của Bộ Y tế chưa được đối chiếu (host văn bản pháp luật bị chặn trong phiên làm việc)
// → mọi dòng để verified=false cho tới khi người có thẩm quyền đối chiếu bản gốc.
// Các mã KHÔNG có trong bảng nguồn (5, 6, 9, 11 và >19) → UNKNOWN: rule phụ thuộc không kết luận; không đoán theo từ khóa.
// Tổ chức có thể bổ sung/ghi đè qua tham số `table` của maNhomKind (cấu hình theo chuẩn của cơ sở).
export const MA_NHOM_KINDS = ["LAB", "IMAGING", "FUNCTIONAL", "EXAM", "BED", "DRUG", "BLOOD", "PROCEDURE", "SUPPLY", "TRANSPORT", "OTHER", "UNKNOWN"] as const;
export type MaNhomKind = (typeof MA_NHOM_KINDS)[number];
export const MA_NHOM_TABLE_VERSION = "hl7vn-core-0.10.0-pl3-qd5937";
const SRC = "PL3 QĐ 5937 qua HL7 VN Core FHIR 0.10.0 (nguồn thứ cấp, chưa đối chiếu bản gốc)";
const BASE_TABLE: Readonly<Record<string, { kind: MaNhomKind; verified: boolean; note: string }>> = {
  "1": { kind: "LAB", verified: false, note: `Xét nghiệm — ${SRC}` },
  "2": { kind: "IMAGING", verified: false, note: `Chẩn đoán hình ảnh — ${SRC}` },
  "3": { kind: "FUNCTIONAL", verified: false, note: `Thăm dò chức năng — ${SRC}` },
  "4": { kind: "DRUG", verified: false, note: `Thuốc — ${SRC}` },
  "7": { kind: "BLOOD", verified: false, note: `Máu — ${SRC}` },
  "8": { kind: "PROCEDURE", verified: false, note: `Phẫu thuật — ${SRC}` },
  "10": { kind: "SUPPLY", verified: false, note: `Vật tư y tế — ${SRC}` },
  "12": { kind: "TRANSPORT", verified: false, note: `Vận chuyển — ${SRC}` },
  "13": { kind: "EXAM", verified: false, note: `Khám bệnh — ${SRC}` },
  "14": { kind: "BED", verified: false, note: `Ngày giường bệnh ban ngày — ${SRC}` },
  "15": { kind: "BED", verified: false, note: `Ngày giường bệnh điều trị nội trú — ${SRC}` },
  "16": { kind: "BED", verified: false, note: `Ngày giường lưu — ${SRC}` },
  "17": { kind: "BLOOD", verified: false, note: `Chế phẩm máu — ${SRC}` },
  "18": { kind: "PROCEDURE", verified: false, note: `Thủ thuật — ${SRC}` },
  "19": { kind: "OTHER", verified: false, note: `Khác và còn lại (QĐ 3176) — ${SRC}` },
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
/** MA_NHOM 8 = "Phẫu thuật" (khác 18 = "Thủ thuật"): thủ thuật KHÔNG được coi là phẫu thuật. Mã trống/không có trong bảng → false (không đoán). */
export const isSurgeryGroup = (raw: unknown) => normMaNhom(raw) === "8" && maNhomKind(raw) === "PROCEDURE";
/** MA_NHOM 18 = "Thủ thuật". */
export const isMinorProcedureGroup = (raw: unknown) => normMaNhom(raw) === "18" && maNhomKind(raw) === "PROCEDURE";
export const isBloodGroup = (raw: unknown) => maNhomKind(raw) === "BLOOD";
export const isExamGroup = (raw: unknown) => maNhomKind(raw) === "EXAM";
export const isBedGroup = (raw: unknown) => maNhomKind(raw) === "BED";
/** Chắc chắn là dịch vụ (không phải thuốc/VTYT)? UNKNOWN → false: không được coi là dịch vụ. */
export const isSureService = isParaclinicalGroup;
