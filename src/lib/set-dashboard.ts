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
  const byCode = new Map(rows.map(r => [r.standardCode, r]));
  return summarizeLadder(items, c => { const r = byCode.get(c); return r ? chapterKey(r) : "Chung"; });
}

// Bộ chấm điểm (83TC/48TC): điểm trung bình theo chương, % so với điểm tối đa, phân bố điểm.
export type ScoreGroup = { key: string; criteria: number; scored: number; avg: number | null; pctOfMax: number | null; dist: Record<number, number> };
export function scoreBreakdown(rows: DashRow[], keyOf: (r: DashRow) => string = chapterKey): { groups: ScoreGroup[]; overall: ScoreGroup } {
  const build = (key: string, list: DashRow[]): ScoreGroup => {
    const dist: Record<number, number> = {}; let sum = 0, max = 0, n = 0;
    for (const r of list) if (r.applicable && r.score != null) { n++; sum += r.score; max += r.maxScore ?? 5; dist[r.score] = (dist[r.score] ?? 0) + 1; }
    return { key, criteria: list.filter(r => r.applicable).length, scored: n, avg: n ? sum / n : null, pctOfMax: max ? sum / max : null, dist };
  };
  const by = new Map<string, DashRow[]>();
  for (const r of rows) (by.get(keyOf(r) || "—") ?? by.set(keyOf(r) || "—", []).get(keyOf(r) || "—")!).push(r);
  return { groups: [...by.entries()].map(([k, l]) => build(k, l)).sort((a, b) => a.key.localeCompare(b.key, "vi", { numeric: true })), overall: build("ALL", rows) };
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
