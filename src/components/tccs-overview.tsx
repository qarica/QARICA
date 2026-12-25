import { addCount, breakdownBy, chapterKey, emptyCounts, resultOf, riskMatrixCounts, type Counts, type DashRow } from "@/lib/set-dashboard";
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


const CONSEQ_GUIDE: [string, string][] = [
  ["Không ảnh hưởng", "Không gây tác động bất lợi."],
  ["Nhỏ", "Không gây hậu quả đáng kể, chỉ cần điều trị hoặc can thiệp đơn giản."],
  ["Trung bình", "Gây hậu quả ở mức trung bình khiến phải điều trị."],
  ["Lớn", "Ảnh hưởng người bệnh/con người ở mức phải nhập viện hoặc kéo dài thời gian điều trị."],
  ["Nghiêm trọng", "Gây tử vong, thương tật hoặc ảnh hưởng nghiêm trọng lâu dài."],
];
/** Quy tắc & Hướng dẫn (Mục 5.1–5.4 TCCS 01:2026/BYT): nội dung tham chiếu, thu gọn mặc định. Ngưỡng Mục 5.4 lấy từ cùng hằng số với bộ máy xếp mức. */
function TccsGuide() {
  const T = DEFAULT_THRESHOLDS;
  return <details className="ov-part"><summary><span>Quy tắc &amp; Hướng dẫn (Mục 5.1–5.4)</span></summary><div style={{ padding: "0 12px 12px" }}>
    <h3>5.1. Nguyên tắc phân chia 3 Mức (Mô hình Donabedian)</h3>
    <div className="ov-g"><h4>Mức 1. Nhận thức và Cấu trúc</h4><p>Hiểu rõ yêu cầu cơ bản của tiêu chuẩn, tuân thủ pháp luật liên quan và thiết lập các yếu tố nền tảng về cơ cấu tổ chức, trách nhiệm quản lý và điều kiện cấu trúc cần thiết.</p></div>
    <div className="ov-g neutral"><h4>Mức 2. Quy trình và Triển khai</h4><p>Xây dựng và ban hành các quy định, quy trình hoặc hướng dẫn chuyên môn phù hợp; đồng thời tổ chức triển khai thực hiện các quy trình này trong thực tế hoạt động.</p></div>
    <div className="ov-g ok"><h4>Mức 3. Kết quả và Thực hành tốt nhất</h4><p>Theo dõi, đánh giá và cải tiến việc triển khai quy trình; áp dụng các thực hành tốt nhất (tham khảo JCI hoặc ACHSI) và chứng minh hiệu quả qua dữ liệu, chỉ số cải tiến.</p></div>
    <h3>5.2. Nguyên tắc chấm điểm tiêu chí</h3>
    <div className="ov-g ok"><h4>Đạt</h4><ul>
      <li>Tiêu chí về văn bản/quy trình: Đã có quy trình/quy định/văn bản đáp ứng yêu cầu và được <strong>ban hành chính thức</strong>.</li>
      <li>Tiêu chí về tuân thủ: Có <strong>từ 80% trở lên</strong> số hồ sơ, quan sát, phỏng vấn hoặc nội dung lấy mẫu đáp ứng yêu cầu (VD: ≥8/10).</li>
      <li><strong>Lưu ý:</strong> Chưa có quy trình/văn bản đáp ứng yêu cầu, dù thực hành phù hợp, vẫn <strong>không được</strong> đánh giá là Đạt.</li></ul></div>
    <div className="ov-g bad"><h4>Không đạt</h4><ul>
      <li><strong>(2.1) Không đáp ứng yêu cầu:</strong> Chưa có văn bản/chưa ban hành chính thức; hoặc dưới 80% mẫu lấy đáp ứng; hoặc không có bằng chứng triển khai tại các khoa/phòng áp dụng.</li>
      <li><strong>(2.2) Rủi ro cao:</strong> Có nội dung chưa đáp ứng và được đánh giá có mức độ rủi ro từ <strong>Cao đến Rất cao</strong> theo Ma trận Bảng 3.</li>
      <li>Một sai lệch đơn lẻ có thể không làm tiêu chí bị Không đạt nếu không mang tính hệ thống và không gây nguy cơ Cao hoặc Rất cao.</li></ul></div>
    <div className="ov-g neutral"><h4>Không áp dụng</h4><p>Áp dụng khi bệnh viện không cung cấp dịch vụ liên quan hoặc nội dung tiêu chí không thuộc phạm vi hoạt động của bệnh viện (do đoàn đánh giá quyết định căn cứ hồ sơ và thực tế).</p></div>
    <h3>5.3. Mức độ hậu quả (Ma trận nguy cơ Bảng 3: xem mục Ma trận nguy cơ)</h3>
    {CONSEQ_GUIDE.map(([n, d]) => <div className="ov-g neutral" key={n}><h4>{n}</h4><p>{d}</p></div>)}
    <h3>5.4. Nguyên tắc xếp mức Chất lượng Bệnh viện</h3>
    <div className="ov-g"><h4>Mức Chất lượng Tiêu chuẩn</h4><p>Tiêu chí Mức 1: ≥ <strong>{pct1(T.minPass)} Đạt</strong> và ≤ <strong>{pct1(T.maxFail)} Không đạt</strong>.</p></div>
    <div className="ov-g ok"><h4>Mức Chất lượng Nâng cao</h4><p>Tiêu chí Mức 1 và Mức 2: ≥ <strong>{pct1(T.minPass)} Đạt</strong> và ≤ <strong>{pct1(T.maxFail)} Không đạt</strong>.</p></div>
    <div className="ov-g ok"><h4>Mức Chất lượng Xuất sắc</h4><p>Tiêu chí Mức 1 và Mức 2: <strong>100% Đạt</strong>. Tiêu chí Mức 3: ≥ <strong>{pct1(T.excellentL3Pass)} Đạt</strong> và ≤ <strong>{pct1(T.excellentL3MaxFail)} Không đạt</strong>.</p></div>
  </div></details>;
}

/** Tổng quan kiểu TCCS 01:2026/BYT (mục 5.4.2): khối kết quả xếp mức dự kiến + 4 thẻ chỉ số + bảng điều kiện theo mức. Chỉ trình bày lại dữ liệu đã tính, không đổi cách xếp mức. */
export function TccsOverview({ rows, rank, title, roundDate }: { rows: DashRow[]; rank: RankingResult; title?: string; roundDate?: string | null }) {
  const all = emptyCounts(); for (const r of rows) addCount(all, resultOf(r));
  const applicable = all.total - all.na; const assessed = all.pass + all.fail;
  const progress = all.total ? (all.pass + all.fail + all.na) / all.total : 0;
  const risk = riskMatrixCounts(rows);
  let veryHigh = 0, high = 0;
  for (const f of FREQS) for (const c of CONSEQS) { const n = risk.cells[`${f}|${c}`] ?? 0; const lv = risk.levelOf(f, c); if (lv === "VERY_HIGH") veryHigh += n; else if (lv === "HIGH") high += n; }
  const chapters = breakdownBy(rows, chapterKey);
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
      {tiers.map((t) => { const app = t.c.total - t.c.na; const done = t.c.pass + t.c.fail; return <div className="ov-tier" key={t.name}>
        <div className="hd"><span>{t.name}</span>{done === 0 ? <span className="ov-pill">Chưa chấm</span> : <span className={`ov-pill ${t.ok ? "ok" : "bad"}`}>{t.ok ? "Đạt" : "Chưa đạt"}</span>}</div>
        <div className="th">Ngưỡng: {t.thr}</div>
        <div className="ov-mini"><div className="g">% Đạt<b>{app ? pct1(t.c.pass / app) : "—"}</b></div><div className="r">% K.Đạt<b>{app ? pct1(t.c.fail / app) : "—"}</b></div><div>Chưa chấm<b>{t.c.pending.toLocaleString("vi-VN")}</b></div></div>
      </div>; })}
      <details className="ov-part"><summary>Xem dạng bảng chi tiết</summary>
      <div className="table-wrap"><table><thead><tr><th>Phạm vi đánh giá</th><th>Ngưỡng quy định</th><th>Áp dụng</th><th>Đạt</th><th>K.Đạt</th><th>Chưa chấm</th><th>% Đạt</th><th>% K.Đạt</th><th>Trạng thái</th></tr></thead><tbody>
        {tiers.map((t) => { const app = t.c.total - t.c.na; const done = t.c.pass + t.c.fail; return <tr key={t.name}>
          <td data-label="Phạm vi"><strong>{t.name}</strong></td><td data-label="Ngưỡng">{t.thr}</td><td data-label="Áp dụng">{app}</td><td data-label="Đạt" className="text-success">{t.c.pass}</td><td data-label="K.Đạt" className={t.c.fail ? "text-danger" : undefined}>{t.c.fail}</td><td data-label="Chưa chấm">{t.c.pending}</td>
          <td data-label="% Đạt">{app ? pct1(t.c.pass / app) : "—"}</td><td data-label="% K.Đạt">{app ? pct1(t.c.fail / app) : "—"}</td>
          <td data-label="Trạng thái">{done === 0 ? <span className="status-badge">Chưa chấm</span> : <span className={`status-badge ${t.ok ? "success" : "danger"}`}>{t.ok ? "Đạt" : "Chưa đạt"}</span>}</td></tr>; })}
      </tbody></table></div>
      </details>
    </div>
    <div className="ov-panel">
      <h3>Phân loại theo Mức (Mục 5.1)</h3>
      <p>Tỷ lệ Đạt trên tiêu chí áp dụng của từng Mức.</p>
      {([[1, "Mức 1 (Cấu trúc)"], [2, "Mức 2 (Quy trình)"], [3, "Mức 3 (Kết quả)"]] as const).map(([k, nm]) => { const c = countsFor(rows, [k]); const app = c.total - c.na; const v = app ? c.pass / app : 0; return <div className="ov-lv" key={k}><span>{nm}</span><div className="bar" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.round(v * 100)}%` }} /></div><b>{pct1(v)}</b></div>; })}
    </div>
    <div className="ov-panel">
      <h3>Tiến độ &amp; Tỷ lệ Đạt theo chương</h3>
      {chapters.map((g) => { const done = g.counts.pass + g.counts.fail + g.counts.na; const app = g.counts.total - g.counts.na; const pr = g.counts.total ? done / g.counts.total : 0; return <div className="ov-chap" key={g.key}>
        <div className="nm">{g.key}</div>
        <div className="rw"><span>{g.standards} TC</span><span>{done.toLocaleString("vi-VN")}/{g.counts.total.toLocaleString("vi-VN")} ({pct1(pr)})</span></div>
        <div className="rw"><span>Đạt <strong className="text-success">{app ? pct1(g.counts.pass / app) : "0%"}</strong> • K.Đạt <strong className={g.counts.fail ? "text-danger" : undefined}>{g.counts.fail}</strong></span></div>
        <div className="bar" role="progressbar" aria-valuenow={Math.round(pr * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.round(pr * 100)}%` }} /></div>
      </div>; })}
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
    <TccsGuide />
  </OverviewShell>;
}
