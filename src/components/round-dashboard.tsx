import { CONSEQS, FREQS, addCount, breakdownBy, chapterKey, emptyCounts, ladderFromRows, passRate, rankFromRows, resultOf, riskMatrixCounts, scoreBreakdown, type Counts, type DashRow, type ScoringModel } from "@/lib/set-dashboard";
import { OverviewShell } from "@/components/overview-shell";
import { TccsOverview } from "@/components/tccs-overview";
import { RISK_LABEL, TIER_LABEL, DEFAULT_THRESHOLDS } from "@/lib/leveled-ranking";

const FREQ_VI: Record<string, string> = { RARE: "Hiếm khi xảy ra", UNLIKELY: "Thỉnh thoảng có thể xảy ra", POSSIBLE: "Có thể xảy ra", LIKELY: "Hầu hết xảy ra", CERTAIN: "Chắc chắn xảy ra" };
const CONSEQ_VI: Record<string, string> = { NONE: "Không ảnh hưởng", MINOR: "Nhỏ", MODERATE: "Trung bình", MAJOR: "Lớn", SEVERE: "Nghiêm trọng" };
const RISK_BG: Record<string, string> = { LOW: "#e6f4ea", MEDIUM: "#fff6dd", HIGH: "#ffe5cc", VERY_HIGH: "#fbd5d5" };
const pct = (x: number | null) => (x == null ? "—" : `${Math.round(x * 100)}%`);

function Bar({ value, tone }: { value: number | null; tone?: string }) {
  return <div className="progress-cell"><div className="progress-track"><span style={{ width: `${Math.round((value ?? 0) * 100)}%`, background: tone }} /></div><strong>{pct(value)}</strong></div>;
}
const fmtPts = (n: number) => (Math.round(n * 100) / 100).toLocaleString("vi-VN");

const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) =>
  <section className="panel"><div className="panel-title"><div><h2>{title}</h2>{hint ? <p>{hint}</p> : null}</div></div><div style={{ padding: "0 18px 18px", display: "grid", gap: 10 }}>{children}</div></section>;

function CountCells({ c }: { c: Counts }) {
  return <><td data-label="Đạt" className="text-success">{c.pass}</td><td data-label="Không đạt" className={c.fail ? "text-danger" : undefined}>{c.fail}</td><td data-label="N/A">{c.na}</td><td data-label="Chưa chấm">{c.pending}</td><td data-label="Tỷ lệ đạt"><Bar value={passRate(c)} /></td></>;
}

export function RoundDashboard({ model, rows, roundTitle, roundDate }: { model: ScoringModel; rows: DashRow[]; roundTitle?: string | null; roundDate?: string | null }) {
  const hdr = { roundDate, title: roundTitle?.trim() || "Tổng quan chấm điểm chất lượng" };
  if (!rows.length) return null;
  const all = emptyCounts(); for (const r of rows) addCount(all, resultOf(r));
  const done = all.pass + all.fail + all.na; const applicable = all.total - all.na;
  const hasLevel = rows.some(r => r.level != null);
  const isTccs = model === "LEVELED_PASS_FAIL" && hasLevel;

  // ----- Bộ chấm điểm (83TC, 48TC) -----
  if (model === "SCORE") {
    const s = scoreBreakdown(rows);
    // Bộ chấm điểm không có Đạt/Không đạt: coi "đã có điểm" là đã chấm để tính tiến độ theo khoa.
    const byDept = breakdownBy(rows.filter(r => r.applicable).map(r => ({ ...r, leveled: r.score != null ? "PASS" : "" })), r => r.dept || "Chưa gán khoa/phòng");
    return <div className="page-stack" style={{ gap: 14 }}>
      <OverviewShell label="Tổng quan bộ chấm điểm" chip="Bộ chấm điểm thang 1–5" title={hdr.title} roundDate={hdr.roundDate}
        subtitle={`${s.overall.criteria + s.bonus.criteria} tiêu chí áp dụng`}
        resultCaption="Kết quả tổng hợp" result={s.overall.scored + s.bonus.scored === 0 ? "CHƯA CHẤM ĐIỂM" : `Điểm trung bình ${s.overall.avg == null ? "—" : s.overall.avg.toFixed(2)} • ${pct(s.overall.pctOfMax)} điểm tối đa`}
        progressText={`Đã chấm ${s.overall.scored + s.bonus.scored}/${s.overall.criteria + s.bonus.criteria} tiêu chí`} progress={(s.overall.criteria + s.bonus.criteria) ? (s.overall.scored + s.bonus.scored) / (s.overall.criteria + s.bonus.criteria) : 0}
        stats={[
          { label: "Tiêu chí áp dụng", value: s.overall.criteria, caption: `${s.overall.scored} đã chấm điểm` },
          { label: "Điểm trung bình", value: s.overall.avg == null ? "—" : s.overall.avg.toFixed(2), caption: "thang 1–5 theo văn bản gốc", tone: "ok" },
          { label: "% so với điểm tối đa", value: pct(s.overall.pctOfMax) },
          { label: "Chưa chấm", value: s.overall.criteria - s.overall.scored + s.bonus.criteria - s.bonus.scored, tone: "warn" },
          ...(s.bonus.criteria ? [{ label: "Tổng điểm", value: fmtPts(s.overall.points + s.bonus.points), caption: `${fmtPts(s.overall.points)}/${fmtPts(s.overall.maxPoints)} điểm chuẩn + ${fmtPts(s.bonus.points)}/${fmtPts(s.bonus.maxPoints)} điểm thưởng`, tone: "ok" as const }] : []),
        ]} />
      <Section title="Điểm theo chương/nhóm" hint="Tổng hợp theo chương như bảng tổng quan của Excel; điểm trung bình tính trên tiêu chí đã chấm.">
        <div className="table-wrap"><table><thead><tr><th>Chương/nhóm</th><th>Tiêu chí</th><th>Đã chấm</th><th>Điểm TB</th><th>% điểm tối đa</th><th>Phân bố điểm 1–5</th></tr></thead><tbody>
          {s.groups.map(g => <tr key={g.key}><td data-label="Chương/nhóm"><strong>{g.key}</strong></td><td data-label="Tiêu chí">{g.criteria}</td><td data-label="Đã chấm">{g.scored}</td><td data-label="Điểm TB">{g.avg == null ? "—" : g.avg.toFixed(2)}</td><td data-label="% điểm tối đa"><Bar value={g.pctOfMax} /></td><td data-label="Phân bố">{[1, 2, 3, 4, 5].map(k => `${k}: ${g.dist[k] ?? 0}`).join(" · ")}</td></tr>)}
          {s.bonus.criteria ? <tr key="__bonus"><td data-label="Chương/nhóm"><strong>Điểm thưởng</strong></td><td data-label="Tiêu chí">{s.bonus.criteria}</td><td data-label="Đã chấm">{s.bonus.scored}</td><td data-label="Điểm TB">—</td><td data-label="% điểm tối đa">+{fmtPts(s.bonus.points)}/{fmtPts(s.bonus.maxPoints)} điểm</td><td data-label="Phân bố">cộng riêng, không tính vào điểm chuẩn</td></tr> : null}
        </tbody></table></div>
      </Section>
      <DeptTable rows={byDept} showFail={false} />
    </div>;
  }

  // ----- Bộ bậc thang 1–5 (Bộ 2.0) -----
  if (model === "LADDER_1_5") {
    const l = ladderFromRows(rows);
    const byDept = breakdownBy(rows, r => r.dept || "Chưa gán khoa/phòng");
    return <div className="page-stack" style={{ gap: 14 }}>
      <OverviewShell label="Tổng quan bộ bậc thang 1–5" chip="Bộ tiêu chí bậc thang 1–5" title={hdr.title} roundDate={hdr.roundDate}
        subtitle={`${l.overall.criteria} tiêu chí • ${all.total} tiểu mục`}
        resultCaption="Mức trung bình" result={l.overall.assessed === 0 ? "CHƯA CHẤM ĐIỂM" : `${l.overall.avg == null ? "—" : l.overall.avg.toFixed(2)}${l.provisional ? " (tạm tính)" : ""}`}
        progressText={`Tiểu mục đã chấm ${done}/${all.total}`} progress={all.total ? done / all.total : 0}
        stats={[
          { label: `Tiêu chí (${l.overall.criteria})`, value: l.overall.criteria, caption: `${l.overall.assessed} đã có mức` },
          { label: "Mức trung bình", value: l.overall.avg == null ? "—" : l.overall.avg.toFixed(2), caption: l.provisional ? "tạm tính — còn tiểu mục chưa chấm" : "đã chấm đủ", tone: "ok" },
          { label: "Tiểu mục đã chấm", value: `${done}/${all.total}` },
          { label: "Mức 4–5", value: l.overall.dist[4] + l.overall.dist[5], caption: "tiêu chí đạt mức cao", tone: "warn" },
        ]} />
      <Section title="Phân bố mức theo chương" hint="Mức tiêu chí suy ra từ bậc thang: Mức 1 là lỗi loại trừ; mức cao hơn chỉ công nhận khi đạt mọi tiểu mục của mức đó và các mức dưới.">
        <div className="table-wrap"><table><thead><tr><th>Chương</th><th>Tiêu chí</th><th>Đã có mức</th><th>Mức 1</th><th>Mức 2</th><th>Mức 3</th><th>Mức 4</th><th>Mức 5</th><th>Mức TB</th></tr></thead><tbody>
          {l.groups.map(g => <tr key={g.key}><td data-label="Chương"><strong>{g.key}</strong></td><td data-label="Tiêu chí">{g.criteria}</td><td data-label="Đã có mức">{g.assessed}</td>{[1, 2, 3, 4, 5].map(k => <td key={k} data-label={`Mức ${k}`}>{g.dist[k as 1]}</td>)}<td data-label="Mức TB">{g.avg == null ? "—" : g.avg.toFixed(2)}</td></tr>)}
          <tr className="row-total detail-total"><td><strong>Toàn bộ</strong></td><td>{l.overall.criteria}</td><td>{l.overall.assessed}</td>{[1, 2, 3, 4, 5].map(k => <td key={k}><strong>{l.overall.dist[k as 1]}</strong></td>)}<td><strong>{l.overall.avg == null ? "—" : l.overall.avg.toFixed(2)}</strong></td></tr>
        </tbody></table></div>
      </Section>
      <Section title="Mức của từng tiêu chí" hint="Dấu * = tạm tính (còn tiểu mục chưa chấm).">
        <details><summary>Xem {l.criteria.length} tiêu chí</summary><div className="table-wrap"><table><thead><tr><th>Tiêu chí</th><th>Mức</th><th>Đạt</th><th>Không đạt</th><th>N/A</th><th>Chưa chấm</th></tr></thead><tbody>
          {l.criteria.map(c => <tr key={c.criterion}><td data-label="Tiêu chí">{c.criterion}</td><td data-label="Mức"><strong>{c.level == null ? "—" : `${c.level}${c.complete ? "" : "*"}`}</strong></td><td data-label="Đạt">{c.pass}</td><td data-label="Không đạt">{c.fail}</td><td data-label="N/A">{c.na}</td><td data-label="Chưa chấm">{c.pending}</td></tr>)}
        </tbody></table></div></details>
      </Section>
      <DeptTable rows={byDept} />
    </div>;
  }

  // ----- Bộ Đạt/Không đạt: TCCS (có mức) và KSNK-Lao (trụ cột/nhóm) -----
  const groups = breakdownBy(rows, r => (isTccs ? chapterKey(r) : r.part || chapterKey(r)));
  const subGroups = isTccs ? [] : breakdownBy(rows, r => [r.part, r.chapter].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ") || "Chung");
  const byDept = breakdownBy(rows, r => r.dept || "Chưa gán khoa/phòng");
  const rank = isTccs ? rankFromRows(rows) : null;
  const risk = riskMatrixCounts(rows);
  const T = DEFAULT_THRESHOLDS;
  const tierOk = (k: "STANDARD" | "ADVANCED" | "EXCELLENT") => rank ? !rank.blockers.some(b => b.tier === k) : false;
  return <div className="page-stack" style={{ gap: 14 }}>
    {rank ? <TccsOverview rows={rows} rank={rank} title={hdr.title} roundDate={hdr.roundDate} /> : null}
    {isTccs ? null : <OverviewShell label="Tổng quan bộ Đạt/Không đạt" chip="Bộ tiêu chí Đạt / Không đạt" title={hdr.title} roundDate={hdr.roundDate}
      subtitle={`${applicable} tiêu chí áp dụng • ${all.na} không áp dụng`}
      resultCaption="Kết quả tổng hợp" result={all.pass + all.fail === 0 ? "CHƯA CHẤM ĐIỂM" : `Tỷ lệ đạt ${pct(passRate(all))}`}
      progressText={`Tiến độ chấm ${done}/${all.total} (${all.total ? Math.round((done / all.total) * 100) : 0}%)`} progress={all.total ? done / all.total : 0}
      stats={[
        { label: "Tiêu chí áp dụng", value: applicable, caption: `${all.na} không áp dụng` },
        { label: "Đạt", value: all.pass, caption: pct(passRate(all)) + " trên số đã chấm", tone: "ok" },
        { label: "Không đạt", value: all.fail, tone: "bad" },
        { label: "Chưa chấm", value: all.pending, caption: `Tiến độ ${all.total ? Math.round((done / all.total) * 100) : 0}%`, tone: "warn" },
      ]} />}

    <Section title={isTccs ? "Tổng quan theo chương" : "Tổng quan theo trụ cột/nhóm"} hint={isTccs ? "Tương ứng sheet “Tổng quan” của Excel: số tiêu chuẩn, tiêu chí theo Mức 1/2/3 và kết quả chấm." : "Kết quả chấm theo từng trụ cột và nhóm của bộ công cụ."}>
      <div className="table-wrap"><table><thead><tr><th>{isTccs ? "Chương" : "Trụ cột"}</th>{isTccs ? <><th>Tiêu chuẩn</th><th>Mức 1</th><th>Mức 2</th><th>Mức 3</th></> : <th>Tiêu chí</th>}<th>Đạt</th><th>Không đạt</th><th>N/A</th><th>Chưa chấm</th><th>Tỷ lệ đạt</th></tr></thead><tbody>
        {groups.map(g => <tr key={g.key}><td data-label="Nhóm"><strong>{g.key}</strong></td>{isTccs ? <><td data-label="Tiêu chuẩn">{g.standards}</td>{[1, 2, 3].map(k => <td key={k} data-label={`Mức ${k}`}>{g.byLevel[k]?.pass ?? 0}/{(g.byLevel[k]?.total ?? 0) - (g.byLevel[k]?.na ?? 0)}</td>)}</> : <td data-label="Tiêu chí">{g.counts.total}</td>}<CountCells c={g.counts} /></tr>)}
        <tr className="row-total detail-total"><td><strong>Tổng cộng</strong></td>{isTccs ? <><td>{new Set(rows.map(r => r.standardCode)).size}</td>{[1, 2, 3].map(k => { const c = emptyCounts(); for (const r of rows) if (r.level === k) addCount(c, resultOf(r)); return <td key={k}>{c.pass}/{c.total - c.na}</td>; })}</> : <td>{all.total}</td>}<CountCells c={all} /></tr>
      </tbody></table></div>
      {isTccs ? <p className="tiny muted">Cột Mức = số tiêu chí Đạt / số tiêu chí áp dụng.</p> : null}
    </Section>

    {!isTccs && subGroups.length > 1 ? <Section title="Chi tiết theo nhóm"><details><summary>Xem {subGroups.length} nhóm</summary><div className="table-wrap"><table><thead><tr><th>Nhóm</th><th>Tiêu chí</th><th>Đạt</th><th>Không đạt</th><th>N/A</th><th>Chưa chấm</th><th>Tỷ lệ đạt</th></tr></thead><tbody>
      {subGroups.map(g => <tr key={g.key}><td data-label="Nhóm">{g.key}</td><td data-label="Tiêu chí">{g.counts.total}</td><CountCells c={g.counts} /></tr>)}
    </tbody></table></div></details></Section> : null}

    {rank ? <Section title="Xếp mức chất lượng" hint="Tương ứng sheet “Xếp mức chất lượng”: ngưỡng áp cho từng tiêu chuẩn; bệnh viện đạt mức khi mọi tiêu chuẩn áp dụng đều đạt.">
      <div className="table-wrap"><table><thead><tr><th>Mức chất lượng</th><th>Phạm vi tiêu chí</th><th>Đạt tối thiểu</th><th>Không đạt tối đa</th><th>Điều kiện bổ sung</th><th>Hiện trạng</th></tr></thead><tbody>
        {([
          ["STANDARD", "Tiêu chí Mức 1 của mỗi tiêu chuẩn", pct(T.minPass), pct(T.maxFail), "Nguy cơ Cao/Rất cao không tính Đạt"],
          ["ADVANCED", "Tiêu chí Mức 1 và Mức 2 của mỗi tiêu chuẩn", pct(T.minPass), pct(T.maxFail), "Nguy cơ Cao/Rất cao không tính Đạt"],
          ["EXCELLENT", "Mức 1–2 đạt 100%; Mức 3 theo ngưỡng", `100% (M1–2) · ${pct(T.excellentL3Pass)} (M3)`, `0% (M1–2) · ${pct(T.excellentL3MaxFail)} (M3)`, "100% tiêu chí Mức 1 và 2 đạt"],
        ] as const).map(([k, scope, a, b, extra]) => <tr key={k}><td data-label="Mức"><strong>{TIER_LABEL[k]}</strong></td><td data-label="Phạm vi">{scope}</td><td data-label="Đạt tối thiểu">{a}</td><td data-label="Không đạt tối đa">{b}</td><td data-label="Điều kiện">{extra}</td><td data-label="Hiện trạng"><span className={`status-badge ${tierOk(k) ? "success" : "danger"}`}>{tierOk(k) ? "Đáp ứng" : `Chưa (${rank.blockers.find(x => x.tier === k)?.standards.length ?? 0} tiêu chuẩn cản)`}</span></td></tr>)}
      </tbody></table></div>
    </Section> : null}

    {rank ? <Section title="Danh mục tiêu chuẩn" hint="Tương ứng sheet “Danh mục tiêu chuẩn”: kết quả từng tiêu chuẩn theo Mức 1/2/3.">
      <details><summary>Xem {rank.perStandard.length} tiêu chuẩn</summary><div className="table-wrap"><table><thead><tr><th>Mã</th><th>Mức 1 (Đạt/áp dụng)</th><th>Mức 2</th><th>Mức 3</th><th>Không đạt</th><th>Chưa chấm</th><th>Tiêu chuẩn</th><th>Nâng cao</th><th>Xuất sắc</th></tr></thead><tbody>
        {rank.perStandard.map(s => <tr key={s.standard}><td data-label="Mã"><strong>{s.standard}</strong></td>{[s.l1, s.l2, s.l3].map((t, i) => <td key={i} data-label={`Mức ${i + 1}`}>{t.pass}/{t.applicable}</td>)}<td data-label="Không đạt" className={(s.l1.fail + s.l2.fail + s.l3.fail) ? "text-danger" : undefined}>{s.l1.fail + s.l2.fail + s.l3.fail}</td><td data-label="Chưa chấm">{s.l1.pending + s.l2.pending + s.l3.pending}</td>{[s.standardOk, s.advancedOk, s.excellentOk].map((ok, i) => <td key={i}><span className={`status-badge ${ok ? "success" : "danger"}`}>{ok ? "Đạt" : "Chưa"}</span></td>)}</tr>)}
      </tbody></table></div></details>
    </Section> : null}

    {isTccs || risk.scored || risk.failNoRisk ? <Section title="Ma trận nguy cơ" hint="Số tiêu chí Không đạt rơi vào từng ô Tần suất × Hậu quả (Bảng 3 của TCCS). Màu = mức nguy cơ.">
      <div className="table-wrap"><table><thead><tr><th>Tần suất \ Hậu quả</th>{CONSEQS.map(c => <th key={c}>{CONSEQ_VI[c]}</th>)}</tr></thead><tbody>
        {FREQS.map(f => <tr key={f}><td data-label="Tần suất"><strong>{FREQ_VI[f]}</strong></td>{CONSEQS.map(c => { const lv = risk.levelOf(f, c); const n = risk.cells[`${f}|${c}`] ?? 0; return <td key={c} data-label={CONSEQ_VI[c]} style={{ background: RISK_BG[lv], textAlign: "center" }}><strong>{n || "·"}</strong><span className="subline">{RISK_LABEL[lv]}</span></td>; })}</tr>)}
      </tbody></table></div>
      {risk.failNoRisk ? <p className="tiny muted">{risk.failNoRisk} tiêu chí Không đạt chưa nhập tần suất/hậu quả.</p> : null}
    </Section> : null}

    <DeptTable rows={byDept} />
  </div>;
}

function DeptTable({ rows, showFail = true }: { rows: ReturnType<typeof breakdownBy>; showFail?: boolean }) {
  if (!rows.length) return null;
  return <Section title="Tiến độ theo khoa/phòng chủ trì" hint="Mỗi khoa/phòng chấm phần được giao; dòng “Chưa gán” cần phân công trước khi bắt đầu đợt.">
    <div className="table-wrap"><table><thead><tr><th>Khoa/phòng</th><th>Tiêu chí</th><th>Đã chấm</th><th>Chưa chấm</th>{showFail ? <th>Không đạt</th> : null}<th>Tiến độ</th></tr></thead><tbody>
      {rows.map(g => { const doneN = g.counts.pass + g.counts.fail + g.counts.na; return <tr key={g.key}><td data-label="Khoa/phòng"><strong>{g.key}</strong></td><td data-label="Tiêu chí">{g.counts.total}</td><td data-label="Đã chấm">{doneN}</td><td data-label="Chưa chấm">{g.counts.pending}</td>{showFail ? <td data-label="Không đạt" className={g.counts.fail ? "text-danger" : undefined}>{g.counts.fail}</td> : null}<td data-label="Tiến độ"><Bar value={g.counts.total ? doneN / g.counts.total : null} /></td></tr>; })}
    </tbody></table></div>
  </Section>;
}
