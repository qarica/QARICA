// Nghiệm thu NCKH/SKCT, phần chấm điểm: phiếu chấm theo loại hình, thang xếp loại, thành phần hội đồng,
// tính điểm trung bình, câu kết luận tự sinh và mẫu quyết định công nhận. Thuần hàm, dùng chung cho API, trang, bản in và test.
// Phiếu chấm và thang xếp loại được CHÉP vào từng đợt (cột score_forms) nên năm sau đổi phiếu chỉ cần sửa trên đợt.

import { clean, cleanOrNull, dmy, isDate, isTime, type CouncilRow, type ItemRow, type ItemType } from "./research-acceptance";

export type ScoreLeaf = { key: string; title: string; max: number };
export type ScoreGroup = { key: string; title: string; max: number; items: ScoreLeaf[] };
export type GradeBand = { min: number; label: string; pass: boolean };
export type ScoreForm = { title: string; max: number; groups: ScoreGroup[]; bands: GradeBand[] };
export type ScoreForms = Record<ItemType, ScoreForm>;

// Phiếu mặc định theo mẫu Hội đồng nghiệm thu đã dùng: SKCT 3 tiêu chuẩn (100 điểm), NCKH 4 tiêu chuẩn (60 điểm).
export const DEFAULT_SCORE_FORMS: ScoreForms = {
  SKCT: {
    title: "Bảng chấm điểm Sáng kiến cải tiến",
    max: 100,
    groups: [
      { key: "I", title: "Hiệu quả đạt được", max: 50, items: [
        { key: "1.1", title: "Hiệu quả về kinh tế / tiết kiệm chi phí, thời gian", max: 10 },
        { key: "1.2", title: "Hiệu quả về chất lượng phục vụ và an toàn người bệnh", max: 10 },
        { key: "1.3", title: "Hiệu quả chuyên môn, quản lý và cải tiến quy trình thực tế", max: 30 },
      ] },
      { key: "II", title: "Phạm vi áp dụng", max: 20, items: [
        { key: "2.1", title: "Phạm vi áp dụng hiệu quả tại khoa/phòng trực tiếp thực hiện", max: 10 },
        { key: "2.2", title: "Khả năng nhân rộng trong toàn Bệnh viện / liên khoa", max: 10 },
      ] },
      { key: "III", title: "Tính mới, sáng tạo", max: 30, items: [
        { key: "3.1", title: "Tính mới của giải pháp so với quy trình hiện hành", max: 10 },
        { key: "3.2", title: "Tính sáng tạo, phù hợp điều kiện thực tế tại đơn vị", max: 10 },
        { key: "3.3", title: "Tính khoa học, hoàn thiện hồ sơ và trình bày báo cáo", max: 10 },
      ] },
    ],
    bands: [
      { min: 80, label: "Xuất sắc", pass: true },
      { min: 65, label: "Tốt", pass: true },
      { min: 55, label: "Hoàn thành", pass: true },
      { min: 0, label: "Không công nhận", pass: false },
    ],
  },
  NCKH: {
    title: "Bảng chấm điểm Đề tài Nghiên cứu khoa học",
    max: 60,
    groups: [
      { key: "1", title: "Mức độ đáp ứng", max: 20, items: [] },
      { key: "2", title: "Ý nghĩa khoa học", max: 15, items: [] },
      { key: "3", title: "Khả năng áp dụng", max: 15, items: [] },
      { key: "4", title: "Quản lý tài chính", max: 10, items: [] },
    ],
    bands: [
      { min: 55, label: "Nghiệm thu, đánh giá tốt", pass: true },
      { min: 40, label: "Nghiệm thu, đánh giá khá", pass: true },
      { min: 30, label: "Nghiệm thu, đánh giá đạt", pass: true },
      { min: 0, label: "Không nghiệm thu", pass: false },
    ],
  },
};

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v.replace(",", ".")) : NaN);
const round2 = (n: number) => Math.round(n * 100) / 100;

// Ô chấm điểm của phiếu: mục con của từng tiêu chuẩn; tiêu chuẩn không có mục con thì chấm thẳng tiêu chuẩn.
export function scoreLeaves(form: ScoreForm): ScoreLeaf[] {
  return form.groups.flatMap((g) => (g.items.length ? g.items : [{ key: g.key, title: g.title, max: g.max }]));
}

// Kiểm tra một phiếu (dùng khi lưu thiết lập đợt): mã không trùng, điểm mục con cộng đúng điểm tiêu chuẩn, tiêu chuẩn cộng đúng tổng.
export function validateScoreForm(form: ScoreForm): string | null {
  if (!form.groups.length) return "Phiếu chấm cần ít nhất 1 tiêu chuẩn.";
  const keys = new Set<string>();
  for (const g of form.groups) {
    if (!g.title) return "Mỗi tiêu chuẩn cần có tên.";
    if (!(g.max > 0)) return `Tiêu chuẩn "${g.title}" cần điểm tối đa lớn hơn 0.`;
    for (const k of [g.key, ...g.items.map((i) => i.key)]) { if (!k) return "Mỗi tiêu chuẩn, mục chấm cần có số thứ tự."; if (keys.has(k)) return `Số thứ tự "${k}" bị trùng.`; keys.add(k); }
    if (g.items.length) {
      for (const i of g.items) { if (!i.title) return `Mục chấm ${i.key} cần có nội dung.`; if (!(i.max > 0)) return `Mục chấm ${i.key} cần điểm tối đa lớn hơn 0.`; }
      const sum = round2(g.items.reduce((s, i) => s + i.max, 0));
      if (sum !== round2(g.max)) return `Các mục của tiêu chuẩn "${g.title}" cộng ${sum} điểm, khác điểm tối đa ${g.max}.`;
    }
  }
  const total = round2(form.groups.reduce((s, g) => s + g.max, 0));
  if (total !== round2(form.max)) return `Các tiêu chuẩn cộng ${total} điểm, khác tổng điểm ${form.max}.`;
  if (!form.bands.length) return "Cần ít nhất 1 mức xếp loại.";
  for (const b of form.bands) { if (!b.label) return "Mỗi mức xếp loại cần có tên."; if (!(b.min >= 0) || b.min > form.max) return `Ngưỡng của mức "${b.label}" phải từ 0 đến ${form.max}.`; }
  if (new Set(form.bands.map((b) => b.min)).size !== form.bands.length) return "Hai mức xếp loại không được cùng ngưỡng điểm.";
  if (!form.bands.some((b) => b.min === 0)) return "Cần một mức xếp loại có ngưỡng 0 (điểm thấp nhất).";
  return null;
}

function normalizeForm(raw: any, fallback: ScoreForm): ScoreForm {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.groups) || !raw.groups.length) return fallback;
  const groups: ScoreGroup[] = raw.groups.map((g: any) => ({
    key: clean(g?.key), title: clean(g?.title), max: num(g?.max),
    items: (Array.isArray(g?.items) ? g.items : []).map((i: any) => ({ key: clean(i?.key), title: clean(i?.title), max: num(i?.max) })),
  }));
  const bands: GradeBand[] = (Array.isArray(raw.bands) ? raw.bands : []).map((b: any) => ({ min: num(b?.min), label: clean(b?.label), pass: b?.pass === true }))
    .sort((a: GradeBand, b: GradeBand) => b.min - a.min);
  const form: ScoreForm = { title: clean(raw.title) || fallback.title, max: num(raw.max), groups, bands };
  return validateScoreForm(form) ? fallback : form;
}

// Đọc phiếu chấm của đợt; loại hình chưa thiết lập (hoặc dữ liệu hỏng) dùng phiếu mặc định.
export function normalizeScoreForms(raw: unknown): ScoreForms {
  const r = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  return { SKCT: normalizeForm(r.SKCT, DEFAULT_SCORE_FORMS.SKCT), NCKH: normalizeForm(r.NCKH, DEFAULT_SCORE_FORMS.NCKH) };
}

// Đọc phiếu chấm gửi lên khi sửa thiết lập (báo lỗi thay vì lặng lẽ dùng mặc định).
export function parseScoreFormsInput(raw: unknown): { forms: ScoreForms | null; error: string | null } {
  if (!raw || typeof raw !== "object") return { forms: null, error: "Thiết lập phiếu chấm không hợp lệ." };
  const out: Partial<ScoreForms> = {};
  for (const t of ["SKCT", "NCKH"] as ItemType[]) {
    const f = (raw as any)[t];
    if (!f || !Array.isArray(f.groups)) return { forms: null, error: `Thiếu phiếu chấm ${t}.` };
    const form: ScoreForm = {
      title: clean(f.title) || DEFAULT_SCORE_FORMS[t].title,
      max: num(f.max),
      groups: f.groups.map((g: any) => ({ key: clean(g?.key), title: clean(g?.title), max: num(g?.max), items: (Array.isArray(g?.items) ? g.items : []).map((i: any) => ({ key: clean(i?.key), title: clean(i?.title), max: num(i?.max) })) })),
      bands: (Array.isArray(f.bands) ? f.bands : []).map((b: any) => ({ min: num(b?.min), label: clean(b?.label), pass: b?.pass === true })).sort((a: GradeBand, b: GradeBand) => b.min - a.min),
    };
    const err = validateScoreForm(form);
    if (err) return { forms: null, error: `Phiếu ${t}: ${err}` };
    out[t] = form;
  }
  return { forms: out as ScoreForms, error: null };
}

// Kiểm tra điểm một phiếu chấm: phải chấm đủ mọi ô, mỗi ô từ 0 đến điểm tối đa, tối đa 2 chữ số thập phân.
export function validateScores(form: ScoreForm, raw: unknown): { scores: Record<string, number>; total: number; error: string | null } {
  const scores: Record<string, number> = {};
  const src = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  for (const leaf of scoreLeaves(form)) {
    const v = num(src[leaf.key]);
    if (!Number.isFinite(v)) return { scores, total: 0, error: `Chưa chấm mục ${leaf.key}. ${leaf.title}.` };
    if (v < 0 || v > leaf.max) return { scores, total: 0, error: `Điểm mục ${leaf.key} phải từ 0 đến ${leaf.max}.` };
    if (round2(v) !== v) return { scores, total: 0, error: `Điểm mục ${leaf.key} chỉ lấy tối đa 2 chữ số thập phân.` };
    scores[leaf.key] = v;
  }
  return { scores, total: round2(Object.values(scores).reduce((s, n) => s + n, 0)), error: null };
}

export function groupTotal(group: ScoreGroup, scores: Record<string, number> | null | undefined) {
  const keys = group.items.length ? group.items.map((i) => i.key) : [group.key];
  if (!scores || keys.some((k) => typeof scores[k] !== "number")) return null;
  return round2(keys.reduce((s, k) => s + (scores[k] as number), 0));
}

export function gradeFor(form: ScoreForm, score: number | null): GradeBand | null {
  if (score === null || !Number.isFinite(score)) return null;
  return [...form.bands].sort((a, b) => b.min - a.min).find((b) => score >= b.min) ?? null;
}

export const bandsText = (form: ScoreForm) => {
  const sorted = [...form.bands].sort((a, b) => b.min - a.min);
  return sorted.map((b, i) => {
    const upper = i === 0 ? form.max : sorted[i - 1].min;
    return b.min === 0 ? `Dưới ${upper}: ${b.label}` : i === 0 ? `${b.min}–${upper}: ${b.label}` : `${b.min} đến dưới ${upper}: ${b.label}`;
  }).join(" | ");
};

export const fmtScore = (n: number | null | undefined) => (n === null || n === undefined || !Number.isFinite(n) ? "" : String(round2(n)).replace(".", ","));

// ---------- Thành phần hội đồng ----------
export const MEMBER_ROLES = ["CHAIR", "VICE_CHAIR", "MEMBER", "SECRETARY"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
export const MEMBER_ROLE_LABEL: Record<MemberRole, string> = { CHAIR: "Chủ tịch", VICE_CHAIR: "Phó chủ tịch", MEMBER: "Thành viên", SECRETARY: "Thư ký" };
export type MemberRow = { id: string; council_id: string; full_name: string; role: MemberRole; is_scorer: boolean; sort_order: number };
export const MEMBER_SELECT = "id,council_id,full_name,role,is_scorer,sort_order";
const ROLE_RANK: Record<MemberRole, number> = { CHAIR: 0, VICE_CHAIR: 1, MEMBER: 2, SECRETARY: 3 };

export function sortMembers<T extends { role: MemberRole; sort_order: number; full_name: string }>(rows: T[]) {
  return [...rows].sort((a, b) => ROLE_RANK[a.role] - ROLE_RANK[b.role] || a.sort_order - b.sort_order || a.full_name.localeCompare(b.full_name, "vi"));
}
export const scorersOf = <T extends MemberRow>(members: T[], councilId: string | null) => sortMembers(members.filter((m) => m.council_id === councilId && m.is_scorer));
export const chairOf = (members: MemberRow[], councilId: string | null) => sortMembers(members.filter((m) => m.council_id === councilId && m.role === "CHAIR"))[0] ?? null;
export const secretaryOf = (members: MemberRow[], councilId: string | null) => sortMembers(members.filter((m) => m.council_id === councilId && m.role === "SECRETARY"))[0] ?? null;

// Một dòng mô tả thành phần hội đồng (lịch báo cáo, tiêu đề khối hội đồng).
export function membersLine(members: MemberRow[], councilId: string) {
  return sortMembers(members.filter((m) => m.council_id === councilId)).map((m) => `${MEMBER_ROLE_LABEL[m.role]}: ${m.full_name}`).join(" · ");
}

// Đọc danh sách thành viên gửi lên khi lưu hội đồng: bỏ dòng trống, tối đa 1 Chủ tịch và 1 Thư ký.
export function parseMembersInput(raw: unknown): { members: { id: string | null; full_name: string; role: MemberRole; is_scorer: boolean; sort_order: number }[]; error: string | null } {
  if (!Array.isArray(raw)) return { members: [], error: "Danh sách thành viên không hợp lệ." };
  const out: { id: string | null; full_name: string; role: MemberRole; is_scorer: boolean; sort_order: number }[] = [];
  for (const [i, m] of raw.entries()) {
    const full_name = clean((m as any)?.full_name).slice(0, 160);
    if (!full_name) continue;
    const role = (MEMBER_ROLES as readonly string[]).includes((m as any)?.role) ? ((m as any).role as MemberRole) : "MEMBER";
    const is_scorer = typeof (m as any)?.is_scorer === "boolean" ? (m as any).is_scorer : role !== "SECRETARY";
    out.push({ id: cleanOrNull((m as any)?.id), full_name, role, is_scorer, sort_order: i + 1 });
  }
  if (out.length > 30) return { members: [], error: "Hội đồng tối đa 30 thành viên." };
  if (out.filter((m) => m.role === "CHAIR").length > 1) return { members: [], error: "Hội đồng chỉ có 1 Chủ tịch." };
  if (out.filter((m) => m.role === "SECRETARY").length > 1) return { members: [], error: "Hội đồng chỉ có 1 Thư ký." };
  return { members: out, error: null };
}

// ---------- Điểm tổng hợp của hồ sơ ----------
export type ScoreRow = { id: string; item_id: string; member_id: string; scores: Record<string, number>; total: number; comment: string | null; updated_at?: string };
export const SCORE_SELECT = "id,item_id,member_id,scores,total,comment,updated_at";

export type ItemScoreSummary = { expected: number; count: number; complete: boolean; average: number | null; grade: GradeBand | null; sheets: (ScoreRow & { member: MemberRow })[] };

// Điểm trung bình cộng = trung bình tổng điểm các phiếu của thành viên chấm điểm thuộc hội đồng của hồ sơ.
// Phiếu của người không còn trong hội đồng (hoặc không chấm điểm) không được tính.
export function summarizeItemScores(item: { id: string; item_type: ItemType; council_id: string | null }, members: MemberRow[], scores: ScoreRow[], forms: ScoreForms): ItemScoreSummary {
  const scorers = scorersOf(members, item.council_id);
  const byMember = new Map(scores.filter((s) => s.item_id === item.id).map((s) => [s.member_id, s]));
  const sheets = scorers.flatMap((m) => { const s = byMember.get(m.id); return s ? [{ ...s, total: Number(s.total), member: m }] : []; });
  const average = sheets.length ? round2(sheets.reduce((s, x) => s + x.total, 0) / sheets.length) : null;
  return { expected: scorers.length, count: sheets.length, complete: scorers.length > 0 && sheets.length === scorers.length, average, grade: gradeFor(forms[item.item_type], average), sheets };
}

// Câu kết luận tự sinh khi thư ký để trống (theo điểm trung bình và xếp loại).
export function autoConclusion(type: ItemType, form: ScoreForm, average: number | null, grade: GradeBand | null) {
  if (average === null || !grade) return "";
  const pts = `${fmtScore(average)}/${form.max} điểm`;
  if (type === "SKCT") return grade.pass
    ? `Hội đồng thống nhất thông qua và đề nghị Giám đốc ra Quyết định công nhận sáng kiến cải tiến với điểm trung bình ${pts}, xếp loại: ${grade.label}.`
    : `Hội đồng không thông qua sáng kiến cải tiến: điểm trung bình ${pts}, xếp loại: ${grade.label}.`;
  return grade.pass
    ? `Hội đồng thống nhất kết quả nghiệm thu đề tài nghiên cứu khoa học với điểm trung bình ${pts}, xếp loại kiến nghị: ${grade.label}.`
    : `Hội đồng không nghiệm thu đề tài nghiên cứu khoa học: điểm trung bình ${pts}, xếp loại: ${grade.label}.`;
}

// ---------- Biên bản họp và quyết định của hồ sơ ----------
export type MinutesFields = {
  implement_period: string | null; funding_source: string | null; meeting_date: string | null; meeting_time: string | null; meeting_location: string | null;
  presenter: string | null; present_count: number | null; absent_count: number | null; council_comments: string | null; council_conclusion: string | null;
  minutes_saved_at: string | null; decision_no: string | null; decision_date: string | null;
};
export const MINUTES_SELECT = "implement_period,funding_source,meeting_date,meeting_time,meeting_location,presenter,present_count,absent_count,council_comments,council_conclusion,minutes_saved_at,decision_no,decision_date";

export function parseMinutesInput(body: Record<string, unknown>): { patch: Record<string, unknown>; error: string | null } {
  const patch: Record<string, unknown> = {};
  for (const k of ["implement_period", "funding_source", "meeting_location", "presenter", "council_comments", "council_conclusion", "decision_no"]) if (body[k] !== undefined) patch[k] = cleanOrNull(body[k]);
  for (const k of ["meeting_date", "decision_date"]) if (body[k] !== undefined) { const v = cleanOrNull(body[k]); if (v && !isDate(v)) return { patch, error: "Ngày không hợp lệ." }; patch[k] = v; }
  if (body.meeting_time !== undefined) { const v = cleanOrNull(body.meeting_time); if (v && !isTime(v)) return { patch, error: "Giờ họp không hợp lệ (hh:mm)." }; patch.meeting_time = v; }
  for (const k of ["present_count", "absent_count"]) if (body[k] !== undefined) { const v = body[k] === null || body[k] === "" ? null : Number(body[k]); if (v !== null && (!Number.isInteger(v) || v < 0 || v > 50)) return { patch, error: "Số thành viên có mặt/vắng mặt không hợp lệ." }; patch[k] = v; }
  return { patch, error: null };
}

// ---------- Mẫu quyết định công nhận (theo đợt) ----------
export type DecisionSettings = {
  org_parent: string; org_name: string; place: string; issuer: string; signer_title: string; signer_name: string;
  bases: string; proposer: string; funding_default: string; article2: string; article3: string; article4: string; recipients: string;
};
export const DEFAULT_DECISION_SETTINGS: DecisionSettings = {
  org_parent: "",
  org_name: "",
  place: "",
  issuer: "GIÁM ĐỐC",
  signer_title: "GIÁM ĐỐC",
  signer_name: "",
  bases: "",
  proposer: "Xét đề nghị của Phòng Kế hoạch tổng hợp,",
  funding_default: "",
  article2: "Chủ nhiệm và tập thể tác giả có trách nhiệm hoàn thiện hồ sơ theo góp ý của Hội đồng, nộp lưu trữ tại Phòng Kế hoạch tổng hợp và triển khai ứng dụng kết quả vào thực tiễn công tác chuyên môn.",
  article3: "Quyết định này có hiệu lực kể từ ngày ký.",
  article4: "Trưởng các khoa, phòng có liên quan và các cá nhân có tên tại Điều 1 chịu trách nhiệm thi hành Quyết định này./.",
  recipients: "- Như Điều 1;\n- Lưu VT, KHTH.",
};
export function normalizeDecisionSettings(raw: unknown): DecisionSettings {
  const r = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_DECISION_SETTINGS };
  for (const k of Object.keys(out) as (keyof DecisionSettings)[]) if (typeof r[k] === "string") out[k] = (r[k] as string).trim().slice(0, 4000);
  return out;
}

// Ngày dạng "ngày 10 tháng 12 năm 2026"; chưa có ngày thì để chấm cho người ký điền tay.
export const longDate = (iso: string | null | undefined) => {
  if (!iso || !isDate(iso)) return "ngày ... tháng ... năm ...";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `ngày ${d} tháng ${m} năm ${y}`;
};
export const refWithDate = (ref: string | null | undefined, date: string | null | undefined) => (clean(ref) ? `${clean(ref)}${date ? ` ngày ${dmy(date)}` : ""}` : "");

// Trang Excel "Tổng hợp điểm": mỗi hồ sơ một dòng, mỗi thành viên chấm một cột (theo thứ tự trong hội đồng).
export function buildScoreSheet(input: {
  items: ItemRow[]; councils: CouncilRow[]; members: MemberRow[]; scores: ScoreRow[]; forms: ScoreForms; deptName: (it: ItemRow) => string;
}) {
  const H = (value: string) => ({ value, fontWeight: "bold" as const, backgroundColor: "#E5E7EB", wrap: true, align: "center" as const });
  const order = new Map(input.councils.map((c) => [c.id, c.sort_order]));
  const councilName = new Map(input.councils.map((c) => [c.id, c.name]));
  const rows = input.items.filter((it) => it.council_id)
    .sort((a, b) => (order.get(a.council_id!) ?? 99) - (order.get(b.council_id!) ?? 99) || (a.present_order ?? 999) - (b.present_order ?? 999));
  const width = Math.max(1, ...input.councils.map((c) => scorersOf(input.members, c.id).length));
  const header = ["STT", "Hội đồng", "Mã số", "Loại", "Tên đề tài / sáng kiến", "Khoa / Phòng", "Chủ nhiệm", ...Array.from({ length: width }, (_, i) => `Thành viên ${i + 1}`), "Số phiếu", "Điểm TB", "Thang", "Xếp loại", "Biên bản", "Số quyết định", "Ngày quyết định"];
  const body = rows.map((it, i) => {
    const sum = summarizeItemScores(it, input.members, input.scores, input.forms);
    const scorers = scorersOf(input.members, it.council_id);
    const byMember = new Map(sum.sheets.map((s) => [s.member.id, s]));
    return [
      { value: i + 1, type: Number },
      { value: councilName.get(it.council_id!) ?? "" },
      { value: it.reg_code || "" },
      { value: it.item_type },
      { value: it.title, wrap: true },
      { value: input.deptName(it), wrap: true },
      { value: it.lead_name || "", wrap: true },
      ...Array.from({ length: width }, (_, k) => { const m = scorers[k]; const s = m ? byMember.get(m.id) : undefined; return { value: m ? `${m.full_name}: ${s ? fmtScore(s.total) : "chưa chấm"}` : "", wrap: true }; }),
      { value: `${sum.count}/${sum.expected}` },
      sum.average === null ? { value: "" } : { value: sum.average, type: Number },
      { value: input.forms[it.item_type].max, type: Number },
      { value: sum.grade?.label ?? "" },
      { value: it.minutes_saved_at ? "Đã nhập" : "Chưa nhập" },
      { value: it.decision_no || "" },
      { value: it.decision_date ? dmy(it.decision_date) : "" },
    ];
  });
  return {
    sheet: "Tổng hợp điểm",
    data: [header.map(H), ...(body.length ? body : [[{ value: "Chưa có hồ sơ nào được phân bổ hội đồng.", columnSpan: header.length }]])],
    columns: [6, 16, 13, 7, 50, 22, 26, ...Array.from({ length: width }, () => 24), 9, 9, 7, 24, 11, 18, 13].map((w) => ({ width: w })),
    stickyRowsCount: 1,
  };
}
