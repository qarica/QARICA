// Nghiệm thu đề tài NCKH và sáng kiến cải tiến (SKCT): hằng số, phiếu kiểm tra mặc định, gợi ý kết luận, xếp lịch hội đồng
// và dựng bảng Excel. Thuần hàm, không import "@/..." để dùng chung cho API, trang và test.
// Phiếu mặc định chép đúng "Phiếu kiểm tra hồ sơ và sàng lọc báo cáo đề tài NCKH / sáng kiến cải tiến" của Tổ QLCL.
// Bộ tiêu chí được CHÉP vào từng đợt khi tạo (cột criteria), nên năm sau đổi phiếu chỉ cần sửa trên đợt, không sửa code.

export const ITEM_TYPES = ["NCKH", "SKCT"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];
export const ITEM_TYPE_LABEL: Record<ItemType, string> = { NCKH: "Đề tài NCKH", SKCT: "Sáng kiến cải tiến" };
export const ITEM_TYPE_SHORT: Record<ItemType, string> = { NCKH: "NCKH", SKCT: "SKCT" };

export const CHECK_VALUES = ["DAT", "KHONG_DAT", "CAN_BS"] as const;
export type CheckValue = (typeof CHECK_VALUES)[number];
export const CHECK_LABEL: Record<CheckValue, string> = { DAT: "Đạt", KHONG_DAT: "Không đạt", CAN_BS: "Cần bổ sung" };

export const CONCLUSIONS = ["ELIGIBLE", "NEEDS_SUPPLEMENT", "INELIGIBLE"] as const;
export type Conclusion = (typeof CONCLUSIONS)[number];
export const CONCLUSION_LABEL: Record<Conclusion, string> = {
  ELIGIBLE: "Đủ điều kiện trình Hội đồng",
  NEEDS_SUPPLEMENT: "Cần chỉnh sửa, bổ sung",
  INELIGIBLE: "Không đủ điều kiện",
};
export const CONCLUSION_SHORT: Record<Conclusion, string> = { ELIGIBLE: "Đủ điều kiện", NEEDS_SUPPLEMENT: "Cần bổ sung", INELIGIBLE: "Không đủ điều kiện" };
export const CONCLUSION_TONE: Record<Conclusion, string> = { ELIGIBLE: "success", NEEDS_SUPPLEMENT: "warning", INELIGIBLE: "danger" };

export const RESULTS = ["PASS", "PASS_WITH_REVISION", "FAIL"] as const;
export type AcceptanceResult = (typeof RESULTS)[number];
export const RESULT_LABEL: Record<AcceptanceResult, string> = { PASS: "Đạt", PASS_WITH_REVISION: "Đạt, cần chỉnh sửa", FAIL: "Không đạt" };

export const CRITERIA_SECTIONS = ["FORM", "NCKH", "SKCT", "CONTENT"] as const;
export type CriteriaSection = (typeof CRITERIA_SECTIONS)[number];
export const SECTION_TITLE: Record<CriteriaSection, string> = {
  FORM: "II.1. Tiêu chí hình thức và tiến độ thời gian (áp dụng chung NCKH & SKCT)",
  NCKH: "II.2. Tiêu chí thành phần hồ sơ nghiệm thu đề tài NCKH",
  SKCT: "II.3. Tiêu chí thành phần hồ sơ sáng kiến cải tiến chất lượng (SKCT)",
  CONTENT: "III. Tiêu chí thẩm định nội dung và tính trung thực số liệu",
};

export type Criterion = {
  key: string;
  section: CriteriaSection;
  title: string;
  requirement: string; // có thể chứa {submit_deadline}, {submit_time}, {late_from}, {supplement_deadline}, {decision_ref}
  options: CheckValue[];
};

const THREE: CheckValue[] = ["DAT", "KHONG_DAT", "CAN_BS"];
const TWO: CheckValue[] = ["DAT", "KHONG_DAT"];

export const DEFAULT_CRITERIA: Criterion[] = [
  { key: "F1", section: "FORM", title: "Thời hạn nộp hồ sơ nghiệm thu", requirement: "Nộp đủ bản điện tử & bản giấy trước {submit_time} ngày {submit_deadline}. (Nộp từ {late_from} đến {supplement_deadline} ghi nhận là nộp bổ sung/muộn).", options: THREE },
  { key: "F2", section: "FORM", title: "Thể thức & Mẫu biểu báo cáo", requirement: "Sử dụng đúng Mẫu báo cáo nghiệm thu ban hành. Phông chữ chuẩn Times New Roman, không lỗi định dạng.", options: THREE },
  { key: "F3", section: "FORM", title: "Xác nhận & Chữ ký pháp lý", requirement: "Có đầy đủ chữ ký trực tiếp của Chủ nhiệm/Người phụ trách, các Thành viên và Xác nhận (chữ ký + dấu) của Trưởng Khoa/Phòng.", options: THREE },
  { key: "F4", section: "FORM", title: "Slide thuyết trình báo cáo", requirement: "Có 01 tệp Slide (.pptx) hoàn chỉnh, dung lượng phù hợp, bố cục từ 10-15 slide, thời lượng trình bày 10-15 phút.", options: THREE },
  { key: "N1", section: "NCKH", title: "Cuốn Báo cáo kết quả NCKH", requirement: "01 cuốn hoàn chỉnh bám Đặt vấn đề, 4 Chương (Tổng quan, Đối tượng & Phương pháp, Kết quả, Bàn luận), Kết luận, Kiến nghị, Tài liệu tham khảo.", options: THREE },
  { key: "N2", section: "NCKH", title: "Bảng biến số & Đạo đức NC", requirement: "Có Bảng 2.1 Biến số nghiên cứu (định nghĩa, công cụ thu thập) và Mục 2.7 Nội dung Đạo đức trong nghiên cứu y sinh.", options: THREE },
  { key: "N3", section: "NCKH", title: "Bản slide kết quả NCKH", requirement: "01 bản slide tóm tắt kết quả phản ánh chính xác mục tiêu, phương pháp chọn mẫu, cỡ mẫu và kết quả chính.", options: THREE },
  { key: "N4", section: "NCKH", title: "Minh chứng số liệu thu thập", requirement: "Có đầy đủ phiếu thu thập số liệu thô, bảng nhập liệu dữ liệu (Excel/SPSS/EpiData) và Output phân tích xử lý số liệu đính kèm.", options: THREE },
  { key: "S1", section: "SKCT", title: "Bản Báo cáo kết quả SKCT", requirement: "01 bản báo cáo theo Mẫu cải tiến chất lượng (Thông tin chung, Phân tích thực trạng, Kết quả theo mục tiêu, Thuận lợi/Khó khăn, Kết luận).", options: THREE },
  { key: "S2", section: "SKCT", title: "Phân tích thực trạng ban đầu", requirement: "Mô tả rõ Vấn đề là gì, thời điểm/ca trực xảy ra, khâu bước quy trình thường gặp và hậu quả/tầm quan trọng trước cải tiến.", options: THREE },
  { key: "S3", section: "SKCT", title: "Đánh giá kết quả Trước - Sau", requirement: "Có số liệu đo lường cụ thể đối chiếu kết quả đạt được so với mục tiêu đề án, đánh giá từng mục tiêu theo bảng Đạt/Không đạt.", options: THREE },
  { key: "S4", section: "SKCT", title: "Tác động & Khả năng nhân rộng", requirement: "Nêu rõ hiệu quả đối với chất lượng KCB, công việc hằng ngày của NVYT, sự hài lòng người bệnh và khả năng duy trì/mở rộng.", options: THREE },
  { key: "S5", section: "SKCT", title: "Tài liệu minh chứng cải tiến", requirement: "Có hình ảnh thực tế, biểu mẫu cải tiến mới, quy trình ban hành, nhật ký theo dõi hoặc số liệu đối chứng thực tế trước - sau.", options: THREE },
  { key: "C1", section: "CONTENT", title: "Sự tương thích với Đề cương duyệt", requirement: "Đúng tên đề tài/SKCT, đúng mục tiêu, phạm vi và đối tượng nghiên cứu/cải tiến đã được phê duyệt tại {decision_ref}.", options: TWO },
  { key: "C2", section: "CONTENT", title: "Tính trung thực & Chính xác số liệu", requirement: "Số liệu nhất quán giữa tóm tắt, báo cáo chính và minh chứng thô; không có dấu hiệu bịa đặt, sao chép hoặc sai lệch tính toán.", options: TWO },
  { key: "C3", section: "CONTENT", title: "Tính ứng dụng & Hiệu quả thực tế", requirement: "Kết quả NCKH/SKCT giải quyết được vấn đề thực tiễn của bệnh viện, nâng cao chất lượng KCB, an toàn người bệnh hoặc tối ưu chi phí.", options: TWO },
];

export type RoundLike = {
  submit_deadline?: string | null;
  submit_deadline_time?: string | null;
  supplement_deadline?: string | null;
  supplement_deadline_time?: string | null;
  registration_decision_ref?: string | null;
  day_start?: string | null;
  day_end?: string | null;
  lunch_start?: string | null;
  lunch_end?: string | null;
  present_minutes?: number | null;
  discuss_minutes?: number | null;
};

export const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const cleanOrNull = (v: unknown) => clean(v) || null;
export const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const isTime = (v: unknown) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v);
export const dmy = (v: string | null | undefined) => (v ? v.slice(0, 10).split("-").reverse().join("/") : "");
export const hhmm = (v: string | null | undefined) => (v ? v.slice(0, 5) : "");

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Thay {…} trong yêu cầu bằng mốc của đợt; mốc chưa nhập thì để "…" để phiếu vẫn đọc được.
export function renderRequirement(text: string, round: RoundLike) {
  const map: Record<string, string> = {
    submit_deadline: dmy(round.submit_deadline) || "…",
    submit_time: hhmm(round.submit_deadline_time).replace(":", "h") || "17h00",
    late_from: round.submit_deadline ? dmy(addDays(round.submit_deadline, 1)) : "…",
    supplement_deadline: dmy(round.supplement_deadline) || "…",
    decision_ref: clean(round.registration_decision_ref) ? `Quyết định ${clean(round.registration_decision_ref)}` : "Quyết định phê duyệt danh mục",
  };
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in map ? map[k] : m));
}

// Đọc bộ tiêu chí từ cột jsonb của đợt; bỏ dòng hỏng thay vì làm vỡ phiếu.
export function normalizeCriteria(raw: unknown): Criterion[] {
  if (!Array.isArray(raw) || !raw.length) return DEFAULT_CRITERIA;
  const out: Criterion[] = [];
  const seen = new Set<string>();
  for (const c of raw as any[]) {
    const key = clean(c?.key);
    if (!key || seen.has(key) || !(CRITERIA_SECTIONS as readonly string[]).includes(c?.section)) continue;
    const options = (Array.isArray(c.options) ? c.options : []).filter((o: unknown) => (CHECK_VALUES as readonly string[]).includes(o as string)) as CheckValue[];
    seen.add(key);
    out.push({ key, section: c.section, title: clean(c.title) || key, requirement: clean(c.requirement), options: options.length ? options : THREE });
  }
  return out.length ? out : DEFAULT_CRITERIA;
}

export function applicableCriteria(criteria: Criterion[], type: ItemType) {
  return criteria.filter((c) => c.section === "FORM" || c.section === "CONTENT" || c.section === type);
}

export type Checks = Record<string, CheckValue>;

export function sanitizeChecks(raw: unknown, criteria: Criterion[], type: ItemType): Checks {
  const out: Checks = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const c of applicableCriteria(criteria, type)) {
    const v = (raw as Record<string, unknown>)[c.key];
    if (typeof v === "string" && (c.options as string[]).includes(v)) out[c.key] = v as CheckValue;
  }
  return out;
}

export type CheckSummary = { total: number; answered: number; passed: number; missing: string[]; failing: string[]; supplement: string[]; contentFail: string[] };

export function summarizeChecks(criteria: Criterion[], checks: Checks | null | undefined, type: ItemType): CheckSummary {
  const list = applicableCriteria(criteria, type);
  const s: CheckSummary = { total: list.length, answered: 0, passed: 0, missing: [], failing: [], supplement: [], contentFail: [] };
  for (const c of list) {
    const v = checks?.[c.key];
    if (!v) { s.missing.push(c.key); continue; }
    s.answered += 1;
    if (v === "DAT") s.passed += 1;
    else if (v === "CAN_BS") s.supplement.push(c.key);
    else { s.failing.push(c.key); if (c.section === "CONTENT") s.contentFail.push(c.key); }
  }
  return s;
}

// Gợi ý kết luận theo phiếu: thẩm định nội dung KHÔNG ĐẠT → không đủ điều kiện; còn mục chưa đạt → cần bổ sung;
// tất cả Đạt → đủ điều kiện; chưa chấm hết thì chưa gợi ý. Tổ QLCL vẫn là người chọn kết luận.
export function suggestConclusion(criteria: Criterion[], checks: Checks | null | undefined, type: ItemType): Conclusion | null {
  const s = summarizeChecks(criteria, checks, type);
  if (s.contentFail.length) return "INELIGIBLE";
  if (s.missing.length) return null;
  if (s.failing.length || s.supplement.length) return "NEEDS_SUPPLEMENT";
  return "ELIGIBLE";
}

// Ràng buộc khi lưu kết luận. "Đủ điều kiện" chỉ khi mọi tiêu chí áp dụng đều Đạt (đúng nghĩa đưa vào danh sách chính thức).
export function validateConclusion(input: { conclusion: Conclusion | null; criteria: Criterion[]; checks: Checks; type: ItemType; supplement_request?: string | null; ineligible_reason?: string | null }): string | null {
  const { conclusion } = input;
  if (!conclusion) return null;
  if (conclusion === "ELIGIBLE") {
    const s = summarizeChecks(input.criteria, input.checks, input.type);
    if (s.missing.length) return `Còn ${s.missing.length} tiêu chí chưa kiểm tra (${s.missing.join(", ")}), chưa kết luận đủ điều kiện được.`;
    if (s.failing.length || s.supplement.length) return `Tiêu chí ${[...s.failing, ...s.supplement].join(", ")} chưa Đạt, không kết luận đủ điều kiện được.`;
  }
  if (conclusion === "NEEDS_SUPPLEMENT" && !clean(input.supplement_request)) return "Ghi các nội dung yêu cầu bổ sung/chỉnh sửa.";
  if (conclusion === "INELIGIBLE" && !clean(input.ineligible_reason)) return "Ghi lý do không đủ điều kiện.";
  return null;
}

// Giờ Việt Nam của mốc "ngày + giờ" → mili giây UTC.
function vnInstant(date: string, time: string | null | undefined) {
  const t = hhmm(time) || "17:00";
  return Date.parse(`${date}T${t}:00+07:00`);
}

// Gợi ý cho tiêu chí "Thời hạn nộp": đúng hạn → Đạt; trong thời gian bổ sung → Cần bổ sung (nộp muộn); sau hạn bổ sung → Không đạt.
export function suggestDeadlineCheck(submittedAt: string | null | undefined, round: RoundLike): CheckValue | null {
  if (!submittedAt || !round.submit_deadline) return null;
  const at = Date.parse(submittedAt);
  if (Number.isNaN(at)) return null;
  if (at <= vnInstant(round.submit_deadline, round.submit_deadline_time)) return "DAT";
  if (round.supplement_deadline && at <= vnInstant(round.supplement_deadline, round.supplement_deadline_time)) return "CAN_BS";
  return "KHONG_DAT";
}

export const toMinutes = (t: string | null | undefined) => {
  const v = hhmm(t);
  if (!v) return null;
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
};
export const fromMinutes = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export type Slot = { id: string; order: number; start: string; end: string; overflow: boolean };

// Xếp giờ báo cáo cho một hội đồng: lần lượt theo thứ tự, mỗi hồ sơ = trình bày + trao đổi; không cắt ngang giờ nghỉ trưa;
// hồ sơ kết thúc sau giờ kết thúc buổi được đánh dấu overflow để Tổ QLCL thấy và điều chỉnh.
export function buildSchedule(ids: string[], round: RoundLike, startOverride?: string | null): Slot[] {
  const len = Math.max(1, (round.present_minutes ?? 15) + (round.discuss_minutes ?? 15));
  const dayStart = toMinutes(startOverride) ?? toMinutes(round.day_start) ?? 8 * 60;
  const dayEnd = toMinutes(round.day_end) ?? 17 * 60;
  const ls = toMinutes(round.lunch_start);
  const le = toMinutes(round.lunch_end);
  let cur = dayStart;
  return ids.map((id, i) => {
    if (ls !== null && le !== null && cur < le && cur + len > ls) cur = Math.max(cur, le);
    const start = cur;
    const end = cur + len;
    cur = end;
    return { id, order: i + 1, start: fromMinutes(start), end: fromMinutes(end), overflow: end > dayEnd };
  });
}

// Sức chứa một hội đồng trong ngày (số hồ sơ), dùng để báo khi tổng hồ sơ vượt khung giờ.
export function councilCapacity(round: RoundLike) {
  const ids = Array.from({ length: 200 }, (_, i) => String(i));
  return buildSchedule(ids, round).filter((s) => !s.overflow).length;
}

// Chia hồ sơ đủ điều kiện chưa có hội đồng: NCKH trước, rồi SKCT; mỗi hồ sơ vào hội đồng đang ít hồ sơ nhất.
export function distributeToCouncils(items: { id: string; item_type: ItemType; council_id: string | null; reg_code?: string | null }[], councilIds: string[]) {
  const counts = new Map(councilIds.map((c) => [c, 0]));
  for (const it of items) if (it.council_id && counts.has(it.council_id)) counts.set(it.council_id, (counts.get(it.council_id) ?? 0) + 1);
  const pending = items.filter((it) => !it.council_id || !counts.has(it.council_id))
    .sort((a, b) => (a.item_type === b.item_type ? String(a.reg_code ?? "").localeCompare(String(b.reg_code ?? ""), "vi", { numeric: true }) : a.item_type === "NCKH" ? -1 : 1));
  const out: { id: string; council_id: string }[] = [];
  for (const it of pending) {
    if (!councilIds.length) break;
    const target = councilIds.reduce((best, c) => ((counts.get(c) ?? 0) < (counts.get(best) ?? 0) ? c : best), councilIds[0]);
    counts.set(target, (counts.get(target) ?? 0) + 1);
    out.push({ id: it.id, council_id: target });
  }
  return out;
}

export type ItemRow = {
  id: string; item_type: ItemType; reg_code: string | null; title: string; department_id: string | null; department_text: string | null;
  lead_name: string | null; members: string | null; submitted_at: string | null; submit_email: boolean; submit_paper: boolean;
  checks: Checks; check_note: string | null; conclusion: Conclusion | null; supplement_request: string | null; ineligible_reason: string | null;
  checked_by_name: string | null; checked_on: string | null; council_id: string | null; present_order: number | null; slot_start: string | null; slot_end: string | null;
  acceptance_result: AcceptanceResult | null; acceptance_note: string | null;
  implement_period?: string | null; funding_source?: string | null; meeting_date?: string | null; meeting_time?: string | null; meeting_location?: string | null;
  presenter?: string | null; present_count?: number | null; absent_count?: number | null; council_comments?: string | null; council_conclusion?: string | null;
  minutes_saved_at?: string | null; decision_no?: string | null; decision_date?: string | null;
};
// Thành phần hội đồng nằm ở bảng research_acceptance_council_members (xem research-acceptance-scoring.ts).
export type CouncilRow = { id: string; name: string; location: string | null; sort_order: number };

export const ITEM_SELECT = "id,round_id,item_type,reg_code,title,department_id,department_text,lead_name,members,submitted_at,submit_email,submit_paper,checks,check_note,conclusion,supplement_request,ineligible_reason,checked_by_name,checked_on,council_id,present_order,slot_start,slot_end,acceptance_result,acceptance_note,implement_period,funding_source,meeting_date,meeting_time,meeting_location,presenter,present_count,absent_count,council_comments,council_conclusion,minutes_saved_at,decision_no,decision_date,updated_at";
export const COUNCIL_SELECT = "id,round_id,name,location,sort_order";
export const ROUND_SELECT = "id,work_year,title,plan_ref,notice_ref,registration_decision_ref,submit_email,target_nckh,target_skct,confirm_date,submit_deadline,submit_deadline_time,review_notice_date,supplement_deadline,supplement_deadline_time,official_list_date,screening_cutoff_date,session_date,day_start,day_end,lunch_start,lunch_end,present_minutes,discuss_minutes,arrive_before_minutes,criteria,score_forms,council_decision_ref,council_decision_date,decision_settings,status,note,updated_at";

// Thứ tự hiển thị: NCKH trước, rồi theo mã số (so sánh số tự nhiên), rồi tên.
export function sortItems<T extends { item_type: ItemType; reg_code: string | null; title: string }>(rows: T[]) {
  return [...rows].sort((a, b) => (a.item_type !== b.item_type ? (a.item_type === "NCKH" ? -1 : 1) : String(a.reg_code ?? "~").localeCompare(String(b.reg_code ?? "~"), "vi", { numeric: true }) || a.title.localeCompare(b.title, "vi")));
}

export function councilOrder<T extends { present_order: number | null; reg_code: string | null; item_type: ItemType; title: string }>(rows: T[]) {
  return [...rows].sort((a, b) => ((a.present_order ?? 9999) - (b.present_order ?? 9999)) || (sortItems([a, b])[0] === a ? -1 : 1));
}

// Dán danh sách từ Excel: mỗi dòng "Mã số | Tên | Loại | Khoa/Phòng | Chủ nhiệm" (tab hoặc |). Loại: NCKH / SKCT (hoặc chữ "đề tài", "sáng kiến").
export type PastedRow = { line: number; reg_code: string | null; title: string; item_type: ItemType | null; department: string | null; lead_name: string | null; error: string | null };
export function parsePastedList(text: string): PastedRow[] {
  const out: PastedRow[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const cells = (raw.includes("\t") ? raw.split("\t") : raw.split("|")).map((c) => c.trim());
    if (i === 0 && /m[ãa]\s*s[ốo]/i.test(cells[0] || "") && /t[êe]n/i.test(cells[1] || "")) return; // dòng tiêu đề
    const typeRaw = (cells[2] || "").toLowerCase();
    const item_type: ItemType | null = /nckh|đề tài|de tai|nghiên cứu/.test(typeRaw) ? "NCKH" : /skct|sáng kiến|sang kien|cải tiến/.test(typeRaw) ? "SKCT" : null;
    const title = cells[1] || "";
    out.push({ line: i + 1, reg_code: cells[0] || null, title, item_type, department: cells[3] || null, lead_name: cells[4] || null, error: !title ? "Thiếu tên đề tài/sáng kiến" : !item_type ? "Cột Loại cần ghi NCKH hoặc SKCT" : null });
  });
  return out;
}

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
// Khớp tên khoa gõ tay với danh mục khoa/phòng: trùng hẳn trước, sau đó chứa nhau; không khớp duy nhất thì bỏ trống.
export function matchDepartment(name: string | null | undefined, departments: { id: string; name: string; short_name?: string | null }[]) {
  const n = name ? norm(name) : "";
  if (!n) return null;
  const exact = departments.filter((d) => norm(d.name) === n || (d.short_name && norm(d.short_name) === n));
  if (exact.length === 1) return exact[0].id;
  const loose = departments.filter((d) => norm(d.name).includes(n) || n.includes(norm(d.name)));
  return loose.length === 1 ? loose[0].id : null;
}

export type SheetCell = { value: string | number | null; fontWeight?: "bold"; wrap?: boolean; columnSpan?: number; backgroundColor?: string; type?: NumberConstructor; align?: "center" };
export type Sheet = { sheet: string; data: SheetCell[][]; columns: { width: number }[]; stickyRowsCount?: number };

const H = (value: string): SheetCell => ({ value, fontWeight: "bold", backgroundColor: "#E5E7EB", wrap: true, align: "center" });

// Phụ lục "Bảng tổng hợp kết quả sàng lọc và danh sách SKCT, NCKH đủ điều kiện trình Hội đồng nghiệm thu".
export function buildAppendixSheet(input: { roundTitle: string; caption: string; items: ItemRow[]; deptName: (it: ItemRow) => string; councilName: (id: string | null) => string }): Sheet {
  const cols = 7;
  const body: SheetCell[][] = input.items.length
    ? sortItems(input.items).map((it, i) => [
        { value: i + 1, type: Number },
        { value: it.reg_code || "" },
        { value: it.title, wrap: true },
        { value: ITEM_TYPE_SHORT[it.item_type] },
        { value: input.deptName(it), wrap: true },
        { value: it.conclusion ? CONCLUSION_SHORT[it.conclusion] : "Chưa kiểm tra", wrap: true },
        { value: input.councilName(it.council_id) },
      ])
    : [[{ value: "Chưa có hồ sơ.", columnSpan: cols }]];
  return {
    sheet: "Phụ lục tổng hợp",
    data: [
      [{ value: "BẢNG TỔNG HỢP KẾT QUẢ SÀNG LỌC VÀ DANH SÁCH SKCT, NCKH ĐỦ ĐIỀU KIỆN TRÌNH HỘI ĐỒNG NGHIỆM THU", fontWeight: "bold", columnSpan: cols, wrap: true }],
      [{ value: input.caption, columnSpan: cols, wrap: true }],
      ["STT", "Mã số", "Tên Đề tài / Sáng kiến cải tiến", "Loại hình", "Khoa / Phòng chủ trì", "Kết quả kiểm duyệt", "Hội đồng phân bổ"].map(H),
      ...body,
    ],
    columns: [6, 14, 56, 11, 26, 20, 16].map((width) => ({ width })),
    stickyRowsCount: 3,
  };
}

// Lịch báo cáo theo hội đồng (mỗi hội đồng một khối).
export function buildScheduleSheet(input: { councils: CouncilRow[]; items: ItemRow[]; deptName: (it: ItemRow) => string; sessionLabel: string; councilLine?: (c: CouncilRow) => string }): Sheet {
  const cols = 8;
  const data: SheetCell[][] = [[{ value: `LỊCH BÁO CÁO NGHIỆM THU ${input.sessionLabel}`.trim(), fontWeight: "bold", columnSpan: cols, wrap: true }]];
  for (const c of [...input.councils].sort((a, b) => a.sort_order - b.sort_order)) {
    const line = input.councilLine?.(c) ?? "";
    data.push([{ value: `${c.name}${c.location ? ` - ${c.location}` : ""}${line ? ` - ${line}` : ""}`, fontWeight: "bold", columnSpan: cols, wrap: true }]);
    data.push(["Thứ tự", "Giờ", "Mã số", "Tên Đề tài / Sáng kiến", "Loại hình", "Khoa / Phòng", "Chủ nhiệm", "Kết quả nghiệm thu"].map(H));
    const rows = councilOrder(input.items.filter((it) => it.council_id === c.id));
    if (!rows.length) data.push([{ value: "Chưa phân bổ hồ sơ.", columnSpan: cols }]);
    rows.forEach((it, i) => data.push([
      { value: it.present_order ?? i + 1, type: Number },
      { value: it.slot_start ? `${hhmm(it.slot_start)} - ${hhmm(it.slot_end)}` : "" },
      { value: it.reg_code || "" },
      { value: it.title, wrap: true },
      { value: ITEM_TYPE_SHORT[it.item_type] },
      { value: input.deptName(it), wrap: true },
      { value: it.lead_name || "", wrap: true },
      { value: it.acceptance_result ? RESULT_LABEL[it.acceptance_result] : "" },
    ]));
  }
  return { sheet: "Lịch báo cáo", data, columns: [8, 14, 14, 52, 10, 24, 24, 18].map((width) => ({ width })) };
}

// Chi tiết phiếu kiểm tra: mỗi hồ sơ một dòng, mỗi tiêu chí một cột.
export function buildChecklistSheet(input: { criteria: Criterion[]; items: ItemRow[]; deptName: (it: ItemRow) => string }): Sheet {
  const crit = input.criteria;
  const header = ["STT", "Mã số", "Tên", "Loại", "Khoa / Phòng", "Chủ nhiệm", "Nộp lúc", "Điện tử", "Giấy", ...crit.map((c) => `${c.key}. ${c.title}`), "Kết luận", "Yêu cầu bổ sung / Lý do", "Cán bộ kiểm tra", "Ngày kiểm tra"];
  const fmtAt = (v: string | null) => (v ? new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(v)) : "");
  const body: SheetCell[][] = sortItems(input.items).map((it, i) => [
    { value: i + 1, type: Number },
    { value: it.reg_code || "" },
    { value: it.title, wrap: true },
    { value: ITEM_TYPE_SHORT[it.item_type] },
    { value: input.deptName(it), wrap: true },
    { value: it.lead_name || "" },
    { value: fmtAt(it.submitted_at) },
    { value: it.submit_email ? "Có" : "" },
    { value: it.submit_paper ? "Có" : "" },
    ...crit.map((c) => ({ value: applicableCriteria([c], it.item_type).length ? (it.checks?.[c.key] ? CHECK_LABEL[it.checks[c.key]] : "") : "—" })),
    { value: it.conclusion ? CONCLUSION_SHORT[it.conclusion] : "Chưa kiểm tra" },
    { value: it.conclusion === "INELIGIBLE" ? it.ineligible_reason || "" : it.supplement_request || "", wrap: true },
    { value: it.checked_by_name || "" },
    { value: dmy(it.checked_on) },
  ]);
  return { sheet: "Chi tiết phiếu kiểm tra", data: [header.map(H), ...body], columns: [6, 12, 44, 8, 22, 20, 16, 8, 8, ...crit.map(() => 14), 18, 40, 18, 12].map((width) => ({ width })), stickyRowsCount: 1 };
}

export function acceptanceExcelFileName(year: number | string) {
  return `nghiem-thu-nckh-skct-${String(year).replace(/[^0-9]/g, "")}.xlsx`;
}

// Mốc thời gian của đợt để vẽ dòng tiến độ (thứ tự đúng như thông báo).
export function roundMilestones(r: { confirm_date?: string | null; submit_deadline?: string | null; review_notice_date?: string | null; supplement_deadline?: string | null; official_list_date?: string | null; session_date?: string | null }) {
  return [
    { key: "confirm", date: r.confirm_date ?? null, label: "Xác nhận tên đề tài, chủ nhiệm, thành viên" },
    { key: "submit", date: r.submit_deadline ?? null, label: "Hạn nộp báo cáo, slide, minh chứng" },
    { key: "review", date: r.review_notice_date ?? null, label: "Thông báo nội dung cần chỉnh sửa, bổ sung" },
    { key: "supplement", date: r.supplement_deadline ?? null, label: "Hạn nộp hồ sơ bổ sung" },
    { key: "official", date: r.official_list_date ?? null, label: "Gửi danh sách chính thức cho Hội đồng" },
    { key: "session", date: r.session_date ?? null, label: "Báo cáo nghiệm thu trước Hội đồng" },
  ];
}

// Đọc và kiểm tra dữ liệu đợt từ form (dùng chung cho tạo mới và sửa). partial=true: chỉ xét các khóa có trong body.
const ROUND_DATE_KEYS = ["confirm_date", "submit_deadline", "review_notice_date", "supplement_deadline", "official_list_date", "screening_cutoff_date", "session_date", "council_decision_date"] as const;
const ROUND_TIME_KEYS = ["submit_deadline_time", "supplement_deadline_time", "day_start", "day_end", "lunch_start", "lunch_end"] as const;
const ROUND_TEXT_KEYS = ["plan_ref", "notice_ref", "registration_decision_ref", "council_decision_ref", "submit_email", "note"] as const;
const ROUND_INT_KEYS = ["target_nckh", "target_skct"] as const;
const ROUND_MIN_KEYS = { present_minutes: [1, 120], discuss_minutes: [0, 120], arrive_before_minutes: [0, 240] } as const;

export function parseRoundInput(body: Record<string, unknown>, partial: boolean): { patch: Record<string, unknown>; error: string | null } {
  const patch: Record<string, unknown> = {};
  const has = (k: string) => !partial || body[k] !== undefined;
  if (has("title")) { const t = clean(body.title); if (!t) return { patch, error: "Nhập tên đợt nghiệm thu." }; patch.title = t.slice(0, 300); }
  if (has("work_year")) { const y = Number(body.work_year); if (!Number.isInteger(y) || y < 2000 || y > 2100) return { patch, error: "Năm không hợp lệ." }; patch.work_year = y; }
  for (const k of ROUND_TEXT_KEYS) if (body[k] !== undefined) patch[k] = cleanOrNull(body[k]);
  for (const k of ROUND_DATE_KEYS) if (body[k] !== undefined) { const v = cleanOrNull(body[k]); if (v && !isDate(v)) return { patch, error: "Ngày không hợp lệ." }; patch[k] = v; }
  for (const k of ROUND_TIME_KEYS) if (body[k] !== undefined) {
    const v = cleanOrNull(body[k]);
    if (v && !isTime(v)) return { patch, error: "Giờ không hợp lệ (hh:mm)." };
    if (!v && k !== "lunch_start" && k !== "lunch_end") continue; // giờ bắt buộc: bỏ trống thì giữ mặc định
    patch[k] = v;
  }
  for (const k of ROUND_INT_KEYS) if (body[k] !== undefined) { const v = body[k] === null || body[k] === "" ? null : Number(body[k]); if (v !== null && (!Number.isInteger(v) || v < 0)) return { patch, error: "Số lượng đăng ký không hợp lệ." }; patch[k] = v; }
  for (const [k, [lo, hi]] of Object.entries(ROUND_MIN_KEYS)) if (body[k] !== undefined && body[k] !== null && body[k] !== "") { const v = Number(body[k]); if (!Number.isInteger(v) || v < lo || v > hi) return { patch, error: "Số phút không hợp lệ." }; patch[k] = v; }
  if (body.status !== undefined) { if (body.status !== "OPEN" && body.status !== "CLOSED") return { patch, error: "Trạng thái đợt không hợp lệ." }; patch.status = body.status; }
  const ds = toMinutes((patch.day_start as string) ?? null), de = toMinutes((patch.day_end as string) ?? null);
  if (ds !== null && de !== null && de <= ds) return { patch, error: "Giờ kết thúc phải sau giờ bắt đầu." };
  if (("lunch_start" in patch) !== ("lunch_end" in patch) && !partial) return { patch, error: "Nhập đủ giờ nghỉ trưa (bắt đầu và kết thúc) hoặc bỏ trống cả hai." };
  if ("lunch_start" in patch || "lunch_end" in patch) {
    const ls = patch.lunch_start as string | null | undefined, le = patch.lunch_end as string | null | undefined;
    if (Boolean(ls) !== Boolean(le)) return { patch, error: "Nhập đủ giờ nghỉ trưa (bắt đầu và kết thúc) hoặc bỏ trống cả hai." };
    if (ls && le && (toMinutes(le) ?? 0) <= (toMinutes(ls) ?? 0)) return { patch, error: "Giờ nghỉ trưa kết thúc phải sau giờ bắt đầu." };
  }
  if (patch.submit_deadline && patch.supplement_deadline && String(patch.supplement_deadline) < String(patch.submit_deadline)) return { patch, error: "Hạn bổ sung phải sau hạn nộp." };
  return { patch, error: null };
}

// Đọc và kiểm tra thông tin hồ sơ (không gồm phiếu kiểm tra).
export function parseItemInfo(body: Record<string, unknown>, partial: boolean): { patch: Record<string, unknown>; error: string | null } {
  const patch: Record<string, unknown> = {};
  const has = (k: string) => !partial || body[k] !== undefined;
  if (has("title")) { const t = clean(body.title); if (!t) return { patch, error: "Nhập tên đề tài/sáng kiến." }; patch.title = t.slice(0, 500); }
  if (has("item_type")) { if (!(ITEM_TYPES as readonly string[]).includes(body.item_type as string)) return { patch, error: "Chọn loại hình NCKH hoặc SKCT." }; patch.item_type = body.item_type; }
  for (const k of ["reg_code", "department_text", "lead_name", "members", "check_note", "checked_by_name", "acceptance_note"]) if (body[k] !== undefined) patch[k] = cleanOrNull(body[k]);
  if (body.department_id !== undefined) patch.department_id = cleanOrNull(body.department_id);
  if (body.submit_email !== undefined) patch.submit_email = body.submit_email === true;
  if (body.submit_paper !== undefined) patch.submit_paper = body.submit_paper === true;
  if (body.submitted_at !== undefined) { const v = cleanOrNull(body.submitted_at); if (v && Number.isNaN(Date.parse(v))) return { patch, error: "Thời gian nộp không hợp lệ." }; patch.submitted_at = v ? new Date(v).toISOString() : null; }
  if (body.checked_on !== undefined) { const v = cleanOrNull(body.checked_on); if (v && !isDate(v)) return { patch, error: "Ngày kiểm tra không hợp lệ." }; patch.checked_on = v; }
  if (body.acceptance_result !== undefined) { const v = cleanOrNull(body.acceptance_result); if (v && !(RESULTS as readonly string[]).includes(v)) return { patch, error: "Kết quả nghiệm thu không hợp lệ." }; patch.acceptance_result = v; }
  return { patch, error: null };
}

// Giờ báo cáo nhập tay "hh:mm" (Việt Nam) cho thời điểm nộp: ghép ngày + giờ thành ISO có múi giờ +07.
export function vnDateTimeToIso(date: string, time: string) {
  if (!isDate(date)) return null;
  const t = isTime(time) ? hhmm(time) : "00:00";
  return new Date(`${date}T${t}:00+07:00`).toISOString();
}
export function isoToVnParts(iso: string | null | undefined) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}
