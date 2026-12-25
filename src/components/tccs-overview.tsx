import { addCount, emptyCounts, resultOf, riskMatrixCounts, type Counts, type DashRow } from "@/lib/set-dashboard";
import { DEFAULT_THRESHOLDS, TIER_LABEL, type RankingResult } from "@/lib/leveled-ranking";
import type { Frequency, Consequence } from "@/lib/leveled-ranking";

const pct1 = (x: number) => `${(Math.round(x * 1000) / 10).toLocaleString("vi-VN")}%`;
const FREQS: Frequency[] = ["RARE", "UNLIKELY", "POSSIBLE", "LIKELY", "CERTAIN"];
const CONSEQS: Consequence[] = ["NONE", "MINOR", "MODERATE", "MAJOR", "SEVERE"];

const countsFor = (rows: DashRow[], levels: number[]): Counts => { const c = emptyCounts(); for (const r of rows) if (r.level != null && levels.includes(r.level)) addCount(c, resultOf(r)); return c; };

/** Tổng quan kiểu TCCS 01:2026/BYT (mục 5.4.2): khối kết quả xếp mức dự kiến + 4 thẻ chỉ số + bảng điều kiện theo mức. Chỉ trình bày lại dữ liệu đã tính, không đổi cách xếp mức. */
export function TccsOverview({ rows, rank }: { rows: DashRow[]; rank: RankingResult }) {
  const all = emptyCounts(); for (const r of rows) addCount(all, resultOf(r));
  const applicable = all.total - all.na; const assessed = all.pass + all.fail;
  const progress = all.total ? (all.pass + all.fail + all.na) / all.total : 0;
  const risk = riskMatrixCounts(rows);
  let veryHigh = 0, high = 0;
  for (const f of FREQS) for (const c of CONSEQS) { const n = risk.cells[`${f}|${c}`] ?? 0; const lv = risk.levelOf(f, c); if (lv === "VERY_HIGH") veryHigh += n; else if (lv === "HIGH") high += n; }
  const T = DEFAULT_THRESHOLDS;
  const tierOk = (k: "STANDARD" | "ADVANCED" | "EXCELLENT") => !rank.blockers.some((b) => b.tier === k);
  const started = assessed > 0;
  const tiers = [
    { name: "Mức Tiêu chuẩn (Mức 1)", thr: `≥ ${pct1(T.minPass)} Đạt & ≤ ${pct1(T.maxFail)} K.Đạt`, c: countsFor(rows, [1]), ok: tierOk("STANDARD") },
    { name: "Mức Nâng cao (Mức 1 + 2)", thr: `≥ ${pct1(T.minPass)} Đạt & ≤ ${pct1(T.maxFail)} K.Đạt`, c: countsFor(rows, [1, 2]), ok: tierOk("ADVANCED") },
    { name: "Mức Xuất sắc (Mức 1–2 = 100%; Mức 3)", thr: `M3 ≥ ${pct1(T.excellentL3Pass)} Đạt & ≤ ${pct1(T.excellentL3MaxFail)} K.Đạt`, c: countsFor(rows, [3]), ok: tierOk("EXCELLENT") },
  ];
  return <section className="tccs-overview" aria-label="Tổng quan TCCS 01:2026/BYT">
    <style>{`
.tccs-overview{display:grid;gap:14px}
.tccs-overview .tco-hero{display:grid;grid-template-columns:1fr minmax(260px,340px);gap:18px;padding:22px 24px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#0f2b46 0%,#14507a 60%,#1d6f8f 100%)}
.tccs-overview .tco-chip{display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.14);font-size:12px;font-weight:600}
.tccs-overview .tco-hero h2{margin:10px 0 4px;font-size:26px;line-height:1.2;color:#fff}
.tccs-overview .tco-hero p{margin:0;opacity:.8;font-size:13px}
.tccs-overview .tco-result{padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18)}
.tccs-overview .tco-result small{display:block;font-size:11px;letter-spacing:.04em;text-transform:uppercase;opacity:.8}
.tccs-overview .tco-result strong{display:block;margin:6px 0 10px;font-size:22px}
.tccs-overview .tco-track{height:8px;border-radius:99px;background:rgba(255,255,255,.2);overflow:hidden}
.tccs-overview .tco-track span{display:block;height:100%;background:#7ee0a6}
.tccs-overview .tco-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tccs-overview .tco-stat{padding:14px 16px;border:1px solid var(--line,#dfe5ec);border-radius:14px;background:#fff}
.tccs-overview .tco-stat .lb{font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase}
.tccs-overview .tco-stat .nb{font-size:30px;font-weight:700;margin:6px 0 2px}
.tccs-overview .tco-stat .sb{font-size:12px;color:#5b6775}
.tccs-overview .tco-stat.ok .lb,.tccs-overview .tco-stat.ok .nb{color:#117a4a}
.tccs-overview .tco-stat.bad .lb,.tccs-overview .tco-stat.bad .nb{color:#b3261e}
.tccs-overview .tco-stat.warn .lb,.tccs-overview .tco-stat.warn .nb{color:#a15c00}
.tccs-overview .tco-panel{border:1px solid var(--line,#dfe5ec);border-radius:14px;background:#fff;padding:16px 18px}
.tccs-overview .tco-panel h3{margin:0 0 2px;font-size:16px}
.tccs-overview .tco-panel p{margin:0 0 10px;font-size:12px;color:#5b6775}
@media (max-width:900px){.tccs-overview .tco-hero{grid-template-columns:1fr}.tccs-overview .tco-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
`}</style>
    <div className="tco-hero">
      <div>
        <span className="tco-chip">TCCS 01:2026/BYT • Bộ Y tế</span>
        <h2>Tổng quan chấm điểm chất lượng</h2>
        <p>{new Set(rows.map((r) => r.standardCode)).size} tiêu chuẩn • {all.total.toLocaleString("vi-VN")} tiêu chí</p>
      </div>
      <div className="tco-result">
        <small>Kết quả xếp mức dự kiến (Mục 5.4.2)</small>
        <strong>{started ? `${TIER_LABEL[rank.tier]}${rank.provisional ? " (tạm tính)" : ""}` : "CHƯA CHẤM ĐIỂM"}</strong>
        <small>Tiến độ chấm điểm {all.pass + all.fail + all.na}/{all.total} ({pct1(progress)})</small>
        <div className="tco-track" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.round(progress * 100)}%` }} /></div>
      </div>
    </div>
    <div className="tco-stats">
      <div className="tco-stat ok"><div className="lb">Đạt</div><div className="nb">{all.pass}</div><div className="sb">{applicable ? pct1(all.pass / applicable) : "0%"} trên {applicable.toLocaleString("vi-VN")} tiêu chí áp dụng</div></div>
      <div className="tco-stat bad"><div className="lb">Không đạt</div><div className="nb">{all.fail}</div><div className="sb">{applicable ? pct1(all.fail / applicable) : "0%"} • xem tồn tại ở mục Báo cáo</div></div>
      <div className="tco-stat"><div className="lb">Không áp dụng</div><div className="nb">{all.na}</div><div className="sb">/ {all.total.toLocaleString("vi-VN")} • loại khỏi mẫu số tính %</div></div>
      <div className="tco-stat warn"><div className="lb">Nguy cơ cao / Cảnh báo</div><div className="nb">{veryHigh + high}</div><div className="sb">Rất cao: {veryHigh} • Cao: {high}{risk.failNoRisk ? ` • ${risk.failNoRisk} chưa nhập nguy cơ` : ""}</div></div>
    </div>
    <div className="tco-panel">
      <h3>Đánh giá điều kiện xếp mức theo Mục 5.4.2</h3>
      <p>Tỷ lệ tính trên tiêu chí áp dụng của từng phạm vi; mức đạt khi mọi tiêu chuẩn áp dụng đều đạt ngưỡng.</p>
      <div className="table-wrap"><table><thead><tr><th>Phạm vi đánh giá</th><th>Ngưỡng quy định</th><th>Áp dụng</th><th>Đạt</th><th>K.Đạt</th><th>Chưa chấm</th><th>% Đạt</th><th>% K.Đạt</th><th>Trạng thái</th></tr></thead><tbody>
        {tiers.map((t) => { const app = t.c.total - t.c.na; const done = t.c.pass + t.c.fail; return <tr key={t.name}>
          <td data-label="Phạm vi"><strong>{t.name}</strong></td><td data-label="Ngưỡng">{t.thr}</td><td data-label="Áp dụng">{app}</td><td data-label="Đạt" className="text-success">{t.c.pass}</td><td data-label="K.Đạt" className={t.c.fail ? "text-danger" : undefined}>{t.c.fail}</td><td data-label="Chưa chấm">{t.c.pending}</td>
          <td data-label="% Đạt">{app ? pct1(t.c.pass / app) : "—"}</td><td data-label="% K.Đạt">{app ? pct1(t.c.fail / app) : "—"}</td>
          <td data-label="Trạng thái">{done === 0 ? <span className="status-badge">Chưa chấm</span> : <span className={`status-badge ${t.ok ? "success" : "danger"}`}>{t.ok ? "Đạt" : "Chưa đạt"}</span>}</td></tr>; })}
      </tbody></table></div>
    </div>
  </section>;
}
