// Chấm bậc thang 1–5 (Bộ tiêu chí chất lượng bệnh viện 2.0). Hàm thuần, không phụ thuộc DB.
// Mỗi tiểu mục chấm Đạt/Không đạt/Không áp dụng (đúng cột ĐẠT/KHÔNG ĐẠT của file nguồn); mức của tiêu chí suy ra:
//  - Mức 1 là nhóm LỖI LOẠI TRỪ ("Thiếu biển hiệu…"): "Đạt" = không có lỗi. Chỉ cần một lỗi Mức 1 → tiêu chí ở Mức 1.
//  - Không có lỗi Mức 1 → xét lần lượt Mức 2…5: một mức chỉ được công nhận khi mọi tiểu mục áp dụng của mức đó
//    và các mức thấp hơn đều Đạt (cách tính bậc thang của QĐ 6858). Gặp Không đạt đầu tiên thì dừng.
//  - Mức không còn tiểu mục áp dụng (toàn N/A) được bỏ qua. Còn tiểu mục chưa chấm → kết quả "tạm tính" (cận dưới).

export type LadderResult = "PASS" | "FAIL" | "NA" | null;
export type LadderItem = { criterion: string; level: number; result: LadderResult };
export type LadderCriterion = { criterion: string; level: number | null; complete: boolean; pending: number; fail: number; pass: number; na: number };

export function ladderLevel(items: LadderItem[]): Omit<LadderCriterion, "criterion"> {
  const by = new Map<number, LadderItem[]>();
  for (const i of items) (by.get(i.level) ?? by.set(i.level, []).get(i.level)!).push(i);
  const count = (r: LadderResult) => items.filter(i => i.result === r).length;
  const tally = { pass: count("PASS"), fail: count("FAIL"), na: count("NA"), pending: count(null) };
  const assessed = tally.pass + tally.fail + tally.na;
  if (assessed === 0) return { level: null, complete: false, ...tally };
  if ((by.get(1) ?? []).some(i => i.result === "FAIL")) return { level: 1, complete: true, ...tally };
  let achieved = 1;
  const l1Pending = (by.get(1) ?? []).some(i => i.result === null);
  for (let lv = 2; lv <= 5; lv++) {
    const applicable = (by.get(lv) ?? []).filter(i => i.result !== "NA");
    if (applicable.some(i => i.result === "FAIL")) return { level: achieved, complete: !l1Pending && !hasPendingBelow(by, lv), ...tally };
    if (applicable.some(i => i.result === null)) return { level: achieved, complete: false, ...tally };
    if (applicable.length) achieved = lv; // mức có tiểu mục áp dụng và tất cả Đạt
  }
  return { level: achieved, complete: !l1Pending, ...tally };
}
function hasPendingBelow(by: Map<number, LadderItem[]>, lv: number) {
  for (let k = 1; k < lv; k++) if ((by.get(k) ?? []).some(i => i.result === null)) return true;
  return false;
}

export type LadderGroupSummary = { key: string; criteria: number; assessed: number; avg: number | null; dist: Record<1 | 2 | 3 | 4 | 5, number> };
export type LadderSummary = { criteria: LadderCriterion[]; overall: LadderGroupSummary; groups: LadderGroupSummary[]; provisional: boolean };

const emptyDist = (): Record<1 | 2 | 3 | 4 | 5, number> => ({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
function summarizeGroup(key: string, list: LadderCriterion[]): LadderGroupSummary {
  const dist = emptyDist(); let sum = 0, n = 0;
  for (const c of list) if (c.level != null) { dist[c.level as 1 | 2 | 3 | 4 | 5]++; sum += c.level; n++; }
  return { key, criteria: list.length, assessed: n, avg: n ? sum / n : null, dist };
}

// groupOf: nhóm tổng hợp của một tiêu chí (ví dụ chương A1, B2…).
export function summarizeLadder(items: LadderItem[], groupOf: (criterion: string) => string): LadderSummary {
  const byCrit = new Map<string, LadderItem[]>();
  for (const i of items) (byCrit.get(i.criterion) ?? byCrit.set(i.criterion, []).get(i.criterion)!).push(i);
  const criteria: LadderCriterion[] = [...byCrit.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }))
    .map(([criterion, list]) => ({ criterion, ...ladderLevel(list) }));
  const byGroup = new Map<string, LadderCriterion[]>();
  for (const c of criteria) { const g = groupOf(c.criterion); (byGroup.get(g) ?? byGroup.set(g, []).get(g)!).push(c); }
  const groups = [...byGroup.entries()].map(([k, l]) => summarizeGroup(k, l));
  return { criteria, overall: summarizeGroup("ALL", criteria), groups, provisional: criteria.some(c => !c.complete) };
}
