import { addCount, emptyCounts, resultOf, riskMatrixCounts, type Counts, type DashRow } from "@/lib/set-dashboard";
import { OverviewShell } from "@/components/overview-shell";
import { DEFAULT_THRESHOLDS, TIER_LABEL, type RankingResult } from "@/lib/leveled-ranking";
import type { Frequency, Consequence } from "@/lib/leveled-ranking";

const pct1 = (x: number) => `${(Math.round(x * 1000) / 10).toLocaleString("vi-VN")}%`;
const FREQS: Frequency[] = ["RARE", "UNLIKELY", "POSSIBLE", "LIKELY", "CERTAIN"];
const CONSEQS: Consequence[] = ["NONE", "MINOR", "MODERATE", "MAJOR", "SEVERE"];

const countsFor = (rows: DashRow[], levels: number[]): Counts => { const c = emptyCounts(); for (const r of rows) if (r.level != null && levels.includes(r.level)) addCount(c, resultOf(r)); return c; };

type Std = { code: string; name: string; part: string; chapter: string; lv: Record<1 | 2 | 3, { done: number; total: number }>; c: Counts };
/** Gom tiêu chí theo tiêu chuẩn: tiến độ từng Mức (đã chấm/tổng, không tính N/A vào mẫu số) và trạng thái. */
function standardsOf(rows: DashRow[]): Std[] {
  const m = new Map<string, Std>();
  for (const r of rows) {
    if (!r.standardCode) continue;
    let e = m.get(r.standardCode);
    if (!e) { e = { code: r.standardCode, name: r.standardName, part: r.part || "Chung", chapter: r.chapter, lv: { 1: { done: 0, total: 0 }, 2: { done: 0, total: 0 }, 3: { done: 0, total: 0 } }, c: emptyCounts() }; m.set(r.standardCode, e); }
    const res = resultOf(r); addCount(e.c, res);
    if (r.level != null && r.level >= 1 && r.level <= 3 && res !== "NA") { const b = e.lv[r.level as 1]; b.total++; if (res === "PASS" || res === "FAIL") b.done++; }
  }
  return [...m.values()];
}
const statusOf = (c: Counts) => c.fail ? { t: "Có K.Đạt", k: "bad" } : c.pass + c.fail + c.na === 0 ? { t: "Chưa chấm", k: "" } : c.pending ? { t: "Đang chấm", k: "mid" } : { t: "Hoàn thành", k: "ok" };

/** Tổng quan kiểu TCCS 01:2026/BYT (mục 5.4.2): khối kết quả xếp mức dự kiến + 4 thẻ chỉ số + bảng điều kiện theo mức. Chỉ trình bày lại dữ liệu đã tính, không đổi cách xếp mức. */
export function TccsOverview({ rows, rank, title, roundDate }: { rows: DashRow[]; rank: RankingResult; title?: string; roundDate?: string | null }) {
  const all = emptyCounts(); for (const r of rows) addCount(all, resultOf(r));
  const applicable = all.total - all.na; const assessed = all.pass + all.fail;
  const progress = all.total ? (all.pass + all.fail + all.na) / all.total : 0;
  const risk = riskMatrixCounts(rows);
  let veryHigh = 0, high = 0;
  for (const f of FREQS) for (const c of CONSEQS) { const n = risk.cells[`${f}|${c}`] ?? 0; const lv = risk.levelOf(f, c); if (lv === "VERY_HIGH") veryHigh += n; else if (lv === "HIGH") high += n; }
  const T = DEFAULT_THRESHOLDS;
  const stdMap = new Map<string, Std[]>(); for (const e of standardsOf(rows)) { const a = stdMap.get(e.part); if (a) a.push(e); else stdMap.set(e.part, [e]); }
  const parts = [...stdMap.entries()].sort((a, b) => a[0].localeCompare(b[0], "vi")).map(([p, l]) => [p, l.sort((x, y) => x.code.localeCompare(y.code, "vi", { numeric: true }))] as const);
  const tierOk = (k: "STANDARD" | "ADVANCED" | "EXCELLENT") => !rank.blockers.some((b) => b.tier === k);
  const started = assessed > 0;
  const tiers = [
    { name: "Mức Tiêu chuẩn (Mức 1)", thr: `≥ ${pct1(T.minPass)} Đạt & ≤ ${pct1(T.maxFail)} K.Đạt`, c: countsFor(rows, [1]), ok: tierOk("STANDARD") },
    { name: "Mức Nâng cao (Mức 1 + 2)", thr: `≥ ${pct1(T.minPass)} Đạt & ≤ ${pct1(T.maxFail)} K.Đạt`, c: countsFor(rows, [1, 2]), ok: tierOk("ADVANCED") },
    { name: "Mức Xuất sắc (Mức 1–2 = 100%; Mức 3)", thr: `M3 ≥ ${pct1(T.excellentL3Pass)} Đạt & ≤ ${pct1(T.excellentL3MaxFail)} K.Đạt`, c: countsFor(rows, [3]), ok: tierOk("EXCELLENT") },
  ];
  return <OverviewShell label="Tổng quan TCCS 01:2026/BYT" chip="TCCS 01:2026/BYT • Bộ Y tế" title={title ?? "Tổng quan chấm điểm chất lượng"} roundDate={roundDate}
    subtitle={`${new Set(rows.map((r) => r.standardCode)).size} tiêu chuẩn • ${all.total.toLocaleString("vi-VN")} tiêu chí`}
    resultCaption="Kết quả xếp mức dự kiến (Mục 5.4.2)" result={started ? `${TIER_LABEL[rank.tier]}${rank.provisional ? " (tạm tính)" : ""}` : "CHƯA CHẤM ĐIỂM"}
    progressText={`Tiến độ chấm điểm ${all.pass + all.fail + all.na}/${all.total} (${pct1(progress)})`} progress={progress}
    stats={[
      { label: "Đạt", value: all.pass, caption: `${applicable ? pct1(all.pass / applicable) : "0%"} trên ${applicable.toLocaleString("vi-VN")} tiêu chí áp dụng`, tone: "ok" },
      { label: "Không đạt", value: all.fail, caption: `${applicable ? pct1(all.fail / applicable) : "0%"} • xem tồn tại ở mục Báo cáo`, tone: "bad" },
      { label: "Không áp dụng", value: all.na, caption: `/ ${all.total.toLocaleString("vi-VN")} • loại khỏi mẫu số tính %` },
      { label: "Nguy cơ cao / Cảnh báo", value: veryHigh + high, caption: `Rất cao: ${veryHigh} • Cao: ${high}${risk.failNoRisk ? ` • ${risk.failNoRisk} chưa nhập nguy cơ` : ""}`, tone: "warn" },
    ]}>
    <div className="ov-panel">
      <h3>Đánh giá điều kiện xếp mức theo Mục 5.4.2</h3>
      <p>Tỷ lệ tính trên tiêu chí áp dụng của từng phạm vi; mức đạt khi mọi tiêu chuẩn áp dụng đều đạt ngưỡng.</p>
      <div className="table-wrap"><table><thead><tr><th>Phạm vi đánh giá</th><th>Ngưỡng quy định</th><th>Áp dụng</th><th>Đạt</th><th>K.Đạt</th><th>Chưa chấm</th><th>% Đạt</th><th>% K.Đạt</th><th>Trạng thái</th></tr></thead><tbody>
        {tiers.map((t) => { const app = t.c.total - t.c.na; const done = t.c.pass + t.c.fail; return <tr key={t.name}>
          <td data-label="Phạm vi"><strong>{t.name}</strong></td><td data-label="Ngưỡng">{t.thr}</td><td data-label="Áp dụng">{app}</td><td data-label="Đạt" className="text-success">{t.c.pass}</td><td data-label="K.Đạt" className={t.c.fail ? "text-danger" : undefined}>{t.c.fail}</td><td data-label="Chưa chấm">{t.c.pending}</td>
          <td data-label="% Đạt">{app ? pct1(t.c.pass / app) : "—"}</td><td data-label="% K.Đạt">{app ? pct1(t.c.fail / app) : "—"}</td>
          <td data-label="Trạng thái">{done === 0 ? <span className="status-badge">Chưa chấm</span> : <span className={`status-badge ${t.ok ? "success" : "danger"}`}>{t.ok ? "Đạt" : "Chưa đạt"}</span>}</td></tr>; })}
      </tbody></table></div>
    </div>
    <div className="ov-panel">
      <h3>Phân loại theo Mức (Mục 5.1)</h3>
      <p>Tỷ lệ Đạt trên tiêu chí áp dụng của từng Mức.</p>
      {([[1, "Mức 1 (Cấu trúc)"], [2, "Mức 2 (Quy trình)"], [3, "Mức 3 (Kết quả)"]] as const).map(([k, nm]) => { const c = countsFor(rows, [k]); const app = c.total - c.na; const v = app ? c.pass / app : 0; return <div className="ov-lv" key={k}><span>{nm}</span><div className="bar" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.round(v * 100)}%` }} /></div><b>{pct1(v)}</b></div>; })}
    </div>
    <div className="ov-panel">
      <h3>Tiêu chuẩn theo phần</h3>
      <p>Tiến độ chấm từng tiêu chuẩn theo Mức 1/2/3 (đã chấm/tổng, không tính tiêu chí không áp dụng).</p>
      {parts.map(([part, list]) => <details className="ov-part" key={part}><summary><span>{part}</span><span className="ov-pill mid">{list.length} TC</span></summary>
        <div className="ov-cards">{list.map((e) => { const st = statusOf(e.c); return <div className="ov-card" key={e.code}>
          <div className="top"><span className="code">TC {e.code}</span><span className={`ov-pill ${st.k}`}>{st.t}</span></div>
          <div className="nm">{e.name}</div>
          <div className="ms">{([1, 2, 3] as const).map((k) => <span key={k}>M{k}: <strong>{e.lv[k].done}/{e.lv[k].total}</strong></span>)}<span className="text-success"><strong>{e.c.pass}</strong> Đạt</span></div>
        </div>; })}</div></details>)}
    </div>
  </OverviewShell>;
}
