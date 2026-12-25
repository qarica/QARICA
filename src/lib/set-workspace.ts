// Màn chấm chung cho các bộ tiêu chí ngoài TCCS 01:2026 (83 TC, Bộ 2.0, 48 TC KSK, KSNK – Lao), cùng khung với TCCS
// (anh chọn 25/12/2026: "Các bộ còn lại cũng hướng này", "chưa đồng bộ"). Hàm thuần, không đụng DB.
// Cách tính giữ nguyên bộ máy sẵn có: bậc thang 1–5 (ladder-scoring) cho Bộ 2.0, điểm theo tiêu chí cho 83 TC / 48 TC,
// Đạt / Không đạt cho KSNK.
import { ladderLevel, type LadderResult } from "./ladder-scoring";

export type SetMode = "LADDER" | "SCORE" | "PASS_FAIL";
// scoreLabel: bộ chấm theo tiêu chí ghi "Mức" (83 TC: mức 1–5) hay "Điểm" (48 TC: 0 đến điểm tối đa của tiêu chí).
export type SetDef = { code: string; slug: string; label: string; mode: SetMode; scoreLabel?: "Mức" | "Điểm" };

export const OTHER_SET_DEFS: SetDef[] = [
  { code: "83TC-BYT", slug: "83tc", label: "83 tiêu chí (BYT)", mode: "SCORE", scoreLabel: "Mức" },
  { code: "BV2.0-2026", slug: "bv20", label: "Bộ tiêu chí 2.0", mode: "LADDER" },
  { code: "48TC-KSK-SYT", slug: "48tc", label: "48 tiêu chí KSK (SYT)", mode: "SCORE", scoreLabel: "Điểm" },
  { code: "KSNK-LAO-2026", slug: "ksnk-lao", label: "KSNK – Lao", mode: "PASS_FAIL" },
];
export const setBySlug = (slug: string) => OTHER_SET_DEFS.find((s) => s.slug === slug) ?? null;
export const setByCode = (code: string) => OTHER_SET_DEFS.find((s) => s.code === code) ?? null;

export type SetItem = {
  id: string;
  code: string;
  name: string;
  standardCode: string;   // tiêu chí cha (A1.1); với bộ chấm điểm theo tiêu chí thì là chính mã tiêu chí
  standardName: string;
  chapter: string;
  level: number | null;   // mức 1–5 của tiểu mục (Bộ 2.0); không có mức thì null
  applicable: boolean;
  leveled: "" | "PASS" | "FAIL" | "NA";
  score: number | null;
  maxScore: number | null;
  bonus: boolean;
  comment: string;
  status: string;
  dept: string;
  method: string;
  evidenceHint: string;
  guide?: { level: number | null; text: string }[]; // gợi ý chấm (tiểu mục theo mức) cho bộ chấm điểm theo tiêu chí
};

/** Tên phần A–E của bộ 83 tiêu chí / Bộ 2.0 (QĐ 6858/QĐ-BYT) khi dữ liệu không ghi tên chương. */
export const PART_NAMES: Record<string, string> = {
  A: "Phần A. Hướng đến người bệnh",
  B: "Phần B. Phát triển nguồn nhân lực",
  C: "Phần C. Hoạt động chuyên môn",
  D: "Phần D. Hoạt động cải tiến chất lượng",
  E: "Phần E. Tiêu chí đặc thù chuyên khoa",
};
// 83 TC và Bộ 2.0 (mã tiêu chí dạng A1.1) gom theo 5 phần A–E thay vì 23 chương nhỏ, để thanh chương không quá dài.
export function chapterOf(i: Pick<SetItem, "chapter" | "standardCode" | "code">): string {
  const m = /^([A-E])\d+\.\d+/i.exec(i.standardCode || i.code);
  if (m) return PART_NAMES[m[1].toUpperCase()];
  return i.chapter.trim() || "Chung";
}
/** Tên ngắn trên nút chương: bỏ "Chương x." / "Phần x." đầu và cắt gọn. */
export function chapterShortLabel(ch: string): string {
  const m = /^(?:ch[ưu][ơo]ng|ph[ầa]n)\s+([0-9A-Z]+)[.:]?\s*(.*)$/i.exec(ch.trim());
  const rest = (m ? m[2] : ch).trim();
  // Chỉ hạ chữ thường khi tên viết hoa toàn bộ (vd "A. KIỂM SOÁT HÀNH CHÍNH"); "Nhóm A" giữ nguyên.
  const allCaps = rest === rest.toLocaleUpperCase("vi") && /\p{L}{3}/u.test(rest);
  const nice = rest ? (allCaps ? rest.charAt(0) + rest.slice(1).toLocaleLowerCase("vi") : rest) : ch;
  const head = m ? `${m[1]}. ` : "";
  return `${head}${nice.length > 26 ? `${nice.slice(0, 25)}…` : nice}`;
}

export const byCode = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });
export type SetResult = "PASS" | "FAIL" | "NA" | null;
export function resultOf(i: Pick<SetItem, "applicable" | "leveled">): SetResult {
  if (!i.applicable || i.leveled === "NA") return "NA";
  return i.leveled === "PASS" || i.leveled === "FAIL" ? i.leveled : null;
}

export type SetStdStatus = "PENDING" | "IN_PROGRESS" | "DONE" | "HAS_FAIL";
export const SET_STD_STATUS_LABEL: Record<SetStdStatus, string> = { PENDING: "Chưa chấm", IN_PROGRESS: "Đang chấm", DONE: "Hoàn thành", HAS_FAIL: "Có K.Đạt" };

export type SetStandard = {
  code: string; name: string; chapter: string; items: SetItem[];
  pass: number; fail: number; na: number; pending: number; total: number;
  level: number | null;      // Bộ 2.0: mức bậc thang của tiêu chí (tạm tính khi còn tiểu mục chưa chấm)
  complete: boolean;
  score: number | null;      // 83 TC / 48 TC: điểm của tiêu chí
  maxScore: number | null;
  bonus: boolean;
  status: SetStdStatus;
};

export function standardsOfSet(items: SetItem[], mode: SetMode): SetStandard[] {
  const by = new Map<string, SetItem[]>();
  for (const i of items) { const k = i.standardCode || i.code; (by.get(k) ?? by.set(k, []).get(k)!).push(i); }
  const out: SetStandard[] = [];
  for (const [code, list] of by) {
    list.sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || byCode(a.code, b.code));
    const first = list[0];
    let pass = 0, fail = 0, na = 0, pending = 0;
    if (mode === "SCORE") {
      for (const i of list) { if (!i.applicable) na++; else if (i.score != null) pass++; else pending++; }
    } else {
      for (const i of list) { const r = resultOf(i); if (r === "PASS") pass++; else if (r === "FAIL") fail++; else if (r === "NA") na++; else pending++; }
    }
    let level: number | null = null; let complete = pending === 0;
    if (mode === "LADDER") {
      const lv = ladderLevel(list.filter((i) => i.level != null).map((i) => ({ criterion: code, level: i.level as number, result: resultOf(i) as LadderResult })));
      level = lv.level; complete = lv.complete;
    }
    const scored = mode === "SCORE" ? list.find((i) => i.applicable && i.score != null) ?? null : null;
    const total = list.length;
    const status: SetStdStatus = pass + fail + na === 0 ? "PENDING" : fail > 0 && mode === "PASS_FAIL" ? "HAS_FAIL" : pending > 0 ? "IN_PROGRESS" : "DONE";
    out.push({
      code, name: first.standardName || first.name, chapter: chapterOf(first), items: list, pass, fail, na, pending, total, level, complete,
      score: scored ? scored.score : null, maxScore: first.maxScore, bonus: list.every((i) => i.bonus), status,
    });
  }
  return out.sort((a, b) => byCode(a.code, b.code));
}

export function chaptersOfSet(stds: SetStandard[]): { key: string; count: number }[] {
  const m = new Map<string, number>();
  for (const s of stds) m.set(s.chapter, (m.get(s.chapter) ?? 0) + 1);
  return [...m.entries()].map(([key, count]) => ({ key, count }));
}

export type SetSummary = {
  standards: number; done: number; started: number;
  pass: number; fail: number; na: number; pending: number; total: number;
  avgLevel: number | null; levelDist: Record<1 | 2 | 3 | 4 | 5, number>;
  avgScore: number | null; points: number; maxPoints: number; bonusPoints: number;
  passRate: number | null;
};

/** Tóm tắt kỳ cho dải số. Điểm trung bình không tính tiêu chí điểm thưởng (giống báo cáo hồ sơ đợt). */
export function summarizeSet(stds: SetStandard[], mode: SetMode): SetSummary {
  const s: SetSummary = { standards: stds.length, done: 0, started: 0, pass: 0, fail: 0, na: 0, pending: 0, total: 0, avgLevel: null, levelDist: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, avgScore: null, points: 0, maxPoints: 0, bonusPoints: 0, passRate: null };
  let lvSum = 0, lvN = 0, scN = 0;
  for (const st of stds) {
    s.pass += st.pass; s.fail += st.fail; s.na += st.na; s.pending += st.pending; s.total += st.total;
    if (st.status === "DONE" || st.status === "HAS_FAIL") s.done++;
    if (st.status !== "PENDING") s.started++;
    if (mode === "LADDER" && st.level != null) { lvSum += st.level; lvN++; s.levelDist[Math.min(5, Math.max(1, st.level)) as 1 | 2 | 3 | 4 | 5]++; }
    if (mode === "SCORE") {
      const applicable = st.items.some((i) => i.applicable);
      if (st.bonus) { s.bonusPoints += st.score ?? 0; continue; }
      if (applicable) s.maxPoints += st.maxScore ?? 5;
      if (st.score != null) { s.points += st.score; scN++; }
    }
  }
  if (lvN) s.avgLevel = lvSum / lvN;
  if (scN) s.avgScore = s.points / scN;
  if (s.pass + s.fail) s.passRate = s.pass / (s.pass + s.fail);
  return s;
}

export const fmt1 = (n: number | null) => (n == null ? "—" : n.toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 }));
export const pctText = (r: number | null) => (r == null ? "—" : `${(r * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`);

/** Các lựa chọn điểm/mức của một tiêu chí: 83 TC mức 1–5; 48 TC từ 0 đến điểm tối đa của tiêu chí. */
export function scoreOptions(set: SetDef, maxScore: number | null): number[] {
  if (set.scoreLabel === "Điểm") { const max = maxScore ?? 5; return Array.from({ length: max + 1 }, (_, k) => k); }
  return [1, 2, 3, 4, 5];
}
