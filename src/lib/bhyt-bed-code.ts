/**
 * MA_GIUONG (mã giường) — MỘT nơi phân tích định dạng cho mọi quy tắc giường.
 * Căn cứ (đã đọc văn bản gốc, bảng chuẩn dữ liệu đầu ra QĐ 3556/QĐ-BYT ngày 18/11/2026, Bảng 3 – trường 32 MA_GIUONG):
 *  - Chuẩn cũ (QĐ 4750/3176): 04 ký tự = H (kế hoạch) | T (kê thêm) | C (tự chọn) | K (băng ca, giường gấp…) + số giường 001…; nhiều giường cách nhau ";".
 *  - Chuẩn QĐ 3556: "X.Y.ZZZ": X = H (giường theo giấy phép hoạt động) | T (kê thêm); Y = 1 hồi sức tích cực | 2 hồi sức cấp cứu | 3 dịch vụ theo yêu cầu | 4 còn lại;
 *    ZZZ = số thứ tự trong khoa. Khoa quá tải dùng giường khoa khác: "X.Y.ZZZ.MAKHOA" (MAKHOA = khoa cho mượn giường; MA_KHOA vẫn là khoa đang điều trị).
 *  - Băng ca/giường gấp theo chuẩn 3556 KHÔNG còn nhận diện bằng mã giường mà bằng TYLE_TT_DV = 50.
 * Mã khoa do từng cơ sở đặt (thống nhất với BHXH) → KHÔNG suy ý nghĩa từ chữ cái khoa.
 */
export type BedCodeFormat = "LEGACY" | "V3556";
export type ParsedBedCode = {
  format: BedCodeFormat;
  /** Ký hiệu giường: H kế hoạch/giấy phép, T kê thêm, C tự chọn (chuẩn cũ), K băng ca/giường gấp (chuẩn cũ). */
  plan: "H" | "T" | "C" | "K";
  /** Loại giường (chuẩn 3556): 1 hồi sức tích cực, 2 hồi sức cấp cứu, 3 theo yêu cầu, 4 còn lại; null nếu chuẩn cũ. */
  bedType: 1 | 2 | 3 | 4 | null;
  seq: string;
  /** Khoa sở hữu thực tế của giường nếu khác khoa đang điều trị (hậu tố .MAKHOA, chuẩn 3556). */
  lendingDept: string | null;
};
const LEGACY = /^([HTCK])(\d{3})$/i;
const V3556 = /^([HT])\.([1-4])\.(\d{3,})(?:\.([A-Za-z0-9_-]+))?$/i;
/** Một giường duy nhất → thông tin phân tích; "a;b" (nhiều giường) hoặc sai định dạng → null (gọi `splitBedCodes` để xử lý nhiều giường). */
export function parseBedCode(raw: string | null | undefined): ParsedBedCode | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  let m = LEGACY.exec(s);
  if (m) return { format: "LEGACY", plan: m[1].toUpperCase() as ParsedBedCode["plan"], bedType: null, seq: m[2], lendingDept: null };
  m = V3556.exec(s);
  if (m) return { format: "V3556", plan: m[1].toUpperCase() as "H" | "T", bedType: Number(m[2]) as 1 | 2 | 3 | 4, seq: m[3], lendingDept: m[4] ?? null };
  return null;
}
export const splitBedCodes = (raw: string | null | undefined): string[] => String(raw ?? "").split(";").map((x) => x.trim()).filter(Boolean);
/** Băng ca/giường gấp nhận diện được bằng mã (chỉ chuẩn cũ: K###). Chuẩn 3556 → false (phải dựa TYLE_TT_DV = 50, không suy từ mã). */
export const isFoldingBedCode = (raw: string | null | undefined): boolean => parseBedCode(raw)?.plan === "K" && parseBedCode(raw)?.format === "LEGACY";
/**
 * Khóa giường vật lý để đối chiếu nằm ghép/công suất: khoa sở hữu giường + số hiệu giường. Trả null khi không xác định được một giường duy nhất
 * (nhiều giường trong một dòng, sai định dạng, thiếu khoa) — KHÔNG đoán.
 */
/** `bedDept` (nếu có): khoa đặt giường thực tế do máy chủ tính (mục 2.6 đặc tả 18/12/2026: hậu tố nằm nhờ X.Y.ZZZ.<MA_KHOA> → khoa đó; không có hậu tố → MA_KHOA XML3), đã quy về tên khoa. */
export function physicalBedKey(bedCode: string | null | undefined, lineDept: string | null | undefined, bedDept?: string | null): string | null {
  const dept = String((bedDept !== undefined ? bedDept : lineDept) ?? "").trim().toLowerCase();
  if (!dept) return null;
  const parts = splitBedCodes(bedCode);
  if (parts.length !== 1) return null;
  const p = parseBedCode(parts[0]);
  if (!p) return `${dept}|${parts[0].toLowerCase()}`; // định dạng lạ (cơ sở tự đặt): giữ nguyên nguyên văn, cảnh báo định dạng do quy tắc XML_BED_CODE_FORMAT
  const owner = (bedDept !== undefined ? dept : p.lendingDept ?? dept).toLowerCase();
  return `${owner}|${p.plan.toLowerCase()}${p.bedType ?? ""}|${p.seq}`;
}
