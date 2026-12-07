// Gợi ý phân loại ban đầu khi báo cáo sự cố nhanh, dựa trên từ khóa trong mô tả (không dùng mô hình học máy).
// Chỉ là GỢI Ý: người báo cáo tự quyết định và QLCL vẫn xác minh/phân loại chính thức ở bước sau.
// Mức nặng chỉ được gợi ý khi có dấu hiệu rõ ràng; không bao giờ tự điền hộ.

export type HarmSuggestion = "MILD" | "MODERATE" | "SEVERE";
export type IncidentSuggestion = { harm: HarmSuggestion | null; harmReason: string | null; topics: string[] };

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const SEVERE_KEYWORDS = ["tu vong", "ngung tim", "ngung tho", "hon me", "hoi suc", "choang phan ve", "phau thuat nham", "sot nham", "truyen nham", "mat tri giac"];
const MODERATE_KEYWORDS = ["nhap vien", "chuyen khoa", "keo dai ngay nam vien", "can thiep them", "gay xuong", "chay mau", "ngo doc", "kim dam", "phoi nhiem"];

const TOPICS: { label: string; keywords: string[] }[] = [
  { label: "Ngã người bệnh", keywords: ["nga ", "te nga", "nga khoi giuong", "trượt ngã"].map(fold) },
  { label: "Thuốc / dùng thuốc", keywords: ["nham thuoc", "sai thuoc", "sai lieu", "du thuoc", "thieu thuoc", "di ung thuoc", "dung thuoc", "phat nham thuoc"] },
  { label: "Nhận dạng người bệnh", keywords: ["nham nguoi", "nham benh nhan", "sai ten", "sai ma benh nhan", "nham ho so"] },
  { label: "Phẫu thuật / thủ thuật", keywords: ["phau thuat", "thu thuat", "mo nham", "sot gac", "sot dung cu"] },
  { label: "Truyền máu", keywords: ["truyen mau", "nham nhom mau", "che pham mau"] },
  { label: "Nhiễm khuẩn", keywords: ["nhiem khuan", "nhiem trung", "sot sau mo", "vet mo nhiem"] },
  { label: "Phơi nhiễm nghề nghiệp / kim đâm", keywords: ["kim dam", "phoi nhiem", "vat sac nhon"] },
  { label: "Thiết bị y tế", keywords: ["may tho", "may monitor", "thiet bi hong", "may bom tiem", "thiet bi loi", "may khong hoat dong"] },
  { label: "Bạo hành / an ninh", keywords: ["bao luc", "danh nhan vien", "hanh hung", "gay roi"] },
  { label: "Hồ sơ / thông tin", keywords: ["mat ho so", "ghi sai ho so", "lo thong tin", "sai ket qua xet nghiem"] },
];

export function suggestIncidentClassification(description: string): IncidentSuggestion {
  const text = ` ${fold(description || "")} `;
  const topics = TOPICS.filter((t) => t.keywords.some((k) => text.includes(k.endsWith(" ") ? ` ${k}` : k))).map((t) => t.label);
  const severe = SEVERE_KEYWORDS.find((k) => text.includes(k));
  if (severe) return { harm: "SEVERE", harmReason: `mô tả có dấu hiệu nghiêm trọng ("${severe}")`, topics };
  const moderate = MODERATE_KEYWORDS.find((k) => text.includes(k));
  if (moderate) return { harm: "MODERATE", harmReason: `mô tả có dấu hiệu cần can thiệp ("${moderate}")`, topics };
  return { harm: null, harmReason: null, topics };
}
