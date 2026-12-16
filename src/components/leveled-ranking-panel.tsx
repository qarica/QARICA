import { RISK_LABEL, TIER_LABEL, rankHospital, type CriterionInput, type LeveledResult, type RiskLevel } from "@/lib/leveled-ranking";

export type RankingRow = {
  level: number; standardCode: string; leveled: string; sampleTotal: number | null; samplePass: number | null; riskLevel: string; applicable: boolean;
};

// Kết quả xếp hạng tạm tính theo TCCS mục 5.4 — hiển thị cho các đợt đánh giá dùng bộ chấm theo mức.
export function LeveledRankingPanel({ rows }: { rows: RankingRow[] }) {
  const inputs: CriterionInput[] = rows.filter(r => [1, 2, 3].includes(r.level) && r.standardCode).map(r => ({
    standard: r.standardCode, level: r.level as 1 | 2 | 3,
    result: (r.applicable ? (r.leveled as LeveledResult) || null : "NA"),
    sampleTotal: r.sampleTotal, samplePass: r.samplePass, risk: (r.riskLevel as RiskLevel) || null,
  }));
  if (!inputs.length) return null;
  const r = rankHospital(inputs);
  const failing = r.perStandard.filter(s => !s.standardOk || !s.advancedOk).slice(0, 12);
  const tone = r.tier === "NONE" ? "danger" : r.tier === "STANDARD" ? "warning" : "success";
  return <section className="panel">
    <div className="panel-title">
      <div><h2>Xếp hạng chất lượng (TCCS 01:2026/BYT)</h2><p>Tính theo từng tiêu chuẩn: Đạt ≥ 80% và Không đạt ≤ 5%. Sai lệch nguy cơ Cao/Rất cao tính tiêu chí đó Không đạt.</p></div>
      <span className={`status-badge ${tone}`}>{TIER_LABEL[r.tier]}{r.provisional ? " (tạm tính)" : ""}</span>
    </div>
    <div style={{ padding: "0 18px 18px", display: "grid", gap: 10 }}>
      {r.provisional ? <div className="alert warning">Còn {r.pending} tiêu chí chưa đánh giá — mức xếp hạng sẽ thay đổi khi chấm xong.</div> : null}
      {r.highRiskWarnings.length ? <div className="alert warning">Có {r.highRiskWarnings.reduce((n, w) => n + w.count, 0)} tiêu chí Không đạt với nguy cơ Cao/Rất cao ở {r.highRiskWarnings.length} tiêu chuẩn ({r.highRiskWarnings.slice(0, 10).map(w => w.standard).join(", ")}{r.highRiskWarnings.length > 10 ? ", …" : ""}). Cần ưu tiên khắc phục.</div> : null}
      {r.blockers.length ? <div className="table-wrap"><table><thead><tr><th>Mức</th><th>Tiêu chuẩn đang cản</th></tr></thead><tbody>
        {r.blockers.map(b => <tr key={b.tier}><td data-label="Mức">{TIER_LABEL[b.tier]}</td><td data-label="Tiêu chuẩn đang cản">{b.standards.slice(0, 20).join(", ")}{b.standards.length > 20 ? ` … (+${b.standards.length - 20})` : ""}</td></tr>)}
      </tbody></table></div> : <div className="alert success">Mọi tiêu chuẩn đều đáp ứng điều kiện của mức cao nhất đang xét.</div>}
      {failing.length ? <p className="tiny muted">Ví dụ chi tiết: {failing.map(s => `${s.standard} (M1 ${s.l1.pass}/${s.l1.applicable}, Không đạt ${s.l1.fail}${s.l1.highRiskFail ? `, nguy cơ cao ${s.l1.highRiskFail}` : ""})`).join(" · ")}</p> : null}
      <p className="tiny muted">Mức nguy cơ: {Object.values(RISK_LABEL).join(" / ")}.</p>
    </div>
  </section>;
}
