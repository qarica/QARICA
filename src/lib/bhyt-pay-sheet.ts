// Phiếu điều kiện thanh toán BHYT dùng chung cho DVKT, thuốc, VTYT (thuần hàm, dùng được ở trình duyệt).
// Trả lời một câu hỏi của người dùng: "dòng này BHYT có trả không, không thì phải làm gì?".
// Hai chế độ: tra cứu (chưa có ca: nêu điều kiện cần có) và kiểm ca (có ICD, khoa, các dòng khác, kết quả quy tắc).
import type { IcdHint } from "./bhyt-icd-guidance";
import type { DvktPayView, DrugPayHit } from "./bhyt-pay-conditions-meta";
import type { TenderSummary } from "./bhyt-vtyt-tender";
import { icdListText } from "./bhyt-icd-advice";
import type { QtktSummary } from "./technique-qtkt-summary";

export type SheetStatus = "PASS" | "FAIL" | "UNKNOWN" | "NO_BASIS" | "INFO";
export type SheetGroup = "APPROVAL" | "CODE_PRICE" | "ICD" | "DOC" | "COMPANION" | "OTHER";
export const SHEET_GROUP_LABEL: Record<SheetGroup, string> = {
  APPROVAL: "Được phép thực hiện, sử dụng",
  CODE_PRICE: "Mã và giá BHYT",
  ICD: "Chỉ định theo ICD",
  DOC: "Điều kiện riêng theo văn bản",
  COMPANION: "Đi kèm và không thanh toán đồng thời",
  OTHER: "Quy tắc khác",
};
export const SHEET_STATUS_LABEL: Record<SheetStatus, string> = { PASS: "Đạt", FAIL: "Không đạt", UNKNOWN: "Chưa kiểm được", NO_BASIS: "Chưa có căn cứ", INFO: "Cần đáp ứng" };

export type IcdPat = { icd: string; note: string | null };
export type CompanionVtyt = { code: string; name: string | null; price_bh: number | null; status: TenderSummary["status"]; valid_to: string | null; payment_rule: string | null };
export type SheetCheck = {
  group: SheetGroup; status: SheetStatus; detail: string; action?: string; source?: string;
  allow?: IcdPat[]; deny?: IcdPat[]; dvktPay?: DvktPayView[]; drugHits?: DrugPayHit[]; star?: boolean; vtyt?: TenderSummary | { name: string }; companions?: CompanionVtyt[];
  /** Mục chưa có quy tắc ICD: cho phép mở tab Quy tắc để thêm (mã dịch vụ, tên). */
  addRule?: { code: string; name: string };
  /** ICD gợi ý kèm điều kiện thanh toán từ file của phòng (Drive BHYT_EXCEL), có nguồn, căn cứ, lưu ý mã đã huỷ, văn bản đã thay. */
  hints?: IcdHint[];
};
export type SheetVerdict = "OK" | "FAIL" | "UNKNOWN" | "REQUIRE";
export type PaySheet = { kind: SheetItem["kind"]; code: string; name: string; verdict: SheetVerdict; headline: string; checks: SheetCheck[]; qtkt?: QtktSummary[] };

export type SheetEquiv = { code: string; name: string | null; price_bhyt: number | null; needs_device?: boolean };
export type SheetTech = { kind: "DVKT"; code: string; name: string; approved?: string[]; proposed?: string[]; price_bhyt?: number | null; equivs?: SheetEquiv[]; dm3?: string | null; robot?: boolean;
  pay_conditions?: DvktPayView[]; icd_allow?: IcdPat[]; icd_deny?: IcdPat[]; icd_hints?: IcdHint[]; companions?: CompanionVtyt[]; credentials?: number; qtkt?: QtktSummary[] };
export type SheetDrug = { kind: "THUOC"; code: string; name: string; in_catalog?: boolean; hits?: DrugPayHit[]; star?: boolean; icd_allow?: IcdPat[]; icd_deny?: IcdPat[]; icd_hints?: IcdHint[] };
export type SheetVtyt = { kind: "VTYT"; code: string; name: string; tender?: TenderSummary | null };
export type SheetItem = SheetTech | SheetDrug | SheetVtyt;

export type SheetCaseFinding = { rule_code: string; label: string; description: string; guide: string };
export type SheetCase = { icds: string[]; department?: string | null; itemCodes: string[]; findings: SheetCaseFinding[] };

/** Cùng cách khớp với bộ máy rà soát: tiền tố, hoặc khoảng "A~B". */
export function icdMatch(icd: string, pattern: string): boolean {
  const norm = (s: string) => s.trim().toUpperCase().replace(/^([A-Z]\d{2})(\d+)$/, "$1.$2");
  const code = norm(icd);
  if (pattern.includes("~")) { const [a, b] = pattern.toUpperCase().split("~"); return /^[A-Z]\d{2}(?:\.\d+)?$/.test(code) && code >= a && (code <= b || code.startsWith(b)); }
  return code.startsWith(norm(pattern));
}
/** Mã tương đương ↔ mã trong danh mục thầu: so cả dạng có chấm, không chấm và hậu tố _GT. */
export const codeKey = (c: string) => c.trim().toUpperCase().replace(/_GT$/, "").replace(/\./g, "");

/** Nhóm của một quy tắc rà soát trên phiếu. */
export function ruleGroup(code: string): SheetGroup {
  if (/^(ICD_|DRUG_INDIC_|DRUG_CONTRA_|ICD|.*_ICD_)/.test(code)) return "ICD";
  if (/^(TECHNIQUE_NOT_APPROVED|DVKT_DM3|REF_STAFF|REF_DRUG_NOT_IN|REF_VTYT_NOT_IN_CATALOG|VTYT_TENDER)/.test(code)) return "APPROVAL";
  if (/^(PRICE_|DVKT_NO_APPROVED_PRICE|DVKT_EQUIV|REF_PTTT_GT|VTYT_OVER_DON_GIA|VTYT_OVERLAP_TENDER|REF_DVKT_|SAI_MA)/.test(code)) return "CODE_PRICE";
  if (/^(VTYT_DVKT_LINK|REF_VTYT_NO_PROCEDURE|REF_VTYT_PAY_SEPARATELY|DVKT_PAIR|NOT_CONCURRENT|PTTT_MULTI|DUPLICATE_ITEM|DVKT_PARALLEL)/.test(code)) return "COMPANION";
  if (/^(VTYT_PL01|VTYT_IOL|VTYT_STENT|VTYT_TOTAL|DVKT_ROBOT|DM[12]_|PAYCOND_|DRUG_PAY|DRUG_STAR|LIMIT_EXCEEDED)/.test(code)) return "DOC";
  return "OTHER";
}

const lowerFirst = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
const addRuleAction = "Bấm Thêm quy tắc ICD (mở Cấu hình > Quy tắc chẩn đoán - chỉ định), điền tiền tố ICD được chỉ định và ghi căn cứ (quy trình kỹ thuật của Bộ Y tế, hướng dẫn chẩn đoán và điều trị). Trong lúc chưa có quy tắc, đối chiếu chỉ định trong bệnh án với quy trình kỹ thuật.";

function icdCheck(item: { code: string; name: string; icd_allow?: IcdPat[]; icd_deny?: IcdPat[]; icd_hints?: IcdHint[] }, kind: "DVKT" | "THUOC", kase?: SheetCase): SheetCheck {
  const hints = item.icd_hints ?? [];
  // Quy tắc ICD của bệnh viện + ICD gợi ý trong file của phòng (cùng đối chiếu; nguồn ghi ở từng gợi ý).
  const merge = (base: IcdPat[], extra: string[]) => { const seen = new Set(base.map((x) => x.icd)); return [...base, ...extra.filter((x) => !seen.has(x) && (seen.add(x), true)).map((icd) => ({ icd, note: null }))]; };
  // Gợi ý có căn cứ đã hết hiệu lực hoặc điều kiện khác nguyên văn hiện hành: chỉ hiện để tham khảo, không đưa vào đối chiếu.
  const live = hints.filter((h) => h.usable !== false);
  const allow = merge(item.icd_allow ?? [], live.filter((h) => h.type === "ALLOW").flatMap((h) => h.icd));
  const deny = merge(item.icd_deny ?? [], live.filter((h) => h.type === "DENY").flatMap((h) => h.icd));
  const what = kind === "DVKT" ? "kỹ thuật" : "thuốc";
  const withHints = (c: SheetCheck): SheetCheck => (hints.length ? { ...c, hints, source: c.source ?? "Quy tắc ICD của bệnh viện và file ICD của phòng" } : c);
  if (!allow.length && !deny.length && hints.some((h) => h.dmItem)) return withHints({ group: "ICD", status: "INFO", detail: "Văn bản không đặt điều kiện chẩn đoán ICD riêng cho mục này; kiểm điều kiện ngoài ICD trong bệnh án (xem ghi chú bên dưới).", source: "File ICD của phòng" });
  if (!allow.length && !deny.length) return { group: "ICD", status: "NO_BASIS", detail: `QARICA chưa có quy tắc ICD chỉ định cho ${what} này, nên chưa báo được thiếu ICD liên quan.`, action: addRuleAction, addRule: { code: item.code, name: item.name } };
  const allowCodes = allow.map((a) => a.icd), denyCodes = deny.map((d) => d.icd);
  if (!kase) return withHints({ group: "ICD", status: "INFO", allow, deny, detail: [allow.length ? `ICD chính hoặc kèm theo phải thuộc: ${icdListText(allowCodes)}.` : "", deny.length ? `Không dùng khi có: ${icdListText(denyCodes)}.` : ""].filter(Boolean).join(" "), source: hints.length ? "Quy tắc ICD của bệnh viện và file ICD của phòng" : "Bộ quy tắc ICD của bệnh viện" });
  if (!kase.icds.length) return withHints({ group: "ICD", status: "UNKNOWN", allow, deny, detail: "Ca chưa nhập ICD.", action: `Nhập ICD chính. ICD được chấp nhận: ${icdListText(allowCodes)}.` });
  const hitDeny = kase.icds.find((c) => denyCodes.some((p) => icdMatch(c, p)));
  if (hitDeny) return withHints({ group: "ICD", status: "FAIL", allow, deny, detail: `ICD ${hitDeny} thuộc nhóm chống chỉ định.`, action: "Kiểm lại chẩn đoán đã mã hóa; nếu đúng thì cần lý do chuyên môn (hội chẩn) ghi trong bệnh án, không có thì không đề nghị quỹ BHYT thanh toán dòng này." });
  if (allow.length && !kase.icds.some((c) => allowCodes.some((p) => icdMatch(c, p)))) return withHints({ group: "ICD", status: "FAIL", allow, deny, detail: `ICD của ca (${kase.icds.join(", ")}) không thuộc nhóm chỉ định.`, action: `Nếu người bệnh có bệnh thuộc ${icdListText(allowCodes, 12)} thì ghi vào ICD chính hoặc ICD kèm theo; nếu chỉ định vì triệu chứng, theo dõi thì bệnh án ghi rõ lý do để giải trình; không có chỉ định phù hợp thì không đề nghị quỹ BHYT thanh toán.` });
  return withHints({ group: "ICD", status: "PASS", allow, deny, detail: `ICD của ca phù hợp chỉ định.` });
}

function techChecks(t: SheetTech, kase?: SheetCase): SheetCheck[] {
  const out: SheetCheck[] = [];
  const approved = t.approved ?? [];
  out.push(t.dm3
    ? { group: "APPROVAL", status: "FAIL", detail: `Thuộc Danh mục 3 TT 35/2016 (${t.dm3}): quỹ BHYT tạm thời chưa thanh toán.`, action: "Không đề nghị quỹ BHYT thanh toán; thu theo dịch vụ nếu người bệnh đồng ý.", source: "TT 35/2016 Điều 4 khoản 6" }
    : approved.length ? { group: "APPROVAL", status: kase?.department && !approved.includes(kase.department) ? "INFO" : approved.length ? "PASS" : "INFO", detail: `Đã duyệt cho: ${approved.join(", ")}.${kase?.department && !approved.includes(kase.department) ? ` Khoa của ca (${kase.department}) không có trong danh sách: đối chiếu khoa thực hiện.` : ""}`, source: "Danh mục kỹ thuật của bệnh viện" }
    : { group: "APPROVAL", status: "FAIL", detail: t.proposed?.length ? `Chưa khoa nào được duyệt; đang đề xuất: ${t.proposed.join(", ")}.` : "Chưa khoa nào được duyệt trong danh mục kỹ thuật của bệnh viện.", action: "Không đề nghị quỹ BHYT thanh toán cho đến khi kỹ thuật được Sở Y tế phê duyệt.", source: "TT 35/2016 Điều 3 khoản 1" });
  const equivs = t.equivs ?? [];
  const priced = equivs.filter((e) => e.price_bhyt !== null);
  if (equivs.length) out.push({ group: "CODE_PRICE", status: priced.length ? "PASS" : "FAIL", detail: equivs.map((e) => `${e.code}: ${e.price_bhyt === null ? "chưa có giá BHYT" : money(e.price_bhyt)}`).join("; ") + ".", action: priced.length ? (equivs.some((e) => /_GT$/i.test(e.code)) ? "Gây tê thì dùng mã _GT (giá gây tê)." : undefined) : "Kiểm mã tương đương trên HIS hoặc nạp bảng giá BHYT đúng mã.", source: "Danh mục mã dùng chung, bảng giá đã nạp" });
  else out.push({ group: "CODE_PRICE", status: t.price_bhyt != null ? "PASS" : "UNKNOWN", detail: t.price_bhyt != null ? `Giá BHYT ${money(t.price_bhyt)}.` : "Chưa tìm thấy mã tương đương trong danh mục mã dùng chung đã nạp.", action: t.price_bhyt != null ? undefined : "Kiểm mã tương đương trên HIS." });
  out.push(icdCheck(t, "DVKT", kase));
  if (t.pay_conditions?.length || t.robot) out.push({ group: "DOC", status: "INFO", dvktPay: t.pay_conditions, detail: t.robot ? "Phẫu thuật nội soi có Robot: quỹ thanh toán 40% (đối tượng ưu tiên) hoặc 30% giá DVKT, cần cam kết tự lựa chọn." : "Có điều kiện riêng theo Danh mục 1, 2 TT 35/2016 (xem nguyên văn bên dưới).", action: "Đối chiếu bệnh án đúng điều kiện ghi trong văn bản.", source: "TT 35/2016, sửa bởi TT 39/2024" });
  else if (t.pay_conditions) out.push({ group: "DOC", status: "PASS", detail: "Không thuộc Danh mục 1, 2, 3: không có điều kiện bệnh, số lần hay tỷ lệ riêng.", source: "TT 35/2016, sửa bởi TT 39/2024" });
  const comps = t.companions ?? [];
  const needsDevice = equivs.some((e) => e.needs_device);
  if (comps.length || needsDevice) out.push({ group: "COMPANION", status: "INFO", companions: comps, detail: [comps.length ? `${comps.length} vật tư được thanh toán riêng khi làm kỹ thuật này (danh mục thầu của bệnh viện ghi kỹ thuật đi kèm).` : "", needsDevice ? "Phải ghi mã máy thực hiện trên XML3." : ""].filter(Boolean).join(" "), action: comps.length ? "Vật tư ngoài danh sách này thì kiểm đã nằm trong giá kỹ thuật chưa trước khi đề nghị thanh toán riêng." : undefined, source: [comps.length ? "Danh mục VTYT trúng thầu của bệnh viện" : "", needsDevice ? "Danh sách kỹ thuật bắt buộc ghi mã máy đã nạp" : ""].filter(Boolean).join("; ") });
  return out;
}

function drugChecks(d: SheetDrug, kase?: SheetCase): SheetCheck[] {
  const out: SheetCheck[] = [];
  out.push(d.in_catalog === false ? { group: "APPROVAL", status: "FAIL", detail: "Chưa có trong danh mục thuốc của bệnh viện đã nạp.", action: "Kiểm thuốc có trúng thầu, có trong danh mục BHYT của bệnh viện không." } : { group: "APPROVAL", status: "PASS", detail: "Có trong danh mục thuốc của bệnh viện.", source: "Danh mục thuốc của bệnh viện" });
  out.push(icdCheck(d, "THUOC", kase));
  const hits = d.hits ?? [];
  // Thuốc YHCT (mã 05…, ghi chú danh mục YHCT) lấy căn cứ TT 05/2015, không phải TT 20/2022.
  const ydct = hits.length ? hits.every((h) => h.list === "YDCT") : /^05/.test(d.code);
  const docSource = ydct ? "TT 05/2015/TT-BYT danh mục thuốc YHCT (văn bản hợp nhất 2025)" : "TT 20/2022 (sửa bởi TT 37/2024, TT 01/2025)";
  if (hits.length || d.star) out.push({ group: "DOC", status: "INFO", drugHits: hits, star: d.star, detail: hits.length ? (ydct ? "Có ghi chú điều kiện thanh toán trong danh mục thuốc YHCT (xem nguyên văn)." : "Có ghi chú điều kiện thanh toán trong danh mục thuốc BHYT (xem nguyên văn).") : "Thuốc có dấu (*): phải hội chẩn trước khi dùng, trừ cấp cứu.", action: d.star ? "Bệnh án phải có biên bản hội chẩn (trừ cấp cứu)." : "Đối chiếu bệnh án đúng điều kiện ghi trong danh mục.", source: docSource });
  else out.push({ group: "DOC", status: "PASS", detail: "Không có ghi chú điều kiện riêng: thanh toán theo chỉ định trong hồ sơ đăng ký thuốc.", source: ydct ? "TT 05/2015/TT-BYT" : "TT 20/2022" });
  return out;
}

function vtytChecks(v: SheetVtyt, kase?: SheetCase): SheetCheck[] {
  const out: SheetCheck[] = [];
  const t = v.tender;
  out.push(!t ? { group: "APPROVAL", status: "UNKNOWN", detail: "Chưa thấy vật tư này trong danh mục thầu đã nạp.", action: "Kiểm mã vật tư (MA_VAT_TU) hoặc nạp danh mục VTYT trúng thầu." }
    : { group: "APPROVAL", status: t.status === "ACTIVE" ? "PASS" : t.status === "EXPIRED" ? "FAIL" : "UNKNOWN", detail: `Thầu ${t.status === "ACTIVE" ? "còn hiệu lực" : t.status === "EXPIRED" ? "đã hết hạn" : "chưa rõ hiệu lực"}${t.valid_to ? ` đến ${t.valid_to.split("-").reverse().join("/")}` : ""}.`, action: t.status === "EXPIRED" ? "Y lệnh sau ngày hết hạn không thanh toán theo giá thầu cũ; kiểm gói thầu mới." : undefined, source: "Danh mục VTYT trúng thầu của bệnh viện" });
  if (t) out.push({ group: "CODE_PRICE", status: t.price_bh != null || t.price != null ? "PASS" : "UNKNOWN", detail: `Giá BHYT ${money(t.price_bh ?? t.price)}${t.pay_ratio !== null && t.pay_ratio < 100 ? `, tỷ lệ thanh toán ${t.pay_ratio}%` : ""}.`, source: "Danh mục VTYT trúng thầu của bệnh viện" });
  out.push({ group: "DOC", status: "INFO", vtyt: t ?? { name: v.name }, detail: "Mức thanh toán và trần theo văn bản (xem chi tiết).", source: "TT 04/2017 (VBHN 14), TT 24/2025" });
  const links = t?.dvkt_codes ?? [];
  if (links.length) {
    const has = kase ? kase.itemCodes.some((c) => links.some((l) => codeKey(l) === codeKey(c))) : null;
    out.push({ group: "COMPANION", status: has === null ? "INFO" : has ? "PASS" : "FAIL", detail: `Chỉ thanh toán riêng khi đi kèm kỹ thuật: ${icdListText(links, 10)}.`, action: has === false ? "Thêm đúng kỹ thuật đi kèm vào ca, hoặc kiểm vật tư đã nằm trong giá kỹ thuật thì không đề nghị thanh toán riêng." : undefined, source: "Danh mục VTYT trúng thầu của bệnh viện" });
  }
  return out;
}

/** Dựng phiếu cho một dòng. Có `kase` thì kết luận theo ca và gắn kết quả quy tắc rà soát của đúng dòng này. */
export function buildPaySheet(item: SheetItem, kase?: SheetCase): PaySheet {
  let checks = item.kind === "DVKT" ? techChecks(item, kase) : item.kind === "THUOC" ? drugChecks(item, kase) : vtytChecks(item, kase);
  if (kase) for (const f of kase.findings) {
    const g = ruleGroup(f.rule_code);
    const fail: SheetCheck = { group: g, status: "FAIL", detail: `${f.label}: ${f.description}`, action: f.guide || undefined, source: f.rule_code };
    // Kết quả quy tắc thay cho dòng cùng nhóm đang ghi Đạt/Cần đáp ứng (ICD đã tự đánh giá thì giữ, chỉ thêm chi tiết).
    const i = checks.findIndex((c) => c.group === g && (c.status === "PASS" || c.status === "INFO") && g !== "ICD" && g !== "COMPANION");
    if (i >= 0) checks[i] = { ...checks[i], ...fail, dvktPay: checks[i].dvktPay, drugHits: checks[i].drugHits, vtyt: checks[i].vtyt, companions: checks[i].companions };
    else if (!(g === "ICD" && checks.some((c) => c.group === "ICD" && c.status === "FAIL"))) checks.push(fail);
  }
  const order: SheetGroup[] = ["APPROVAL", "CODE_PRICE", "ICD", "DOC", "COMPANION", "OTHER"];
  checks = checks.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  const fails = checks.filter((c) => c.status === "FAIL");
  const unknown = checks.filter((c) => c.status === "UNKNOWN" || c.status === "NO_BASIS");
  const verdict: SheetVerdict = fails.length ? "FAIL" : kase ? (unknown.length ? "UNKNOWN" : "OK") : "REQUIRE";
  const headline = fails.length ? `Chưa đủ điều kiện: ${[...new Set(fails.map((f) => lowerFirst(SHEET_GROUP_LABEL[f.group])))].join(", ")}.`
    : kase ? (unknown.length ? `Chưa kiểm được đủ: ${[...new Set(unknown.map((f) => lowerFirst(SHEET_GROUP_LABEL[f.group])))].join(", ")}.` : "Đủ điều kiện theo dữ liệu đã nhập.")
    : `BHYT thanh toán khi đáp ứng các điều kiện dưới đây.${unknown.length ? ` Chưa có căn cứ: ${[...new Set(unknown.map((f) => lowerFirst(SHEET_GROUP_LABEL[f.group])))].join(", ")}.` : ""}`;
  return { kind: item.kind, code: item.code, name: item.name, verdict, headline, checks, ...(item.kind === "DVKT" && item.qtkt?.length ? { qtkt: item.qtkt } : {}) };
}

/** Chuyển dữ liệu tra cứu (Tra cứu nhanh / Kiểm một ca) sang đầu vào của phiếu. */
export type LookupTechLite = { code: string; name: string; approved: string[]; proposed: string[]; price_bhyt: number | null; pay_conditions?: DvktPayView[]; icd_allow?: IcdPat[]; icd_deny?: IcdPat[]; icd_hints?: IcdHint[]; companions?: CompanionVtyt[]; qtkt?: QtktSummary[];
  conditions?: { dm3: string | null; robot: boolean; equivs: SheetEquiv[]; credentials: number } };
export const techToSheet = (t: LookupTechLite, code?: string): SheetTech => ({ kind: "DVKT", code: code ?? t.code, name: t.name, approved: t.approved, proposed: t.proposed, price_bhyt: t.price_bhyt, equivs: t.conditions?.equivs,
  dm3: t.conditions?.dm3 ?? null, robot: t.conditions?.robot ?? false, pay_conditions: t.pay_conditions, icd_allow: t.icd_allow, icd_deny: t.icd_deny, icd_hints: t.icd_hints, companions: t.companions, credentials: t.conditions?.credentials, qtkt: t.qtkt });
export type LookupDrugLite = { code: string; active: string; brands: string[]; routes: { route: string; hits: DrugPayHit[] }[]; star: boolean; icd_allow: IcdPat[]; icd_deny: IcdPat[]; icd_hints?: IcdHint[] };
export const drugToSheet = (d: LookupDrugLite, route?: string | null, name?: string): SheetDrug => {
  const r = (route ? d.routes.find((x) => x.route === route) : null) ?? null;
  const hits = r ? r.hits : [...new Map(d.routes.flatMap((x) => x.hits).map((h) => [`${h.list}-${h.stt}-${h.route}`, h])).values()];
  return { kind: "THUOC", code: d.code, name: name ?? d.active, in_catalog: true, hits, star: d.star, icd_allow: d.icd_allow, icd_deny: d.icd_deny, icd_hints: d.icd_hints };
};
export const vtytToSheet = (v: TenderSummary): SheetVtyt => ({ kind: "VTYT", code: v.code, name: v.name ?? v.code, tender: v });
