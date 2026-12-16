// So sánh 3 phiên bản bộ tiêu chí chất lượng bệnh viện: Bộ 83 tiêu chí → Bộ 2.0 (bản 2026) → TCCS 01:2026/BYT.
// File này thuần hàm (không import "@/..."), để vitest kiểm thử được và dùng chung cho trang xem và route xuất Excel.
//   Bước 1 (83 → 2.0): ghép theo mã giống nhau. Cùng tên = Giữ nguyên, khác tên = Đổi tên, không còn mã = Bỏ ở bộ 2.0.
//   Bước 2 (→ TCCS): ghép theo bảng criteria_crosswalk (nguồn bộ 2.0; tiêu chí đã bỏ ở bộ 2.0 lấy nguồn bộ 83).
//   Tiêu chuẩn TCCS không có tiêu chí cũ nào trỏ tới = Mới hoàn toàn.

export const COMPARE_SETS = { v83: "83TC-BYT", v20: "BV2.0-2026", tccs: "TCCS-01-2026-BYT" } as const;

export type CompareCriterion = { code: string; title: string; ownerDepartmentId?: string | null; sequence?: number | null };
export type CompareTarget = CompareCriterion & { group?: string | null };
export type CompareLink = { sourceSet: string; sourceCode: string; targetSet: string; targetCode: string; confidence: string };
export type CompareFlags = { updated: number; pending: number };

export type Step1 = "SAME" | "RENAMED" | "DROPPED";
export type Step2 = "ONE" | "SPLIT" | "MERGE" | "SPLIT_MERGE" | "NONE" | "NEW";
export type ChangeTag = "SAME" | "RENAMED" | "UPDATED_2026" | "DROPPED" | "SPLIT" | "MERGE" | "NO_TCCS" | "NEW";

export type CompareTargetRef = { code: string; title: string; confidence: string; sharedWith: string[] };
export type CompareRow = {
  key: string;
  part: string; // A-E theo bộ 83, "TCCS" với tiêu chuẩn mới
  code83: string | null; title83: string | null;
  code20: string | null; title20: string | null;
  flags: CompareFlags;
  targets: CompareTargetRef[];
  step1: Step1 | null; step2: Step2;
  tags: ChangeTag[];
  ownerDepartmentId: string | null;
};

export const PART_LABELS: Record<string, string> = {
  A: "Phần A. Hướng đến người bệnh",
  B: "Phần B. Phát triển nguồn nhân lực",
  C: "Phần C. Hoạt động chuyên môn",
  D: "Phần D. Hoạt động cải tiến chất lượng",
  E: "Phần E. Tiêu chí đặc thù chuyên khoa",
  TCCS: "Chỉ có ở TCCS 01:2026",
};

export const STEP1_LABELS: Record<Step1, string> = { SAME: "Giữ nguyên", RENAMED: "Đổi tên", DROPPED: "Bỏ ở bộ 2.0" };
export const STEP2_LABELS: Record<Step2, string> = {
  ONE: "Tương ứng 1 tiêu chuẩn", SPLIT: "Tách", MERGE: "Gộp", SPLIT_MERGE: "Tách và gộp", NONE: "Chưa có tiêu chuẩn tương ứng", NEW: "Mới hoàn toàn",
};
export const TAG_LABELS: Record<ChangeTag, string> = {
  SAME: "Giữ nguyên", RENAMED: "Đổi tên", UPDATED_2026: "Cập nhật 2026", DROPPED: "Bỏ ở bộ 2.0",
  SPLIT: "Tách", MERGE: "Gộp", NO_TCCS: "Chưa có tiêu chuẩn TCCS", NEW: "Mới hoàn toàn",
};
export const TAG_ORDER: ChangeTag[] = ["SAME", "RENAMED", "UPDATED_2026", "DROPPED", "SPLIT", "MERGE", "NO_TCCS", "NEW"];

const CONF_RANK: Record<string, number> = { Cao: 0, "Trung bình": 1, "Thấp": 2 };

/** So tên: bỏ khác biệt hoa/thường, khoảng trắng, dấu câu cuối. Không bỏ dấu tiếng Việt (đổi dấu là đổi chữ). */
export function sameTitle(a: string | null | undefined, b: string | null | undefined): boolean {
  const norm = (s: string | null | undefined) => String(s ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").replace(/[\s.;:,]+$/g, "").trim();
  return norm(a) === norm(b);
}

/** Sắp mã kiểu "A1.10" sau "A1.9", "8.4.10" sau "8.4.9". */
export function compareCode(a: string, b: string): number {
  const parts = (s: string) => s.split(/(\d+)/).filter(Boolean).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = x[i], q = y[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    if (p === q) continue;
    if (typeof p === "number" && typeof q === "number") return p - q;
    return String(p) < String(q) ? -1 : 1;
  }
  return 0;
}

export function partOf(code83: string | null): string {
  const m = /^([A-E])/.exec(code83 ?? "");
  return m ? m[1] : "TCCS";
}

export function buildVersionComparison(input: {
  v83: CompareCriterion[];
  v20: CompareCriterion[];
  tccs: CompareTarget[];
  links: CompareLink[];
  flags20?: Map<string, CompareFlags>;
}): CompareRow[] {
  const v20ByCode = new Map(input.v20.map((c) => [c.code, c]));
  const tccsByCode = new Map(input.tccs.map((c) => [c.code, c]));
  const links = input.links.filter((l) => l.targetSet === COMPARE_SETS.tccs && tccsByCode.has(l.targetCode));

  // Nguồn của mỗi chuỗi: mã có trong bộ 2.0 lấy cặp nguồn 2.0; mã đã bỏ ở bộ 2.0 lấy cặp nguồn 83.
  const linksFor = (code: string, inV20: boolean) => links.filter((l) => l.sourceCode === code && l.sourceSet === (inV20 ? COMPARE_SETS.v20 : COMPARE_SETS.v83));
  const chains = input.v83.map((c) => ({ c, inV20: v20ByCode.has(c.code), list: linksFor(c.code, v20ByCode.has(c.code)) }));
  // Bộ 2.0 không có mã mới so với bộ 83, nhưng nếu sau này có thì vẫn hiện (không có cột bộ 83).
  const only20 = input.v20.filter((c) => !input.v83.some((x) => x.code === c.code));
  for (const c of only20) chains.push({ c, inV20: true, list: linksFor(c.code, true) });

  const sourcesOfTarget = new Map<string, Set<string>>();
  for (const ch of chains) for (const l of ch.list) {
    const s = sourcesOfTarget.get(l.targetCode) ?? new Set<string>();
    s.add(ch.c.code);
    sourcesOfTarget.set(l.targetCode, s);
  }

  const rows: CompareRow[] = chains.map(({ c, inV20, list }) => {
    const is83 = input.v83.some((x) => x.code === c.code);
    const c20 = v20ByCode.get(c.code) ?? null;
    const flags = input.flags20?.get(c.code) ?? { updated: 0, pending: 0 };
    const seen = new Map<string, CompareTargetRef>();
    for (const l of list) {
      const t = tccsByCode.get(l.targetCode)!;
      const prev = seen.get(t.code);
      if (prev && (CONF_RANK[prev.confidence] ?? 9) <= (CONF_RANK[l.confidence] ?? 9)) continue;
      seen.set(t.code, { code: t.code, title: t.title, confidence: l.confidence, sharedWith: Array.from(sourcesOfTarget.get(t.code) ?? []).filter((x) => x !== c.code).sort(compareCode) });
    }
    const targets = Array.from(seen.values()).sort((a, b) => compareCode(a.code, b.code));
    const step1: Step1 | null = !is83 ? null : !inV20 ? "DROPPED" : sameTitle(c.title, c20?.title) ? "SAME" : "RENAMED";
    const merged = targets.some((t) => t.sharedWith.length > 0);
    const step2: Step2 = targets.length === 0 ? "NONE" : targets.length > 1 ? (merged ? "SPLIT_MERGE" : "SPLIT") : merged ? "MERGE" : "ONE";
    const tags: ChangeTag[] = [];
    if (step1 === "SAME" && flags.updated + flags.pending === 0) tags.push("SAME");
    if (step1 === "RENAMED") tags.push("RENAMED");
    if (flags.updated + flags.pending > 0) tags.push("UPDATED_2026");
    if (step1 === "DROPPED") tags.push("DROPPED");
    if (step2 === "SPLIT" || step2 === "SPLIT_MERGE") tags.push("SPLIT");
    if (step2 === "MERGE" || step2 === "SPLIT_MERGE") tags.push("MERGE");
    if (step2 === "NONE") tags.push("NO_TCCS");
    return {
      key: `c:${c.code}`, part: partOf(c.code),
      code83: is83 ? c.code : null, title83: is83 ? c.title : null,
      code20: c20 ? c20.code : null, title20: c20 ? c20.title : null,
      flags, targets, step1, step2, tags,
      ownerDepartmentId: c20?.ownerDepartmentId ?? c.ownerDepartmentId ?? null,
    };
  });

  for (const t of input.tccs) {
    if (sourcesOfTarget.has(t.code)) continue;
    rows.push({
      key: `t:${t.code}`, part: "TCCS", code83: null, title83: null, code20: null, title20: null,
      flags: { updated: 0, pending: 0 }, targets: [{ code: t.code, title: t.title, confidence: "", sharedWith: [] }],
      step1: null, step2: "NEW", tags: ["NEW"], ownerDepartmentId: t.ownerDepartmentId ?? null,
    });
  }
  return rows.sort((a, b) => {
    if ((a.part === "TCCS") !== (b.part === "TCCS")) return a.part === "TCCS" ? 1 : -1;
    return compareCode(a.code83 ?? a.code20 ?? a.targets[0]?.code ?? "", b.code83 ?? b.code20 ?? b.targets[0]?.code ?? "");
  });
}

/** Đếm số dòng theo từng nhãn (một dòng có thể có nhiều nhãn). */
export function countTags(rows: CompareRow[]): Record<ChangeTag, number> {
  const out = Object.fromEntries(TAG_ORDER.map((t) => [t, 0])) as Record<ChangeTag, number>;
  for (const r of rows) for (const t of r.tags) out[t]++;
  return out;
}

export type CompareFilter = { part?: string; tag?: ChangeTag | ""; department?: string; q?: string };

export function filterRows(rows: CompareRow[], f: CompareFilter): CompareRow[] {
  const q = String(f.q ?? "").normalize("NFC").toLowerCase().trim();
  return rows.filter((r) => {
    if (f.part && r.part !== f.part) return false;
    if (f.tag && !r.tags.includes(f.tag)) return false;
    if (f.department && r.ownerDepartmentId !== f.department) return false;
    if (q) {
      const hay = [r.code83, r.title83, r.code20, r.title20, ...r.targets.flatMap((t) => [t.code, t.title])].filter(Boolean).join(" ").normalize("NFC").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** Trang tính so sánh (định dạng write-excel-file). */
export function buildCompareSheet(rows: CompareRow[], deptName: (id: string | null) => string) {
  const heads = ["STT", "Phần", "Mã bộ 83", "Tên trong bộ 83", "Mã bộ 2.0", "Tên trong bộ 2.0", "83 → 2.0", "Tiểu mục cập nhật 2026", "Tiêu chuẩn TCCS tương ứng", "→ TCCS", "Độ tin cậy ghép", "Khoa chủ trì", "Nhãn thay đổi"];
  const widths = [6, 18, 10, 50, 10, 50, 14, 12, 60, 18, 16, 24, 30];
  const bold = { fontWeight: "bold" as const };
  const body = rows.map((r, i) => [
    { value: i + 1, type: Number },
    { value: PART_LABELS[r.part] ?? r.part, wrap: true },
    { value: r.code83 ?? "" },
    { value: r.title83 ?? "", wrap: true },
    { value: r.code20 ?? "" },
    { value: r.title20 ?? "", wrap: true },
    { value: r.step1 ? STEP1_LABELS[r.step1] : "" },
    { value: r.flags.updated + r.flags.pending > 0 ? `${r.flags.updated}${r.flags.pending ? ` (+${r.flags.pending} chờ QĐ)` : ""}` : "" },
    { value: r.targets.map((t) => `${t.code} ${t.title}`).join("\n"), wrap: true },
    { value: STEP2_LABELS[r.step2] },
    { value: r.targets.map((t) => t.confidence).filter(Boolean).join(", ") },
    { value: deptName(r.ownerDepartmentId), wrap: true },
    { value: r.tags.map((t) => TAG_LABELS[t]).join(", "), wrap: true },
  ]);
  return {
    sheet: "So sánh phiên bản",
    data: [
      [{ value: "SO SÁNH PHIÊN BẢN BỘ TIÊU CHÍ: BỘ 83 TIÊU CHÍ → BỘ 2.0 (2026) → TCCS 01:2026/BYT", ...bold, columnSpan: heads.length }],
      heads.map((h) => ({ value: h, ...bold, backgroundColor: "#E5E7EB", wrap: true })),
      ...(body.length ? body : [[{ value: "Không có dòng nào khớp bộ lọc.", columnSpan: heads.length }]]),
    ],
    columns: widths.map((width) => ({ width })),
    stickyRowsCount: 2,
  };
}
