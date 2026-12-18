import { isDrugGroup, isSupplyGroup } from "./bhyt-ma-nhom";
import { EvidenceRecorder } from "./bhyt-rule-evidence";
import { catalogToTenderItem, type CatalogRow } from "./bhyt-vtyt-catalog";
import type { FindingDraft, ReviewLine } from "./bhyt-review-engine";
import type { ReferenceItem } from "./bhyt-reference-data";
import { matchTender, tenderStatus } from "./bhyt-vtyt-tender";

// Các quy tắc bổ sung của bộ quy tắc v3 đối chiếu với danh mục VTYT trúng thầu (bhyt_vtyt_catalog) và mã DVKT/thiết bị.
// Là cảnh báo "cần đối chiếu hồ sơ", không tự kết luận xuất toán. Mỗi nhóm chỉ chạy khi có dữ liệu của nó (danh mục chưa nạp thì bỏ qua).
export const TENDER_RULE_CODES: Record<string, string> = {
  VTYT_TENDER_EXPIRED_AT_ORDER: "VTYT sử dụng ngoài hiệu lực thầu",
  VTYT_OVER_DON_GIA_BH: "Đơn giá VTYT vượt mức thanh toán BHYT (DON_GIA_BH)",
  VTYT_OVERLAP_TENDER_MULTI_PRICE: "Trùng mã/mã hiệu VTYT qua nhiều giai đoạn hoặc lệch giá thầu",
  VTYT_DVKT_LINK_MISMATCH: "VTYT không khớp mã DVKT liên kết hoặc quy định thanh toán",
  DVKT_SUFFIX_CODE_CHECK: "Kiểm tra hậu tố & mã hóa đặc biệt của DVKT (_TB, 0000)",
  EQUIP_INSPECTION_DEADLINE_2026: "Rà soát mốc kiểm định thiết bị y tế theo Thông tư 24/2026/TT-BYT (thay Thông tư 59/2025/TT-BYT)",
};
/** Nhóm hiển thị trong danh mục quy tắc (theo bộ quy tắc v3). */
export const TENDER_RULE_GROUP: Record<string, "core" | "dq" | "labdrug" | "ref"> = {
  VTYT_TENDER_EXPIRED_AT_ORDER: "labdrug", VTYT_OVER_DON_GIA_BH: "labdrug", VTYT_OVERLAP_TENDER_MULTI_PRICE: "labdrug",
  VTYT_DVKT_LINK_MISMATCH: "core", DVKT_SUFFIX_CODE_CHECK: "dq", EQUIP_INSPECTION_DEADLINE_2026: "ref",
};
export const TENDER_RULE_GUIDE: Record<string, { title: string; todo: string }> = {
  VTYT_TENDER_EXPIRED_AT_ORDER: { title: TENDER_RULE_CODES.VTYT_TENDER_EXPIRED_AT_ORDER, todo: "Ngày chỉ định nằm ngoài thời hạn thầu (tu_ngay – den_ngay) của mã vật tư trên danh mục VTYT trúng thầu; đối chiếu quyết định trúng thầu/phụ lục gia hạn hoặc hóa đơn mua sắm trước khi kết luận." },
  VTYT_OVER_DON_GIA_BH: { title: TENDER_RULE_CODES.VTYT_OVER_DON_GIA_BH, todo: "Đơn giá đề nghị thanh toán cao hơn mức thanh toán BHYT thực tế (DON_GIA_BH) của vật tư; rà phần chênh lệch có thuộc người bệnh tự trả hay phải giảm trừ." },
  VTYT_OVERLAP_TENDER_MULTI_PRICE: { title: TENDER_RULE_CODES.VTYT_OVERLAP_TENDER_MULTI_PRICE, todo: "Mã vật tư có nhiều giai đoạn thầu cùng hiệu lực tại ngày chỉ định với đơn giá hoặc nhà thầu khác nhau; xác định đúng gói/quyết định thầu đã dùng cho lô vật tư này." },
  VTYT_DVKT_LINK_MISMATCH: { title: TENDER_RULE_CODES.VTYT_DVKT_LINK_MISMATCH, todo: "Ca có vật tư nhưng không có dịch vụ kỹ thuật nào nằm trong danh sách DVKT liên kết của vật tư trên danh mục thầu; kiểm tra mã dịch vụ đi kèm và đọc quy định thanh toán của vật tư (có thể đã nằm trong cơ cấu giá hoặc có trần thanh toán)." },
  DVKT_SUFFIX_CODE_CHECK: { title: TENDER_RULE_CODES.DVKT_SUFFIX_CODE_CHECK, todo: "Mã dịch vụ có hậu tố _TB (ngừng thực hiện) hoặc kết thúc 0000 (chưa có mức giá BHYT) mà vẫn có đơn giá lớn hơn 0; đối chiếu quy tắc mã hóa của chuẩn dữ liệu XML (đơn giá bệnh viện và đơn giá BHYT thường bằng 0 với các mã này) và việc tách thuốc/VTYT đã dùng." },
  EQUIP_INSPECTION_DEADLINE_2026: { title: TENDER_RULE_CODES.EQUIP_INSPECTION_DEADLINE_2026, todo: "Thiết bị thực hiện sau mốc kiểm định 31/12/2027 (Điều 3 Thông tư 24/2026/TT-BYT sửa Điều 8 Thông tư 05/2022/TT-BYT: mua sắm trước 01/7/2027 phải kiểm định xong trước 01/01/2028; TT 59/2025 đã hết hiệu lực từ 01/7/2026; chỉ áp cho nhóm thiết bị tại khoản 1–6 Điều 5 TT 05/2022, chưa kiểm được loại thiết bị/ngày mua) nhưng danh mục thiết bị chưa có hạn kiểm định; bổ sung thông tin kiểm định hoặc biên bản kiểm định." },
};

/** Mốc hoàn thành kiểm định an toàn và tính năng kỹ thuật (ngày cuối cùng được phép): thiết bị mua sắm trước 01/7/2027 phải hoàn thành kiểm định TRƯỚC 01/01/2028 (Điều 3 Thông tư 24/2026/TT-BYT ngày 30/6/2026, hiệu lực 01/7/2026, đã thay Thông tư 59/2025/TT-BYT với mốc 31/12/2026). */
export const EQUIP_INSPECTION_DEADLINE = "2027-12-31";

const lc = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();
const DRUG_GROUPS = { has: (g: string) => isDrugGroup(g) }; const VTYT_GROUPS = { has: (g: string) => isSupplyGroup(g) }; // theo bảng MA_NHOM chung; mã chưa xác minh không bị coi là thuốc/VTYT
const day = (l: ReviewLine) => (l.order_date ?? l.admit_date ?? "").slice(0, 10) || null;
const money = (v: number) => new Intl.NumberFormat("vi-VN").format(v) + " đ";
const dmy = (v: string | null) => (v ? v.split("-").reverse().join("/") : "?");
import { lineAmount as amountOf } from "./bhyt-excess";
const mk = (l: ReviewLine, rule_code: string, risk: FindingDraft["risk_level"], description: string, amount: number | null = amountOf(l)): FindingDraft => ({
  line_id: l.line_id ?? null, case_ref: l.case_ref, patient_code: l.patient_code ?? null, department: l.department, rule_code, issue_type: "CAN_LAM_SANG_LAP", risk_level: risk, item_code: l.item_code, item_name: l.item_name,
  order_date: l.order_date, ordering_staff: l.ordering_staff, performing_staff: l.performing_staff, amount_at_risk: amount, description,
});
/** Bỏ hậu tố _GT/_TB/_TT để so mã DVKT (mã liên kết có thể ghi kèm hoặc không kèm hậu tố). */
const baseCode = (c: string) => lc(c).replace(/_(gt|tb|tt)$/, "");

const TENDER_CODES = ["VTYT_TENDER_EXPIRED_AT_ORDER", "VTYT_OVER_DON_GIA_BH", "VTYT_OVERLAP_TENDER_MULTI_PRICE", "VTYT_DVKT_LINK_MISMATCH"];
export function runVtytTenderChecks(lines: ReviewLine[], catalog: CatalogRow[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran(...TENDER_CODES);
  if (!catalog.length) { for (const l of lines) if (VTYT_GROUPS.has(l.group_code ?? "")) for (const c of TENDER_CODES) R.noRef(c, "Chưa nạp danh mục thầu VTYT của tổ chức"); return []; }
  const out: FindingDraft[] = [];
  const byCode = new Map<string, CatalogRow[]>();
  for (const r of catalog) { const k = lc(r.ma_vat_tu); byCode.set(k, [...(byCode.get(k) ?? []), r]); }
  const byCase = new Map<string, ReviewLine[]>();
  for (const l of lines) { const k = lc(l.case_ref); byCase.set(k, [...(byCase.get(k) ?? []), l]); }
  for (const g of byCase.values()) {
    // Có dịch vụ (không phải thuốc/VTYT) trong file thì mới đối chiếu DVKT liên kết; file chỉ có bảng vật tư thì bỏ qua để không báo sai hàng loạt.
    const serviceCodes = new Set(g.filter((x) => !DRUG_GROUPS.has(x.group_code ?? "") && !VTYT_GROUPS.has(x.group_code ?? "") && !byCode.has(lc(x.item_code))).map((x) => baseCode(x.item_code)));
    for (const l of g) {
      const rows = byCode.get(lc(l.item_code));
      if (!rows?.length) { if (VTYT_GROUPS.has(l.group_code ?? "")) for (const c of TENDER_CODES) R.noRef(c, "Mã VTYT chưa có trong danh mục thầu"); continue; }
      const d = day(l);
      if (!d) { for (const c of TENDER_CODES) R.noData(c, "Thiếu ngày để đối chiếu hiệu lực danh mục"); continue; } else R.ok("VTYT_TENDER_EXPIRED_AT_ORDER");
      if (l.unit_price === null) R.noData("VTYT_OVER_DON_GIA_BH", "Thiếu đơn giá"); else if (l.unit_price_basis !== "BH") R.noData("VTYT_OVER_DON_GIA_BH", l.unit_price_basis === "BV" ? "Đơn giá là giá bệnh viện, không so trực tiếp với giá thanh toán BHYT" : "Không xác định đơn giá là giá BHYT hay giá bệnh viện nên không so với DON_GIA_BH"); else R.noData("VTYT_OVER_DON_GIA_BH", "Chưa xác nhận giá đề nghị quỹ, lô hàng và cơ chế mua sắm");
      R.ok("VTYT_OVERLAP_TENDER_MULTI_PRICE");
      if (!serviceCodes.size) R.noData("VTYT_DVKT_LINK_MISMATCH", "Ca không có dịch vụ kỹ thuật để đối chiếu liên kết"); else R.ok("VTYT_DVKT_LINK_MISMATCH");
      const items = rows.map(catalogToTenderItem);
      const m = matchTender(items, l.item_code, d);
      if (!m.found) continue;
      const rowOf = (it: (typeof items)[number]) => rows[items.indexOf(it)];
      if (d && m.outside_validity) {
        const near = m.matches[0];
        out.push(mk(l, "VTYT_TENDER_EXPIRED_AT_ORDER", "LOW", `Ngày chỉ định ${dmy(d)} nằm ngoài hiệu lực thầu của ${l.item_code}: giai đoạn gần nhất ${dmy(near.valid_from)} – ${dmy(near.valid_to)}${tenderStatus(near, d) === "EXPIRED" ? " (đã hết hạn thầu)" : " (chưa đến hạn hiệu lực)"}. Rà soát gia hạn thầu/gói thầu tiếp nối; chỉ cảnh báo, không tính tiền cả dòng (bộ quy tắc v2.1).`, null));
        continue;
      }
      const active = m.matches.map(rowOf);
      const maxBh = Math.max(...active.map((r) => r.don_gia_bh ?? 0));
      if (maxBh > 0 && l.unit_price !== null && l.unit_price_basis === "BH" && l.unit_price > maxBh) out.push(mk(l, "VTYT_OVER_DON_GIA_BH", "LOW", `Đơn giá dòng ${money(l.unit_price)} vượt mức tham chiếu BHYT ${money(maxBh)} của ${l.item_code}; đối chiếu giá mua, đúng lô/gói, giá đề nghị quỹ và phần người bệnh tự trả. Chưa xác định tiền giảm trừ.`, null));
      if (active.length > 1 && (m.multiple_prices || new Set(active.map((r) => lc(r.nha_thau))).size > 1)) {
        out.push(mk(l, "VTYT_OVERLAP_TENDER_MULTI_PRICE", "LOW", `${l.item_code} có ${active.length} giai đoạn thầu cùng hiệu lực${d ? ` ngày ${dmy(d)}` : ""}: ${active.map((r) => `${r.so_qd_thau ?? "?"} (${r.don_gia !== null ? money(r.don_gia) : "chưa có giá"}${r.nha_thau ? `, ${r.nha_thau}` : ""})`).join("; ")}. Chỉ cảnh báo, không tính tiền: nhiều giai đoạn thầu cùng hiệu lực tự nó không phải vi phạm; giá thanh toán chỉ bị giới hạn ở giá trúng thầu còn hiệu lực của lô đã dùng.`, null));
      }
      const linked = new Set(active.flatMap((r) => r.dvkt_codes ?? []).map(baseCode));
      if (linked.size && serviceCodes.size && ![...linked].some((c) => serviceCodes.has(c))) {
        const rule = active.map((r) => r.quy_dinh_thanh_toan).find(Boolean);
        out.push(mk(l, "VTYT_DVKT_LINK_MISMATCH", "LOW", `Ca không có dịch vụ nào trong ${linked.size} mã DVKT liên kết của ${l.item_code}.${rule ? ` Quy định thanh toán: ${rule}` : ""} Lỗi dữ liệu cần sửa trước khi gửi; không tính tiền vì VTYT vẫn được thanh toán theo DVKT thực sự dùng nó.`, null));
      }
    }
  }
  return out;
}

/** Mã DVKT có hậu tố/mã hóa đặc biệt (_TB, kết thúc 0000) mà vẫn có đơn giá > 0. _GT (có giá gây tê riêng) và _TT (không phải hậu tố chuẩn) không báo. */
export function runDvktSuffixChecks(lines: ReviewLine[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran("DVKT_SUFFIX_CODE_CHECK");
  const out: FindingDraft[] = [];
  for (const l of lines) {
    if (DRUG_GROUPS.has(l.group_code ?? "") || VTYT_GROUPS.has(l.group_code ?? "")) continue;
    const c = (l.item_code ?? "").trim();
    const m = /_(TB)$/i.exec(c) ?? (/0000$/.exec(c) ? ["0000"] : null);
    if (m) { if (l.unit_price === null) R.noData("DVKT_SUFFIX_CODE_CHECK", "Thiếu đơn giá"); else R.ok("DVKT_SUFFIX_CODE_CHECK"); }
    if (!m || !(l.unit_price !== null && l.unit_price > 0)) continue;
    out.push(mk(l, "DVKT_SUFFIX_CODE_CHECK", "LOW", `Mã ${c} có ${m[0] === "0000" ? "đuôi 0000" : `hậu tố ${m[0]}`} nhưng đơn giá ${money(l.unit_price)} lớn hơn 0; đối chiếu quy tắc mã hóa dịch vụ.`));
  }
  return out;
}

/** Thiết bị trong danh mục nhập tay chưa có hạn kiểm định mà thực hiện sau mốc kiểm định 31/12/2026. Thiết bị lấy từ menu TTBYT (chưa có dữ liệu kiểm định) không bị báo. */
export function runEquipDeadlineChecks(lines: ReviewLine[], items: ReferenceItem[], rec?: EvidenceRecorder): FindingDraft[] {
  const R = rec ?? new EvidenceRecorder();
  R.ran("EQUIP_INSPECTION_DEADLINE_2026");
  const manual = new Map<string, ReferenceItem>();
  for (const i of items) if (i.kind === "EQUIPMENT" && i.code && i.attrs?.source !== "medical_equipment") for (const c of i.code.split(";")) if (c.trim()) manual.set(lc(c), i);
  if (!manual.size) { for (const l of lines) if (l.device_code) R.noRef("EQUIP_INSPECTION_DEADLINE_2026", "Chưa có danh mục thiết bị nhập tay để đối chiếu hạn kiểm định"); return []; }
  const out: FindingDraft[] = [];
  for (const l of lines) {
    if (!l.device_code) continue;
    const d = day(l);
    if (!d) { R.noData("EQUIP_INSPECTION_DEADLINE_2026", "Dòng có mã máy nhưng thiếu ngày"); continue; }
    R.ok("EQUIP_INSPECTION_DEADLINE_2026");
    if (d <= EQUIP_INSPECTION_DEADLINE) continue;
    for (const dev of l.device_code.split(";").map((x) => x.trim()).filter(Boolean)) {
      const e = manual.get(lc(dev));
      if (e && !e.attrs?.inspection_expiry) out.push(mk(l, "EQUIP_INSPECTION_DEADLINE_2026", "LOW", `Máy ${dev} thực hiện ngày ${dmy(d)} (sau mốc kiểm định ${dmy(EQUIP_INSPECTION_DEADLINE)}) nhưng danh mục thiết bị chưa có hạn kiểm định. Chỉ nhắc bổ sung thông tin, không tính tiền (thiếu ngày kiểm định trong danh mục chưa chứng minh máy quá hạn).`, null));
    }
  }
  return out;
}
