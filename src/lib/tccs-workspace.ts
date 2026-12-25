// Không gian đánh giá TCCS 01:2026/BYT (QĐ 3757/QĐ-BYT): hàm thuần dùng cho màn chấm điểm kiểu "web mẫu".
// Chỉ trình bày lại dữ liệu đã lưu; cách xếp mức dùng chung bộ máy leveled-ranking (không đổi công thức).
import { rankFromRows, riskMatrixCounts, type DashRow } from "./set-dashboard";
import { DEFAULT_THRESHOLDS, riskLevel, type Consequence, type Frequency, type RankingResult, type RiskLevel } from "./leveled-ranking";

/** Tên 30 nhóm tiêu chuẩn theo TCCS 01:2026/BYT (bản 01/12/2026), lấy từ file hướng dẫn minh chứng anh gửi 16/12/2026. */
export const TCCS_GROUP_NAMES: Record<string, string> = {
  "1.1": "Chỉ dẫn, đón tiếp, hướng dẫn người bệnh",
  "1.2": "Điều kiện cơ sở vật chất phục vụ người bệnh",
  "1.3": "Điều kiện chăm sóc người bệnh",
  "1.4": "Quyền và lợi ích của người bệnh",
  "2.1": "Các ưu tiên về an toàn người bệnh",
  "2.2": "Đánh giá và chăm sóc người bệnh",
  "2.3": "Dinh dưỡng lâm sàng",
  "2.4": "Quản lý cung ứng và sử dụng thuốc",
  "3.1": "Quản lý chất lượng lâm sàng",
  "3.2": "Phòng ngừa và kiểm soát nhiễm khuẩn",
  "3.3": "Quản lý chất lượng xét nghiệm và chẩn đoán hình ảnh",
  "3.4": "Quản lý đào tạo lâm sàng",
  "3.5": "Quản lý nghiên cứu khoa học và thử nghiệm lâm sàng",
  "4.1": "Lãnh đạo bệnh viện",
  "4.2": "Số lượng và cơ cấu nhân lực bệnh viện",
  "4.3": "Chất lượng nguồn nhân lực",
  "4.4": "Chế độ đãi ngộ và điều kiện, môi trường làm việc",
  "5.1": "Quản lý hồ sơ bệnh án",
  "5.2": "Quản lý thông tin và chuyển đổi số",
  "6.1": "Hệ thống quản lý chất lượng",
  "6.2": "Phòng ngừa, khắc phục sự cố và quản trị rủi ro",
  "6.3": "Đánh giá, đo lường và cải tiến chất lượng",
  "7.1": "Hệ thống quản lý cơ sở vật chất hạ tầng",
  "7.2": "Quản lý hệ thống thiết bị y tế và hệ thống kỹ thuật",
  "8.1": "Tiêu chuẩn sản khoa",
  "8.2": "Tiêu chuẩn nhi khoa",
  "8.3": "Tiêu chuẩn hồi sức tích cực",
  "8.4": "Tiêu chuẩn về bệnh truyền nhiễm",
  "8.5": "Tiêu chuẩn y học cổ truyền",
  "8.6": "Tiêu chuẩn ghép mô và bộ phận cơ thể người",
};

export const LEVEL_NAME: Record<1 | 2 | 3, string> = { 1: "Cấu trúc", 2: "Quy trình", 3: "Kết quả" };
export const FREQ_LABEL: Record<Frequency, string> = { RARE: "Hiếm khi xảy ra", UNLIKELY: "Thỉnh thoảng xảy ra", POSSIBLE: "Có thể xảy ra", LIKELY: "Hầu hết xảy ra", CERTAIN: "Chắc chắn xảy ra" };
export const FREQ_SHORT: Record<Frequency, string> = { RARE: "Hiếm khi", UNLIKELY: "Thỉnh thoảng", POSSIBLE: "Có thể", LIKELY: "Hầu hết", CERTAIN: "Chắc chắn" };
export const CONSEQ_LABEL: Record<Consequence, string> = { NONE: "Không ảnh hưởng", MINOR: "Nhỏ", MODERATE: "Trung bình", MAJOR: "Lớn", SEVERE: "Nghiêm trọng" };
export const CONSEQ_SHORT: Record<Consequence, string> = { NONE: "Không AH", MINOR: "Nhỏ", MODERATE: "T.Bình", MAJOR: "Lớn", SEVERE: "N.Trọng" };
export const RISK_NAME: Record<RiskLevel, string> = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao", VERY_HIGH: "Rất cao" };
export const TCCS_FREQS: Frequency[] = ["RARE", "UNLIKELY", "POSSIBLE", "LIKELY", "CERTAIN"];
export const TCCS_CONSEQS: Consequence[] = ["NONE", "MINOR", "MODERATE", "MAJOR", "SEVERE"];

/**
 * Nhóm tiêu chuẩn mặc định Không áp dụng khi mở kỳ mới. Anh Vinh chọn 25/12/2026: bệnh viện không thực hiện ghép mô
 * nên nhóm 8.6 luôn Không áp dụng (vẫn sửa lại được ở màn Quản lý kỳ).
 */
export const TCCS_DEFAULT_NOT_APPLICABLE: { prefix: string; reason: string }[] = [
  { prefix: "8.6.", reason: "Bệnh viện không thực hiện ghép mô" },
];

/** Ngày dạng dd/mm/yyyy từ chuỗi ISO (yyyy-mm-dd...). */
export function vnDate(d: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** Nhãn kỳ ở ô chọn kỳ: không lặp ngày khi tên kỳ đã có ngày (ISO hoặc dd/mm/yyyy). */
export function roundLabelOf(r: { title: string; date: string | null; cancelled?: boolean }): string {
  const vd = vnDate(r.date);
  const iso = String(r.date || "").slice(0, 10);
  let title = r.title;
  if (iso && title.includes(iso)) title = title.replace(iso, vd);
  const hasDate = !!vd && title.includes(vd);
  return `${title}${vd && !hasDate ? ` — ${vd}` : ""}${r.cancelled ? " (đã hủy)" : ""}`;
}

/** Trạng thái được coi là "đã gửi" (Gửi kết quả). */
export const SENT_STATUS = new Set(["SUBMITTED", "REVIEWED", "FINALIZED", "COMPLETED", "APPROVED"]);

export type TccsItem = {
  id: string;              // mã criteria_items trong CSDL; trên trình duyệt chỉ có sau khi tải chi tiết (gửi điểm dùng mã này)
  key?: string;            // khóa nội bộ trên trình duyệt: mã tiêu chí (duy nhất trong kỳ), hoặc mã CSDL nếu trùng mã tiêu chí
  code: string;            // 1.1.1-01
  name: string;
  standardCode: string;    // 1.1.1
  standardName: string;
  part: string;            // PHẦN A. ĐIỀU TRỊ CHĂM SÓC
  chapter: string;         // CHƯƠNG 1. HƯỚNG ĐẾN NGƯỜI BỆNH
  level: 1 | 2 | 3;
  applicable: boolean;     // false = Không áp dụng theo phạm vi kỳ
  leveled: "" | "PASS" | "FAIL" | "NA";
  status: string;
  sampleTotal: number | null;
  samplePass: number | null;
  riskFreq: string;
  riskConseq: string;
  riskLevel: string;
  comment: string;
  method: string;
  evidenceHint: string;
  dept: string;
  deptId?: string;         // id khoa chủ trì của dòng phạm vi (màn Quản lý kỳ)
  naReason?: string;       // lý do Không áp dụng theo phạm vi kỳ
  supportIds?: string[];   // id các khoa hỗ trợ của dòng phạm vi
  capaId?: string;         // CAPA đã tạo từ tiêu chí này (nếu có)
  capaCode?: string;
  hasNote?: boolean;       // có ghi chú (bản nhẹ gửi khi mở trang không kèm nội dung ghi chú)
  detail?: boolean;        // đã tải tên tiêu chí + ghi chú + gợi ý (khi mở tiêu chuẩn)
};

export type ItemResult = "PASS" | "FAIL" | "NA" | null;
export function itemResult(i: Pick<TccsItem, "applicable" | "leveled">): ItemResult {
  if (!i.applicable || i.leveled === "NA") return "NA";
  return i.leveled === "PASS" || i.leveled === "FAIL" ? i.leveled : null;
}

/** "1.1.1" → "1.1" */
export const groupOf = (standardCode: string) => standardCode.split(".").slice(0, 2).join(".");
export const groupName = (g: string) => TCCS_GROUP_NAMES[g] ?? `Nhóm ${g}`;
/** "PHẦN A. ĐIỀU TRỊ CHĂM SÓC" → "A" */
export function partLetter(part: string): string {
  const m = /PH[ẦA]N\s+([A-Z])/i.exec(part || "");
  return m ? m[1].toUpperCase() : "";
}
/** "CHƯƠNG 1. HƯỚNG ĐẾN NGƯỜI BỆNH" → { no: 1, title: "Chương 1: Hướng đến người bệnh" } */
export function chapterInfo(chapter: string): { no: number; title: string; short: string } {
  const m = /CH[ƯU][ƠO]NG\s+(\d+)\.?\s*(.*)$/i.exec((chapter || "").trim());
  if (!m) return { no: 99, title: chapter || "Chung", short: chapter || "Chung" };
  const rest = m[2].toLocaleLowerCase("vi");
  const nice = rest ? rest.charAt(0).toLocaleUpperCase("vi") + rest.slice(1) : "";
  return { no: Number(m[1]), title: `Chương ${m[1]}: ${nice}`, short: `Chương ${m[1]}. ${nice}` };
}
/** Tên phần dạng hiển thị như mẫu: "PHẦN A. ĐIỀU TRỊ CHĂM SÓC" giữ nguyên chữ hoa. */
export const partTitle = (part: string) => (part || "").trim();

export const byCode = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

export type LvTally = { pass: number; fail: number; na: number; pending: number; total: number };
const tally0 = (): LvTally => ({ pass: 0, fail: 0, na: 0, pending: 0, total: 0 });
function add(t: LvTally, r: ItemResult) { t.total++; if (r === "PASS") t.pass++; else if (r === "FAIL") t.fail++; else if (r === "NA") t.na++; else t.pending++; }

export type StdStatus = "PENDING" | "IN_PROGRESS" | "DONE" | "HAS_FAIL";
export const STD_STATUS_LABEL: Record<StdStatus, string> = { PENDING: "Chưa chấm", IN_PROGRESS: "Đang chấm", DONE: "Hoàn thành", HAS_FAIL: "Có K.Đạt" };

export type TccsStandard = {
  code: string; name: string; part: string; partLetter: string; chapter: string; chapterNo: number; group: string;
  all: LvTally; lv: Record<1 | 2 | 3, LvTally>; notes: number; sent: number; applicable: number; status: StdStatus;
};

export function standardsOf(items: TccsItem[]): TccsStandard[] {
  const m = new Map<string, TccsStandard>();
  for (const i of items) {
    let s = m.get(i.standardCode);
    if (!s) {
      const ch = chapterInfo(i.chapter);
      s = { code: i.standardCode, name: i.standardName, part: i.part, partLetter: partLetter(i.part), chapter: i.chapter, chapterNo: ch.no, group: groupOf(i.standardCode),
        all: tally0(), lv: { 1: tally0(), 2: tally0(), 3: tally0() }, notes: 0, sent: 0, applicable: 0, status: "PENDING" };
      m.set(i.standardCode, s);
    }
    const r = itemResult(i);
    add(s.all, r); add(s.lv[i.level], r);
    if (i.comment.trim() || (!i.detail && i.hasNote)) s.notes++;
    if (r !== "NA") { s.applicable++; if (SENT_STATUS.has(i.status)) s.sent++; }
  }
  for (const s of m.values()) {
    const done = s.all.pass + s.all.fail + s.all.na;
    s.status = s.all.fail > 0 ? "HAS_FAIL" : done === 0 ? "PENDING" : s.all.pending === 0 ? "DONE" : "IN_PROGRESS";
  }
  return [...m.values()].sort((a, b) => byCode(a.code, b.code));
}

export type TccsGroup = { code: string; name: string; part: string; partLetter: string; chapterNo: number; standards: TccsStandard[]; all: LvTally; applicable: number; sent: number; submitted: boolean };
export function groupsOf(stds: TccsStandard[]): TccsGroup[] {
  const m = new Map<string, TccsGroup>();
  for (const s of stds) {
    let g = m.get(s.group);
    if (!g) { g = { code: s.group, name: groupName(s.group), part: s.part, partLetter: s.partLetter, chapterNo: s.chapterNo, standards: [], all: tally0(), applicable: 0, sent: 0, submitted: false }; m.set(s.group, g); }
    g.standards.push(s); g.applicable += s.applicable; g.sent += s.sent;
    for (const k of ["pass", "fail", "na", "pending", "total"] as const) g.all[k] += s.all[k];
  }
  for (const g of m.values()) g.submitted = g.applicable > 0 && g.sent === g.applicable;
  return [...m.values()].sort((a, b) => byCode(a.code, b.code));
}

export type TccsChapter = { no: number; title: string; short: string; partLetter: string; standards: number; all: LvTally };
export function chaptersOf(stds: TccsStandard[]): TccsChapter[] {
  const m = new Map<number, TccsChapter>();
  for (const s of stds) {
    let c = m.get(s.chapterNo);
    if (!c) { const ci = chapterInfo(s.chapter); c = { no: ci.no, title: ci.title, short: ci.short, partLetter: s.partLetter, standards: 0, all: tally0() }; m.set(s.chapterNo, c); }
    c.standards++;
    for (const k of ["pass", "fail", "na", "pending", "total"] as const) c.all[k] += s.all[k];
  }
  return [...m.values()].sort((a, b) => a.no - b.no);
}

export type TccsPart = { letter: string; title: string; standards: number };
export function partsOf(stds: TccsStandard[]): TccsPart[] {
  const m = new Map<string, TccsPart>();
  for (const s of stds) { const p = m.get(s.partLetter) ?? m.set(s.partLetter, { letter: s.partLetter, title: partTitle(s.part), standards: 0 }).get(s.partLetter)!; p.standards++; }
  return [...m.values()].sort((a, b) => a.letter.localeCompare(b.letter));
}

/** Tỷ lệ trên tiêu chí áp dụng (bỏ Không áp dụng khỏi mẫu số), như Mục 5.4.2. */
export const rateOf = (n: number, t: LvTally) => { const app = t.total - t.na; return app ? n / app : 0; };
export const pct1 = (x: number) => `${(Math.round(x * 1000) / 10).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
export const num = (n: number) => n.toLocaleString("vi-VN");

/** Lệch quy tắc Mục 5.2: chấm Đạt nhưng tỷ lệ mẫu đạt dưới 80%. */
export function isRuleDeviation(i: TccsItem): boolean {
  return i.leveled === "PASS" && i.sampleTotal != null && i.sampleTotal > 0 && i.samplePass != null && i.samplePass / i.sampleTotal < DEFAULT_THRESHOLDS.samplePass;
}
export function riskOf(i: TccsItem): RiskLevel | null {
  if ((TCCS_FREQS as string[]).includes(i.riskFreq) && (TCCS_CONSEQS as string[]).includes(i.riskConseq)) return riskLevel(i.riskFreq as Frequency, i.riskConseq as Consequence);
  return (i.riskLevel as RiskLevel) || null;
}

export function toDashRows(items: TccsItem[]): DashRow[] {
  return items.map((i) => ({
    code: i.code, standardCode: i.standardCode, standardName: i.standardName, part: i.part, chapter: i.chapter, level: i.level,
    applicable: i.applicable, leveled: i.leveled, score: null, maxScore: null, status: i.status, dept: i.dept,
    sampleTotal: i.sampleTotal, samplePass: i.samplePass, riskFreq: i.riskFreq, riskConseq: i.riskConseq, riskLevel: i.riskLevel,
  }));
}

export type TccsSummary = {
  all: LvTally; lv: Record<1 | 2 | 3, LvTally>; lv12: LvTally;
  standardsDone: number; standards: number; groupsSent: number; groups: number; notes: number;
  rank: RankingResult; started: boolean; riskCells: Record<string, number>; veryHigh: number; high: number; medium: number; low: number;
};
export function summarize(items: TccsItem[], stds = standardsOf(items), groups = groupsOf(stds)): TccsSummary {
  const all = tally0(); const lv = { 1: tally0(), 2: tally0(), 3: tally0() } as Record<1 | 2 | 3, LvTally>; const lv12 = tally0();
  let notes = 0;
  for (const i of items) { const r = itemResult(i); add(all, r); add(lv[i.level], r); if (i.level !== 3) add(lv12, r); if (i.comment.trim() || (!i.detail && i.hasNote)) notes++; }
  const risk = riskMatrixCounts(toDashRows(items));
  let veryHigh = 0, high = 0, medium = 0, low = 0;
  for (const f of TCCS_FREQS) for (const c of TCCS_CONSEQS) { const n = risk.cells[`${f}|${c}`] ?? 0; const l = riskLevel(f, c); if (l === "VERY_HIGH") veryHigh += n; else if (l === "HIGH") high += n; else if (l === "MEDIUM") medium += n; else low += n; }
  return {
    all, lv, lv12, standardsDone: stds.filter((s) => s.all.pending === 0 && s.all.total > 0 && s.all.na < s.all.total).length, standards: stds.length,
    groupsSent: groups.filter((g) => g.submitted).length, groups: groups.length, notes,
    rank: rankFromRows(toDashRows(items)), started: all.pass + all.fail > 0, riskCells: risk.cells, veryHigh, high, medium, low,
  };
}

/** Điều kiện từng mức xếp hạng (Mục 5.4.2) cho bảng kiểm tra và thẻ bên phải. */
export function tierRows(s: TccsSummary) {
  const T = DEFAULT_THRESHOLDS;
  const blocked = (k: "STANDARD" | "ADVANCED" | "EXCELLENT") => s.rank.blockers.some((b) => b.tier === k);
  return [
    { key: "STANDARD" as const, name: "Mức Tiêu chuẩn", group: "Mức 1 (Nhận thức & Cấu trúc)", rule: `Tiêu chuẩn: ≥${Math.round(T.minPass * 100)}% Đạt & ≤${Math.round(T.maxFail * 100)}% Không đạt`, short: `Mức 1 ≥${Math.round(T.minPass * 100)}% Đạt`, t: s.lv[1], ok: s.started && !blocked("STANDARD") },
    { key: "ADVANCED" as const, name: "Mức Nâng cao", group: "Mức 1 + Mức 2 (Cấu trúc & Quy trình)", rule: `Nâng cao: ≥${Math.round(T.minPass * 100)}% Đạt & ≤${Math.round(T.maxFail * 100)}% K.Đạt • Xuất sắc: 100% Đạt`, short: `Mức 1+2 ≥${Math.round(T.minPass * 100)}% Đạt`, t: s.lv12, ok: s.started && !blocked("STANDARD") && !blocked("ADVANCED") },
    { key: "EXCELLENT" as const, name: "Mức Xuất sắc", group: "Mức 3 (Kết quả & Thực hành tốt nhất)", rule: `Xuất sắc: M1+2 đạt 100% & Mức 3 đạt ≥${Math.round(T.excellentL3Pass * 100)}% (≤${Math.round(T.excellentL3MaxFail * 100)}% K.Đạt)`, short: `Yêu cầu 100% Mức 1+2`, t: s.lv[3], ok: s.started && !blocked("STANDARD") && !blocked("ADVANCED") && !blocked("EXCELLENT") },
  ];
}

// Ghi chú lưu chung một ô (note) như hiện nay: phần đề xuất khắc phục nối sau dấu mốc cố định, đọc lại tách đôi.
const FIX_MARK = "\n\nĐề xuất khắc phục: ";
export function splitNote(note: string): { obs: string; fix: string } {
  const k = note.indexOf(FIX_MARK.trim());
  if (k < 0) return { obs: note, fix: "" };
  return { obs: note.slice(0, k).replace(/\s+$/, ""), fix: note.slice(k + FIX_MARK.trim().length).replace(/^\s+/, "") };
}
export const joinNote = (obs: string, fix: string) => (fix.trim() ? `${obs.replace(/\s+$/, "")}${FIX_MARK}${fix}` : obs);


export type TccsStdMeta = Record<string, [string, string, string]>;
/** Một dòng tiêu chí gói gọn thành mảng (không lặp tên khóa 2.026 lần); thứ tự cột theo PACK_KEYS. */
export type TccsPackedRow = (string | number | boolean | null | number[])[];
/** Danh sách khoa gửi một lần: [mã khoa, tên]; dòng tiêu chí chỉ ghi số thứ tự (1 = khoa đầu tiên, 0 = chưa có). */
export type TccsDeptList = [string, string][];
const PACK_KEYS = ["id", "code", "standardCode", "level", "applicable", "leveled", "status", "sampleTotal", "samplePass", "riskFreq", "riskConseq", "riskLevel", "hasNote", "deptId", "naReason", "supportIds", "capaId", "capaCode"] as const;
/**
 * Gói danh sách tiêu chí trước khi gửi xuống trình duyệt: bảng 112 tiêu chuẩn chỉ cần kết quả, mức, phạm vi, nguy cơ để tính số tổng,
 * nên không gửi tên tiêu chí, ghi chú, cách kiểm tra, minh chứng gợi ý (tải theo nhóm khi bấm Chấm điểm, xem loadDetails).
 * Mã CSDL của tiêu chí (chuỗi 36 ký tự, không nén được, chiếm phần lớn dung lượng) cũng không gửi: trình duyệt dùng mã tiêu chí
 * (vd 1.1.1-01) làm khóa, mã CSDL trả về cùng chi tiết và máy chủ đối chiếu theo đúng kỳ, nên thứ tự tiêu chí đổi cũng không gắn nhầm.
 * Mã tiêu chí nào trùng trong kỳ (hiện không có) thì vẫn gửi mã CSDL cho dòng đó. Khoa ghi theo số thứ tự trong danh sách khoa.
 */
export function packTccsItems(items: TccsItem[]): { items: TccsPackedRow[]; meta: TccsStdMeta; depts: TccsDeptList } {
  const meta: TccsStdMeta = {};
  const depts: TccsDeptList = [];
  const di = new Map<string, number>();
  const idx = (id: string, name = "") => {
    if (!id) return 0;
    let n = di.get(id);
    if (n === undefined) { depts.push([id, name]); n = depts.length; di.set(id, n); }
    else if (name && !depts[n - 1][1]) depts[n - 1][1] = name;
    return n;
  };
  const seen = new Map<string, number>();
  for (const i of items) seen.set(i.code, (seen.get(i.code) ?? 0) + 1);
  const out = items.map((i) => {
    if (!meta[i.standardCode]) meta[i.standardCode] = [i.standardName, i.part, i.chapter];
    const r = {
      ...i, id: (seen.get(i.code) ?? 0) > 1 || !i.code ? i.id : null, hasNote: i.hasNote ?? !!i.comment.trim(),
      deptId: idx(i.deptId || "", i.dept), supportIds: (i.supportIds ?? []).map((x) => idx(x)), capaId: i.capaId || null, capaCode: i.capaCode || null, naReason: i.naReason || null,
    } as unknown as Record<string, unknown>;
    const row = PACK_KEYS.map((k) => (r[k] ?? null) as TccsPackedRow[number]);
    while (row.length && (row[row.length - 1] === null || (Array.isArray(row[row.length - 1]) && !(row[row.length - 1] as number[]).length))) row.pop();
    return row;
  });
  return { items: out, meta, depts };
}
export function unpackTccsItems(rows: TccsPackedRow[], meta: TccsStdMeta | undefined, depts?: TccsDeptList): TccsItem[] {
  const dep = (n: unknown) => (typeof n === "number" && n > 0 ? depts?.[n - 1] : undefined);
  return rows.map((row) => {
    const o: Record<string, unknown> = {};
    PACK_KEYS.forEach((k, n) => { o[k] = row[n] ?? null; });
    const m = meta?.[String(o.standardCode)];
    const lead = dep(o.deptId);
    const id = (o.id as string) || "";
    return {
      ...o, id, key: id || String(o.code), name: "", comment: "", method: "", evidenceHint: "", detail: false, hasNote: !!o.hasNote,
      applicable: o.applicable !== false, leveled: (o.leveled as string) || "", status: (o.status as string) || "NOT_STARTED",
      sampleTotal: (o.sampleTotal as number | null) ?? null, samplePass: (o.samplePass as number | null) ?? null,
      riskFreq: (o.riskFreq as string) || "", riskConseq: (o.riskConseq as string) || "", riskLevel: (o.riskLevel as string) || "",
      standardName: m?.[0] ?? "", part: m?.[1] ?? "", chapter: m?.[2] ?? "", dept: lead?.[1] ?? "", deptId: lead?.[0] ?? "",
      naReason: (o.naReason as string) ?? "", supportIds: ((o.supportIds as number[] | null) ?? []).map((n) => dep(n)?.[0]).filter((x): x is string => !!x),
      capaId: (o.capaId as string) ?? "", capaCode: (o.capaCode as string) ?? "",
    } as TccsItem;
  });
}
/** Khóa nội bộ của tiêu chí trên trình duyệt (mã tiêu chí, hoặc mã CSDL khi trùng mã). */
export const itemKey = (i: TccsItem) => i.key || i.id || i.code;
/** Nội dung chi tiết một tiêu chí, tải khi mở tiêu chuẩn: tên, ghi chú đã lưu của kỳ, cách kiểm tra, minh chứng gợi ý. */
export type TccsItemDetail = { id: string; name: string; comment: string; method: string; evidenceHint: string };
/** Ghép chi tiết vào tiêu chí; mã CSDL lấy từ chi tiết (máy chủ đã đối chiếu đúng kỳ). Thiếu mã CSDL thì coi như chưa tải xong. */
export function withDetail(i: TccsItem, d: TccsItemDetail | undefined): TccsItem {
  if (!d || !(d.id || i.id)) return i;
  return { ...i, id: d.id || i.id, name: d.name, comment: d.comment, method: d.method, evidenceHint: d.evidenceHint, hasNote: !!d.comment.trim(), detail: true };
}
