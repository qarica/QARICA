// Tổng hợp kết quả đợt đánh giá theo từng loại bộ tiêu chí — tương ứng các sheet "Tổng quan / Danh mục tiêu chuẩn /
// Xếp mức / Ma trận nguy cơ" của file Excel nguồn. Hàm thuần để test được, không phụ thuộc DB hay React.
import { rankHospital, riskLevel, type CriterionInput, type Frequency, type Consequence, type LeveledResult, type RiskLevel } from "./leveled-ranking";
import { summarizeLadder, type LadderItem, type LadderResult } from "./ladder-scoring";

export type ScoringModel = "SCORE" | "LEVELED_PASS_FAIL" | "LADDER_1_5";

export type DashRow = {
  code: string;
  standardCode: string;
  standardName: string;
  part: string;
  chapter: string;
  level: number | null;
  applicable: boolean;
  leveled: string;           // PASS | FAIL | NA | ""
  score: number | null;
  maxScore: number | null;
  status: string;
  dept: string;
  sampleTotal: number | null;
  samplePass: number | null;
  riskFreq: string;
  riskConseq: string;
  riskLevel: string;
  bonus?: boolean;           // tiêu chí điểm thưởng (vd C1 của 48TC): cộng riêng, không tính vào điểm chuẩn
  weight?: number;           // hệ số khi tính điểm/mức trung bình (QĐ 6858: chương C3, C5 = 2); tiểu mục mang hệ số của tiêu chí cha
};

export type Counts = { total: number; pass: number; fail: number; na: number; pending: number };
export const emptyCounts = (): Counts => ({ total: 0, pass: 0, fail: 0, na: 0, pending: 0 });

export function resultOf(r: DashRow): "PASS" | "FAIL" | "NA" | null {
  if (!r.applicable || r.leveled === "NA") return "NA";
  if (r.leveled === "PASS" || r.leveled === "FAIL") return r.leveled;
  return null;
}
export function addCount(c: Counts, res: "PASS" | "FAIL" | "NA" | null) {
  c.total++;
  if (res === "PASS") c.pass++; else if (res === "FAIL") c.fail++; else if (res === "NA") c.na++; else c.pending++;
}
// Tỷ lệ Đạt trên số tiêu chí áp dụng đã chấm (bỏ N/A và chưa chấm khỏi mẫu số của tỷ lệ).
export const passRate = (c: Counts) => (c.pass + c.fail ? c.pass / (c.pass + c.fail) : null);

export function chapterKey(r: DashRow): string {
  if (r.chapter) return r.chapter;
  const m = /^([A-Za-z]+\d+)/.exec(r.standardCode || r.code);
  return m ? m[1] : r.part || "Chung";
}

export type GroupBreakdown = { key: string; counts: Counts; byLevel: Record<number, Counts>; standards: number };
export function breakdownBy(rows: DashRow[], keyOf: (r: DashRow) => string): GroupBreakdown[] {
  const map = new Map<string, { counts: Counts; byLevel: Record<number, Counts>; stds: Set<string> }>();
  for (const r of rows) {
    const k = keyOf(r) || "—";
    const g = map.get(k) ?? map.set(k, { counts: emptyCounts(), byLevel: {}, stds: new Set() }).get(k)!;
    const res = resultOf(r);
    addCount(g.counts, res);
    if (r.level != null) addCount((g.byLevel[r.level] ??= emptyCounts()), res);
    if (r.standardCode) g.stds.add(r.standardCode);
  }
  return [...map.entries()].map(([key, g]) => ({ key, counts: g.counts, byLevel: g.byLevel, standards: g.stds.size }))
    .sort((a, b) => a.key.localeCompare(b.key, "vi", { numeric: true }));
}

// Ma trận nguy cơ 5×5: số tiêu chí Không đạt rơi vào từng ô (Tần suất × Hậu quả).
export const FREQS: Frequency[] = ["RARE", "UNLIKELY", "POSSIBLE", "LIKELY", "CERTAIN"];
export const CONSEQS: Consequence[] = ["NONE", "MINOR", "MODERATE", "MAJOR", "SEVERE"];
export function riskMatrixCounts(rows: DashRow[]) {
  const cells: Record<string, number> = {}; let scored = 0, failNoRisk = 0;
  for (const r of rows) {
    if (resultOf(r) !== "FAIL") continue;
    if (FREQS.includes(r.riskFreq as Frequency) && CONSEQS.includes(r.riskConseq as Consequence)) {
      const k = `${r.riskFreq}|${r.riskConseq}`; cells[k] = (cells[k] ?? 0) + 1; scored++;
    } else failNoRisk++;
  }
  return { cells, scored, failNoRisk, levelOf: (f: Frequency, c: Consequence): RiskLevel => riskLevel(f, c) };
}

export function toRankInputs(rows: DashRow[]): CriterionInput[] {
  return rows.filter(r => r.level != null && [1, 2, 3].includes(r.level) && r.standardCode).map(r => ({
    standard: r.standardCode, level: r.level as 1 | 2 | 3,
    result: (r.applicable ? ((r.leveled as LeveledResult) || null) : "NA"),
    sampleTotal: r.sampleTotal, samplePass: r.samplePass, risk: (r.riskLevel as RiskLevel) || null,
  }));
}
export const rankFromRows = (rows: DashRow[]) => rankHospital(toRankInputs(rows));

export function ladderFromRows(rows: DashRow[]) {
  const items: LadderItem[] = rows.filter(r => r.level != null && r.standardCode).map(r => ({
    criterion: r.standardCode, level: r.level as number,
    result: ((!r.applicable ? "NA" : (r.leveled === "PASS" || r.leveled === "FAIL" || r.leveled === "NA") ? r.leveled : null) as LadderResult),
  }));
  // Dòng tiêu chí (không phải tiểu mục) trong đợt: mức nhập tay 1–5, dùng khi tiêu chí không có tiểu mục.
  const fixed = new Map<string, number | null>();
  for (const r of rows) if (r.level == null && r.applicable && !r.bonus) fixed.set(r.standardCode || r.code, r.score);
  const byCode = new Map<string, DashRow>();
  for (const r of rows) { const k = r.level == null ? (r.standardCode || r.code) : r.standardCode; if (k && !byCode.has(k)) byCode.set(k, r); }
  return summarizeLadder(items, c => { const r = byCode.get(c); return r ? chapterKey(r) : "Chung"; }, { fixed, weightOf: c => byCode.get(c)?.weight ?? 1 });
}

// Bộ chấm điểm (83TC/48TC): điểm trung bình theo chương, % so với điểm tối đa, phân bố điểm.
// Tiêu chí điểm thưởng (bonus) không vào mẫu số điểm chuẩn: tách riêng thành bonus (vd 48TC: chuẩn 100 + thưởng tối đa +5).
export type ScoreGroup = { key: string; criteria: number; scored: number; avg: number | null; pctOfMax: number | null; dist: Record<number, number>; points: number; maxPoints: number };
export type BonusSummary = { criteria: number; scored: number; points: number; maxPoints: number };
export function scoreBreakdown(rows: DashRow[], keyOf: (r: DashRow) => string = chapterKey): { groups: ScoreGroup[]; overall: ScoreGroup; bonus: BonusSummary } {
  const build = (key: string, list: DashRow[]): ScoreGroup => {
    // Điểm trung bình có trọng số: Σ(điểm × hệ số) / Σ hệ số của tiêu chí đã chấm (QĐ 6858 mục 10.3; hệ số mặc định 1).
    const dist: Record<number, number> = {}; let sum = 0, n = 0, maxAll = 0, wSum = 0, wTot = 0, wMax = 0;
    for (const r of list) if (r.applicable) maxAll += r.maxScore ?? 5;
    for (const r of list) if (r.applicable && r.score != null) {
      const w = r.weight || 1;
      n++; sum += r.score; wSum += r.score * w; wTot += w; wMax += (r.maxScore ?? 5) * w;
      dist[r.score] = (dist[r.score] ?? 0) + 1;
    }
    return { key, criteria: list.filter(r => r.applicable).length, scored: n, avg: wTot ? wSum / wTot : null, pctOfMax: wMax ? wSum / wMax : null, dist, points: sum, maxPoints: maxAll };
  };
  const base = rows.filter(r => !r.bonus);
  const bonusRows = rows.filter(r => r.bonus && r.applicable);
  const bonus: BonusSummary = { criteria: bonusRows.length, scored: bonusRows.filter(r => r.score != null).length, points: bonusRows.reduce((a, r) => a + (r.score ?? 0), 0), maxPoints: bonusRows.reduce((a, r) => a + (r.maxScore ?? 5), 0) };
  const by = new Map<string, DashRow[]>();
  for (const r of base) (by.get(keyOf(r) || "—") ?? by.set(keyOf(r) || "—", []).get(keyOf(r) || "—")!).push(r);
  return { groups: [...by.entries()].map(([k, l]) => build(k, l)).sort((a, b) => a.key.localeCompare(b.key, "vi", { numeric: true })), overall: build("ALL", base), bonus };
}

// Sheet "Tổng quan" của Excel: số tiêu chuẩn và số tiêu chí theo chương × mức, kèm đối chiếu với con số văn bản gốc.
export type StructureItem = { itemType: string; parentId: string | null; level: number | null; standardCode: string; chapter: string; part: string };
export function structureOverview(items: StructureItem[], expected?: { parents: number; children: number }) {
  const parents = items.filter(i => i.parentId == null && i.itemType !== "SUBITEM");
  const children = items.filter(i => i.parentId != null);
  const rowsSrc = children.length ? children : parents;
  const map = new Map<string, { standards: Set<string>; byLevel: Record<number, number>; total: number }>();
  for (const i of rowsSrc) {
    const k = i.chapter || i.part || "Chung";
    const g = map.get(k) ?? map.set(k, { standards: new Set(), byLevel: {}, total: 0 }).get(k)!;
    if (i.standardCode) g.standards.add(i.standardCode);
    if (i.level != null) g.byLevel[i.level] = (g.byLevel[i.level] ?? 0) + 1;
    g.total++;
  }
  const rows = [...map.entries()].map(([key, g]) => ({ key, standards: g.standards.size, byLevel: g.byLevel, total: g.total }))
    .sort((a, b) => a.key.localeCompare(b.key, "vi", { numeric: true }));
  const check = expected ? { parentsOk: parents.length === expected.parents, childrenOk: children.length === expected.children, parents: parents.length, children: children.length, expected } : null;
  return { rows, parents: parents.length, children: children.length, check };
}
