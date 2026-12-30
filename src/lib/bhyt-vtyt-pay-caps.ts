// Mức thanh toán tối đa của quỹ BHYT cho một số thiết bị y tế (VBHN 14/VBHN-BYT hợp nhất TT 04/2017/TT-BYT, Phụ lục 01 cột 5;
// TT 24/2025/TT-BYT sửa đổi, hiệu lực 01/9/2025). Dùng chung cho quy tắc rà soát và màn tra cứu (không phụ thuộc máy chủ).
import { normHeader } from "./technique-sources";

export const TT24_EFFECTIVE = "2025-09-01";
export const IOL_PAY_CAP = 3_000_000;

export type VtytPayCap = { stt: number; name: string; re: RegExp; cap: number; tt24?: boolean };
// Phần giá mua vượt mức do người bệnh tự chi trả (Điều 4 khoản 1) → chỉ báo khi SỐ QUỸ THANH TOÁN/đơn giá BHYT vượt mức.
export const STENT_PAY_CAPS: VtytPayCap[] = [
  { stt: 148, name: "Stent graft động mạch chủ ngực", re: /stent graft.*chu nguc|chu nguc.*stent graft/, cap: 260_000_000 },
  { stt: 149, name: "Stent graft động mạch chủ bụng", re: /stent graft.*chu bung|chu bung.*stent graft/, cap: 280_000_000 },
  { stt: 150, name: "Stent nội mạch làm thay đổi hướng dòng chảy (flow diverter)", re: /thay doi huong dong chay|flow diverter/, cap: 220_000_000 },
  { stt: 158, name: "Khớp háng toàn phần", re: /khop hang toan phan/, cap: 45_000_000 },
  { stt: 158, name: "Khớp háng bán phần", re: /khop hang ban phan/, cap: 35_000_000 },
  { stt: 158, name: "Khớp gối", re: /\bkhop goi\b/, cap: 45_000_000 },
  { stt: 158, name: "Khớp vai", re: /\bkhop vai\b/, cap: 35_000_000 },
  { stt: 214, name: "Máy tạo nhịp 1 buồng", re: /may tao nhip.{0,12}(1|mot) buong/, cap: 42_000_000 },
  { stt: 214, name: "Máy tạo nhịp 2 buồng", re: /may tao nhip.{0,12}(2|hai) buong/, cap: 70_000_000 },
  { stt: 214, name: "Máy tạo nhịp 3 buồng tái đồng bộ cơ tim", re: /may tao nhip.{0,12}(3|ba) buong|tai dong bo co tim/, cap: 240_000_000 },
  { stt: 214, name: "Máy tạo nhịp có phá rung cấy vào cơ thể", re: /may tao nhip.*pha rung|pha rung.*cay vao co the/, cap: 260_000_000 },
  { stt: 279, name: "Bộ dụng cụ đổ xi măng (TT 24/2025 sửa đổi)", re: /bo dung cu do xi mang/, cap: 40_000_000, tt24: true },
  { stt: 174, name: "Hệ thống điện cực kích thích não sâu (TT 24/2025 bổ sung 174a)", re: /kich thich nao sau/, cap: 240_000_000, tt24: true },
  { stt: 151, name: "Khung giá đỡ có màng bọc (cover stent)", re: /cover stent|stent co mang boc/, cap: 70_000_000 },
  { stt: 144, name: "Stent động mạch vành phủ thuốc", re: /\bstent\b(?!.*khong phu thuoc).*(mach vanh.*phu thuoc|phu thuoc.*mach vanh)/, cap: 36_000_000 },
  { stt: 143, name: "Stent động mạch vành loại thường (không phủ thuốc)", re: /\bstent\b(?!.*phu thuoc).*mach vanh|\bstent\b.*mach vanh.*(khong phu thuoc|thuong)/, cap: 20_000_000 },
  { stt: 145, name: "Stent động mạch thận", re: /\bstent\b.*mach than/, cap: 20_000_000 },
  { stt: 146, name: "Stent động mạch chi", re: /\bstent\b.*mach chi/, cap: 20_000_000 },
  { stt: 147, name: "Stent động mạch cảnh", re: /\bstent\b.*mach canh/, cap: 30_000_000 },
];

export const findPayCap = (normalizedName: string): VtytPayCap | null => STENT_PAY_CAPS.find((c) => c.re.test(normalizedName)) ?? null;

export type VtytCondInput = { name?: string | null; payment_rule?: string | null; pay_ratio?: number | null; payment_cap?: number | null; payment_cap_unit?: string | null; dvkt_codes?: string[]; status?: string | null; valid_to?: string | null };
export type VtytCondLine = { label: string; text: string; source: string };

const vnd = (n: number) => `${n.toLocaleString("vi-VN")} đ`;
const dmy = (iso: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso); return m ? `${m[3]}/${m[2]}/${m[1]}` : iso; };

/** Điều kiện thanh toán của một VTYT: phần riêng theo danh mục thầu của BV và phần chung theo văn bản quốc gia. */
export function vtytPayConditions(v: VtytCondInput): VtytCondLine[] {
  const out: VtytCondLine[] = [];
  const k = normHeader(v.name ?? "");
  const tenderSrc = "Danh mục VTYT trúng thầu của bệnh viện";
  if (v.status) out.push({ label: "Thầu", text: v.status === "ACTIVE" ? `Còn hiệu lực${v.valid_to ? ` đến ${dmy(v.valid_to)}` : ""}; ngày y lệnh phải nằm trong thời gian hiệu lực thầu.` : v.status === "EXPIRED" ? `Đã hết hạn${v.valid_to ? ` từ ${dmy(v.valid_to)}` : ""}; y lệnh sau ngày này không thanh toán theo giá thầu cũ.` : "Chưa rõ hoặc chưa đến hạn hiệu lực thầu; đối chiếu quyết định trúng thầu.", source: tenderSrc });
  if (v.payment_rule) out.push({ label: "Quy định trong danh mục thầu", text: v.payment_rule, source: tenderSrc });
  if (v.pay_ratio !== null && v.pay_ratio !== undefined && v.pay_ratio < 100) out.push({ label: "Tỷ lệ thanh toán", text: `Quỹ BHYT thanh toán ${v.pay_ratio}% đơn giá.`, source: tenderSrc });
  if (v.payment_cap) out.push({ label: "Mức thanh toán tối đa (danh mục thầu)", text: `${vnd(v.payment_cap)}${v.payment_cap_unit ? `/${v.payment_cap_unit}` : ""}.`, source: tenderSrc });
  if (v.dvkt_codes?.length) out.push({ label: "Kỹ thuật đi kèm", text: `Danh mục thầu ghi dùng cho ${v.dvkt_codes.join(", ")}; dùng với kỹ thuật khác thì đối chiếu lại.`, source: tenderSrc });
  const cap = findPayCap(k);
  if (cap) out.push({ label: "Mức quỹ thanh toán tối đa", text: `${cap.name}: tối đa ${vnd(cap.cap)}/đơn vị (Phụ lục 01 STT ${cap.stt}). Phần giá mua vượt mức do người bệnh chi trả.`, source: cap.tt24 ? "TT 24/2025/TT-BYT (từ 01/9/2025)" : "VBHN 14/VBHN-BYT (TT 04/2017/TT-BYT) Phụ lục 01 cột 5" });
  if (/thuy tinh the nhan tao/.test(k)) out.push({ label: "Mức quỹ thanh toán tối đa", text: `Tối đa ${vnd(IOL_PAY_CAP)}/thủy tinh thể nhân tạo. Phần giá mua vượt mức do người bệnh chi trả.`, source: "TT 24/2025/TT-BYT (từ 01/9/2025)" });
  if (cap && cap.stt === 144) out.push({ label: "Đặt nhiều stent", text: "Stent thứ 2 thanh toán 1/2 giá mua (tối đa 18 triệu), stent thứ 3 và 4 mỗi stent 1/3 giá mua (tối đa 12 triệu), từ stent thứ 5 không thanh toán.", source: "TT 24/2025/TT-BYT Điều 1 khoản 3b" });
  out.push({ label: "Trần chung", text: "Tổng chi phí thiết bị y tế trong một lần sử dụng dịch vụ kỹ thuật không quá 45 tháng lương cơ sở, trừ thiết bị có mức thanh toán riêng tại cột 5 Phụ lục 01.", source: "TT 24/2025/TT-BYT Điều 1 khoản 3a" });
  return out;
}
