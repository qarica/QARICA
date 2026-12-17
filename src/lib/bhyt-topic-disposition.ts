// Phân loại kết luận xử lý từng chuyên đề BHYT (disposition). Phân loại theo tín hiệu văn bản (heuristic, có ghi rõ phương pháp),
// KHÔNG phải xác minh pháp lý và KHÔNG tạo quy tắc mới. Mục đích: không còn chuyên đề nào ở trạng thái "chưa có kết luận".
import type { TopicLinkStatus } from "./bhyt-topic-rule-link";

export type Disposition =
  | "RULE_FULL" // đã có quy tắc runtime khớp đủ điều kiện (logic), căn cứ chưa chắc đã LEGAL_VERIFIED
  | "RULE_PARTIAL" // có quy tắc nhưng còn điều kiện chưa kiểm được (ghi trong ghi chú liên kết)
  | "NEEDS_CONFIG_DATA" // thiếu dữ liệu cấu hình (mã DVKT/danh mục) để chạy
  | "DUPLICATE_OF_LINKED" // cùng cụm trùng với chuyên đề đã có quy tắc → kế thừa, không tạo quy tắc song song
  | "NEEDS_RECORD_DATA" // điều kiện cần hồ sơ bệnh án/phiếu/lịch sử KCB ngoài XML → "cần đối chiếu", không tự kết luận
  | "GUIDANCE_NOT_PAYMENT_BASIS" // nguồn là hướng dẫn chuyên môn/công văn/thông báo giám định, chưa phải căn cứ trừ tiền
  | "HISTORICAL_BASIS_REVIEW" // căn cứ là văn bản có thể đã hết hiệu lực/bị thay thế → phải đối chiếu hiệu lực trước khi lập logic
  | "AUTOMATABLE_PENDING_VERIFICATION" // có điều kiện kiểm toán rõ nhưng chưa có quy tắc; chờ đọc bản chính điều/khoản rồi mới lập logic
  | "NO_AUDIT_CONDITION" // có căn cứ nhưng thư viện không ghi điều kiện kiểm toán → không đủ để lập logic
  | "BASIS_NAMED_IN_TITLE" // thư viện không có cột căn cứ nhưng tên chuyên đề nêu số hiệu văn bản → trích số hiệu, chờ đọc bản chính
  | "FRAGMENT_NOT_A_TOPIC" // dòng chỉ là tên thuốc/VTYT/số đăng ký, không có nội dung kiểm toán → không phải chuyên đề kiểm tra được
  | "NO_SOURCE_IN_LIBRARY"; // không có căn cứ/điều kiện trong thư viện → cần tìm nguồn

export const DISPOSITION_LABEL: Record<Disposition, string> = {
  RULE_FULL: "Đã có quy tắc khớp (logic)",
  RULE_PARTIAL: "Có quy tắc, còn thiếu điều kiện",
  NEEDS_CONFIG_DATA: "Thiếu dữ liệu cấu hình",
  DUPLICATE_OF_LINKED: "Trùng cụm với chuyên đề đã có quy tắc",
  NEEDS_RECORD_DATA: "Cần hồ sơ/phiếu ngoài XML — chỉ đối chiếu",
  GUIDANCE_NOT_PAYMENT_BASIS: "Nguồn là hướng dẫn/công văn — chưa phải căn cứ trừ tiền",
  HISTORICAL_BASIS_REVIEW: "Căn cứ lịch sử — cần đối chiếu hiệu lực",
  AUTOMATABLE_PENDING_VERIFICATION: "Có thể tự động — chờ xác minh điều khoản",
  NO_AUDIT_CONDITION: "Có căn cứ, thiếu điều kiện kiểm toán",
  BASIS_NAMED_IN_TITLE: "Căn cứ nằm trong tên chuyên đề — chờ xác minh bản chính",
  FRAGMENT_NOT_A_TOPIC: "Dòng chỉ là tên sản phẩm/mảnh dữ liệu — không phải chuyên đề kiểm tra được",
  NO_SOURCE_IN_LIBRARY: "Chưa có căn cứ trong thư viện — cần tìm nguồn",
};

export type DispositionInput = {
  status: TopicLinkStatus;
  group: string | null;
  name: string;
  audit_rule: string;
  legal_basis: string;
  payment_basis: string;
  triage: string | null; // trạng thái topic-legal-triage (nếu có)
  duplicateOfLinked: boolean;
  linkNotes: string[];
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const RECORD_RE = /(ho so benh an|benh an|phieu|y lenh|tien su|lich su kham|giay chuyen vien|giay ra vien|toa thuoc|don thuoc|bien ban|hoi chan|to dieu tri)/;
const GUIDANCE_RE = /(huong dan su dung|\bhdsd\b|to huong dan|thong tin thuoc|cong van|\bcv\b|thong bao|\bqd\b.*(tiem|quy trinh)|quy trinh ky thuat|chi dan|phac do)/;

const AUDIT_VERB_RE = /(thanh toan|chi dinh|khong|vuot|sai|trung|qua|thieu|thua|dung|ap gia|duoi|tren|lam lai|dong thoi|cung)/;
const REF_RE = /((?:quyet dinh|thong tu|nghi dinh|cong van|luat|qd|tt|nd|cv)\s*(?:so\s*)?\d+[\w./-]*(?:\/\d{4})?(?:[\w/-]*byt|[\w/-]*bhxh[\w-]*)?)/g;
export function extractTitleRefs(name: string): string[] { return [...new Set((norm(name).match(REF_RE) ?? []).map((x) => x.replace(/\s+/g, " ").trim()))].slice(0, 4); }

export function classifyDisposition(i: DispositionInput): { disposition: Disposition; note: string } {
  if (i.status === "COVERED") return { disposition: "RULE_FULL", note: i.linkNotes.join(" ") };
  if (i.status === "PARTIAL") return { disposition: "RULE_PARTIAL", note: i.linkNotes.filter(Boolean).join(" ") || "Chưa liệt kê điều kiện còn thiếu." };
  if (i.status === "NEEDS_DATA") return { disposition: "NEEDS_CONFIG_DATA", note: "Chuyên đề DVKT có điều kiện nhưng chưa có mã kỹ thuật chuẩn trong cấu hình; không gán mã HIS thay mã kỹ thuật." };
  if (i.status === "MISSING_BASIS") {
    const nm = norm(i.name);
    if ((i.group === "Thuốc" || i.group === "VTYT") && !AUDIT_VERB_RE.test(nm)) return { disposition: "FRAGMENT_NOT_A_TOPIC", note: "Tên chỉ là sản phẩm/số đăng ký, không có điều kiện kiểm toán hay căn cứ; không tự suy diễn quy tắc. Cần dòng nguồn đầy đủ từ thư viện gốc." };
    if (RECORD_RE.test(nm) || /(chu ky|mau so|bang ke|giay chung nhan)/.test(nm)) return { disposition: "NEEDS_RECORD_DATA", note: "Điều kiện nằm ở chứng từ/chữ ký/bảng kê ngoài bộ XML; chỉ đối chiếu thủ công, không tự kết luận." };
    const refs = extractTitleRefs(i.name);
    if (refs.length) return { disposition: "BASIS_NAMED_IN_TITLE", note: `Số hiệu trích từ tên: ${refs.join("; ")} — chưa xác minh bản chính, chưa có điều/khoản.` };
    return { disposition: "NO_SOURCE_IN_LIBRARY", note: "Không có căn cứ pháp lý, căn cứ thanh toán hay điều kiện kiểm toán trong thư viện; không suy diễn. Cần nguồn từ BHXH/BYT." };
  }
  if (i.duplicateOfLinked) return { disposition: "DUPLICATE_OF_LINKED", note: "Cùng cụm trùng nội dung với chuyên đề đã gắn quy tắc; kế thừa liên kết, không lập quy tắc song song." };
  if (i.triage === "HISTORICAL_REFERENCE_REVIEW") return { disposition: "HISTORICAL_BASIS_REVIEW", note: "Căn cứ nêu văn bản có thể đã hết hiệu lực/bị thay thế (vd TT 52/2017, TT 39/2018, TT 13/2019); cần đối chiếu văn bản hiện hành trước khi lập logic." };
  const a = norm(i.audit_rule);
  const basis = norm(`${i.legal_basis} ${i.payment_basis}`);
  if (!a.trim()) return { disposition: "NO_AUDIT_CONDITION", note: "Thư viện chỉ ghi căn cứ, không ghi điều kiện kiểm toán; không đủ để lập logic." };
  if ((i.group === "Thuốc" || i.group === "VTYT") && GUIDANCE_RE.test(basis) && !/(thong tu|tt\s?\d|nghi dinh|\bnd\b|luat)/.test(basis)) {
    return { disposition: "GUIDANCE_NOT_PAYMENT_BASIS", note: "Căn cứ ghi là hướng dẫn sử dụng/công văn/quy trình; không coi là căn cứ thanh toán cho đến khi có điều khoản Thông tư/Nghị định." };
  }
  if (RECORD_RE.test(a) && !/(ma icd|ma dich vu|ngay)/.test(a)) {
    return { disposition: "NEEDS_RECORD_DATA", note: "Điều kiện kiểm toán dựa trên hồ sơ bệnh án/phiếu/lịch sử KCB ngoài bộ XML; hệ thống chỉ cảnh báo 'cần đối chiếu', không kết luận sai phạm." };
  }
  return { disposition: "AUTOMATABLE_PENDING_VERIFICATION", note: "Điều kiện kiểm toán có trong thư viện nhưng chưa có quy tắc runtime; chỉ lập logic sau khi đọc bản chính điều/khoản và xác định trường XML cần dùng." };
}
