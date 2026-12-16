// Engine xếp hạng bộ tiêu chí nhiều mức (TCCS 01:2026/BYT, mục 5.2–5.4). Hàm thuần, không phụ thuộc DB.
// Ngưỡng cấu hình được (mặc định theo TCCS) để dùng lại cho bộ chuẩn khác.

export type LeveledResult = "PASS" | "FAIL" | "NA" | null; // null = chưa đánh giá
export type Frequency = "RARE" | "UNLIKELY" | "POSSIBLE" | "LIKELY" | "CERTAIN";
export type Consequence = "NONE" | "MINOR" | "MODERATE" | "MAJOR" | "SEVERE";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "VERY_HIGH";

// Bảng 3 – Ma trận nguy cơ (Tần suất × Hậu quả), thứ tự cột: Không ảnh hưởng, Nhỏ, Trung bình, Lớn, Nghiêm trọng.
const CONSEQ: Consequence[] = ["NONE", "MINOR", "MODERATE", "MAJOR", "SEVERE"];
const MATRIX: Record<Frequency, RiskLevel[]> = {
  RARE:     ["LOW", "LOW", "MEDIUM", "MEDIUM", "HIGH"],
  UNLIKELY: ["LOW", "LOW", "MEDIUM", "HIGH", "VERY_HIGH"],
  POSSIBLE: ["LOW", "MEDIUM", "HIGH", "HIGH", "VERY_HIGH"],
  LIKELY:   ["MEDIUM", "MEDIUM", "HIGH", "VERY_HIGH", "VERY_HIGH"],
  CERTAIN:  ["MEDIUM", "MEDIUM", "HIGH", "VERY_HIGH", "VERY_HIGH"],
};
export const riskLevel = (f: Frequency, c: Consequence): RiskLevel => MATRIX[f][CONSEQ.indexOf(c)];
export const isHighRisk = (r: RiskLevel | null | undefined) => r === "HIGH" || r === "VERY_HIGH";

export type Thresholds = {
  samplePass: number;      // tỷ lệ mẫu đạt tối thiểu để tiêu chí "Đạt" (mặc định 0,8)
  minPass: number;         // tỷ lệ tiêu chí Đạt tối thiểu (0,8)
  maxFail: number;         // tỷ lệ Không đạt tối đa (0,05)
  excellentL3Pass: number; // Xuất sắc: Mức 3 đạt tối thiểu (0,8)
  excellentL3MaxFail: number;
};
export const DEFAULT_THRESHOLDS: Thresholds = { samplePass: 0.8, minPass: 0.8, maxFail: 0.05, excellentL3Pass: 0.8, excellentL3MaxFail: 0.05 };

export type CriterionInput = {
  standard: string;               // mã tiêu chuẩn (nhóm tính tỷ lệ)
  level: 1 | 2 | 3;
  result: LeveledResult;
  sampleTotal?: number | null;    // cỡ mẫu (hồ sơ/quan sát/phỏng vấn)
  samplePass?: number | null;     // số mẫu đạt
  risk?: RiskLevel | null;        // chỉ dùng khi không đạt
};

// 5.2: kết quả hiệu lực của một tiêu chí.
export function effectiveResult(c: CriterionInput, t: Thresholds = DEFAULT_THRESHOLDS): LeveledResult {
  if (c.result === "NA") return "NA";
  if (c.sampleTotal && c.sampleTotal > 0 && c.samplePass != null && c.result !== "FAIL") {
    return c.samplePass / c.sampleTotal >= t.samplePass ? "PASS" : "FAIL";
  }
  if (c.result === "PASS" && isHighRisk(c.risk)) return "FAIL"; // nguy cơ Cao/Rất cao không được tính Đạt
  return c.result;
}

export type Tally = { pass: number; fail: number; na: number; pending: number; highRiskFail: number; applicable: number };
const emptyTally = (): Tally => ({ pass: 0, fail: 0, na: 0, pending: 0, highRiskFail: 0, applicable: 0 });
function tally(items: CriterionInput[], levels: number[], t: Thresholds): Tally {
  const out = emptyTally();
  for (const c of items) {
    if (!levels.includes(c.level)) continue;
    const r = effectiveResult(c, t);
    if (r === "NA") out.na++;
    else if (r === null) { out.pending++; out.applicable++; }
    else { out.applicable++; if (r === "PASS") out.pass++; else { out.fail++; if (isHighRisk(c.risk)) out.highRiskFail++; } }
  }
  return out;
}
const meets = (x: Tally, minPass: number, maxFail: number) =>
  x.applicable === 0 || (x.pass / x.applicable >= minPass && x.fail / x.applicable <= maxFail);
// Lỗi nguy cơ Cao/Rất cao chỉ làm chính tiêu chí đó Không đạt (đã tính trong tỷ lệ), không tự chặn cả mức: chỉ cảnh báo.

export type QualityTier = "NONE" | "STANDARD" | "ADVANCED" | "EXCELLENT";
export type StandardEval = { standard: string; l1: Tally; l2: Tally; l3: Tally; standardOk: boolean; advancedOk: boolean; excellentOk: boolean };
export type RankingResult = {
  tier: QualityTier;               // mức cao nhất đạt được trên các tiêu chí đã đánh giá
  provisional: boolean;            // còn tiêu chí chưa đánh giá
  pending: number;
  perStandard: StandardEval[];
  blockers: { tier: Exclude<QualityTier, "NONE">; standards: string[] }[]; // tiêu chuẩn cản từng mức
  highRiskWarnings: { standard: string; count: number }[]; // tiêu chí Không đạt có nguy cơ Cao/Rất cao (cảnh báo, không chặn mức)
};

// 5.4: ngưỡng áp cho TỪNG tiêu chuẩn; bệnh viện đạt mức khi mọi tiêu chuẩn áp dụng đều đạt.
export function rankHospital(items: CriterionInput[], t: Thresholds = DEFAULT_THRESHOLDS): RankingResult {
  const byStd = new Map<string, CriterionInput[]>();
  for (const c of items) { (byStd.get(c.standard) ?? byStd.set(c.standard, []).get(c.standard)!).push(c); }
  const perStandard: StandardEval[] = [];
  for (const [standard, list] of [...byStd.entries()].sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }))) {
    const l1 = tally(list, [1], t), l2 = tally(list, [2], t), l3 = tally(list, [3], t), l12 = tally(list, [1, 2], t);
    const standardOk = meets(l1, t.minPass, t.maxFail);
    const advancedOk = meets(l12, t.minPass, t.maxFail);
    const excellentOk = l12.fail === 0 && l12.pending === 0 && meets(l3, t.excellentL3Pass, t.excellentL3MaxFail);
    perStandard.push({ standard, l1, l2, l3, standardOk, advancedOk, excellentOk });
  }
  const bad = (k: "standardOk" | "advancedOk" | "excellentOk") => perStandard.filter(s => !s[k]).map(s => s.standard);
  const blockers = ([["STANDARD", bad("standardOk")], ["ADVANCED", bad("advancedOk")], ["EXCELLENT", bad("excellentOk")]] as const)
    .filter(([, s]) => s.length).map(([tier, standards]) => ({ tier, standards }));
  const pending = perStandard.reduce((n, s) => n + s.l1.pending + s.l2.pending + s.l3.pending, 0);
  // Mức cao hơn chỉ xét khi bộ có tiêu chí ở mức tương ứng (tránh "đạt" chỉ vì không có dữ liệu Mức 2/3).
  const hasL2 = perStandard.some(s => s.l2.applicable > 0), hasL3 = perStandard.some(s => s.l3.applicable > 0);
  let tier: QualityTier = "NONE";
  if (perStandard.length && !bad("standardOk").length) tier = "STANDARD";
  if (tier === "STANDARD" && hasL2 && !bad("advancedOk").length) tier = "ADVANCED";
  if (tier === "ADVANCED" && hasL3 && !bad("excellentOk").length) tier = "EXCELLENT";
  const highRiskWarnings = perStandard
    .map(s => ({ standard: s.standard, count: s.l1.highRiskFail + s.l2.highRiskFail + s.l3.highRiskFail }))
    .filter(w => w.count > 0);
  return { tier, provisional: pending > 0, pending, perStandard, blockers, highRiskWarnings };
}

export const TIER_LABEL: Record<QualityTier, string> = { NONE: "Chưa đạt mức Tiêu chuẩn", STANDARD: "Mức Chất lượng Tiêu chuẩn", ADVANCED: "Mức Chất lượng Nâng cao", EXCELLENT: "Mức Chất lượng Xuất sắc" };
export const RISK_LABEL: Record<RiskLevel, string> = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao", VERY_HIGH: "Rất cao" };
