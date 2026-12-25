import type { ReactNode } from "react";

/** Khung tổng quan dùng chung cho mọi bộ tiêu chí (TCCS, KSNK-Lao, 83TC/48TC, Bộ 2.0): khối kết quả + hàng thẻ chỉ số.
 * Chỉ là khung trình bày; số liệu và cách tính do từng bộ cung cấp. */
const fmtDate = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${m[3]}/${m[2]}/${m[1]}` : d; };
export type OverviewStat = { label: string; value: ReactNode; caption?: ReactNode; tone?: "ok" | "bad" | "warn" };

const CSS = `
.ov-shell{display:grid;gap:14px}
.ov-shell .ov-hero{display:grid;grid-template-columns:1fr minmax(260px,340px);gap:18px;padding:22px 24px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#0f2b46 0%,#0b5e4e 60%,#1d6f8f 100%)}
.ov-shell .ov-chip{display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.14);font-size:12px;font-weight:600}
.ov-shell .ov-hero h2{margin:10px 0 4px;font-size:26px;line-height:1.2;color:#fff}
.ov-shell .ov-hero p{margin:0;opacity:.8;font-size:13px}
.ov-shell .ov-result{padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18)}
.ov-shell .ov-result small{display:block;font-size:11px;letter-spacing:.04em;text-transform:uppercase;opacity:.8}
.ov-shell .ov-result strong{display:block;margin:6px 0 10px;font-size:22px}
.ov-shell .ov-track{height:8px;border-radius:99px;background:rgba(255,255,255,.2);overflow:hidden}
.ov-shell .ov-track span{display:block;height:100%;background:#7ee0a6}
.ov-shell .ov-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.ov-shell .ov-stat{padding:14px 16px;border:1px solid var(--line,#dfe5ec);border-radius:14px;background:#fff}
.ov-shell .ov-stat .lb{font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase}
.ov-shell .ov-stat .nb{font-size:30px;font-weight:700;margin:6px 0 2px}
.ov-shell .ov-stat .sb{font-size:12px;color:#5b6775}
.ov-shell .ov-stat.ok .lb,.ov-shell .ov-stat.ok .nb{color:#117a4a}
.ov-shell .ov-stat.bad .lb,.ov-shell .ov-stat.bad .nb{color:#b3261e}
.ov-shell .ov-stat.warn .lb,.ov-shell .ov-stat.warn .nb{color:#a15c00}
.ov-shell .ov-panel{border:1px solid var(--line,#dfe5ec);border-radius:14px;background:#fff;padding:16px 18px}
.ov-shell .ov-panel h3{margin:0 0 2px;font-size:16px}
.ov-shell .ov-panel p{margin:0 0 10px;font-size:12px;color:#5b6775}
.ov-shell .ov-lv{display:grid;grid-template-columns:minmax(110px,170px) 1fr 56px;gap:10px;align-items:center;margin:8px 0;font-size:14px}
.ov-shell .ov-lv .bar{height:10px;border-radius:99px;background:#e3eef8;overflow:hidden}
.ov-shell .ov-lv .bar span{display:block;height:100%;background:#12a07e}
.ov-shell .ov-lv b{text-align:right;color:#0b5e4e}
.ov-shell .ov-part{border:1px solid var(--line,#dfe5ec);border-radius:12px;margin:8px 0;background:#fff}
.ov-shell .ov-part>summary{cursor:pointer;padding:12px 14px;font-weight:700;display:flex;justify-content:space-between;gap:8px}
.ov-shell .ov-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;padding:0 12px 12px}
.ov-shell .ov-card{border:1px solid var(--line,#dfe5ec);border-radius:12px;padding:12px;display:grid;gap:6px}
.ov-shell .ov-card .top{display:flex;justify-content:space-between;gap:8px;align-items:center}
.ov-shell .ov-card .code{font-weight:700;color:#0b5e4e}
.ov-shell .ov-card .nm{font-size:14px;line-height:1.35}
.ov-shell .ov-card .ms{font-size:13px;color:#5b6775;display:flex;gap:12px;flex-wrap:wrap}
.ov-shell .ov-pill{padding:3px 10px;border-radius:99px;font-size:12px;background:#eef1f5;color:#445}
.ov-shell .ov-pill.ok{background:#e1f6ea;color:#117a4a}
.ov-shell .ov-pill.bad{background:#fde7e5;color:#b3261e}
.ov-shell .ov-pill.mid{background:#e3eef8;color:#0b5e4e}
.ov-shell .ov-tier{padding:14px 0;border-top:1px solid var(--line,#e6ebf1)}
.ov-shell .ov-tier:first-of-type{border-top:0}
.ov-shell .ov-tier .hd{display:flex;justify-content:space-between;gap:10px;align-items:center;font-weight:700}
.ov-shell .ov-tier .th{font-size:13px;color:#5b6775;margin:4px 0 10px}
.ov-shell .ov-mini{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.ov-shell .ov-mini div{border:1px solid var(--line,#dfe5ec);border-radius:12px;padding:10px 6px;text-align:center;background:#f7fafd;font-size:12px;color:#5b6775}
.ov-shell .ov-mini b{display:block;font-size:18px;margin-top:2px;color:#0f2b46}
.ov-shell .ov-mini .g b{color:#117a4a}
.ov-shell .ov-mini .r b{color:#b3261e}
.ov-shell .ov-chap{border:1px solid var(--line,#dfe5ec);border-radius:14px;padding:14px;background:#f7fafd;display:grid;gap:8px;margin:10px 0}
.ov-shell .ov-chap .nm{font-weight:700;font-size:16px}
.ov-shell .ov-chap .rw{display:flex;justify-content:space-between;gap:8px;font-size:14px;color:#445}
.ov-shell .ov-chap .bar{height:8px;border-radius:99px;background:#dcebf7;overflow:hidden}
.ov-shell .ov-chap .bar span{display:block;height:100%;background:#12a07e}
.ov-shell .ov-g{border:1px solid #cfe8ee;border-radius:14px;padding:14px 16px;margin:10px 0;background:#f4fbfd;line-height:1.5}
.ov-shell .ov-g h4{margin:0 0 6px;font-size:16px;color:#0b5e4e}
.ov-shell .ov-g p{margin:0;font-size:14px;color:#2b3a4a}
.ov-shell .ov-g ul{margin:4px 0 0;padding-left:20px;font-size:14px;color:#2b3a4a}
.ov-shell .ov-g.ok{background:#effaf4;border-color:#bfe8d1}.ov-shell .ov-g.ok h4{color:#117a4a}
.ov-shell .ov-g.bad{background:#fff4f4;border-color:#f3c9c6}.ov-shell .ov-g.bad h4{color:#9b1c3a}
.ov-shell .ov-g.neutral{background:#f4f8fc;border-color:#dfe5ec}
.ov-shell .ov-tabs{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px}
.ov-shell .ov-tab{flex:0 0 auto;border:0;border-radius:12px;padding:9px 14px;background:#eaf1f8;color:#0b5e4e;font-weight:600;cursor:pointer;min-height:40px;text-align:left}
.ov-shell .ov-tab small{opacity:.7}
.ov-shell .ov-tab.on{background:#0e8a6e;color:#fff}
.ov-shell .ov-filters{display:grid;grid-template-columns:2fr 1fr;gap:8px;margin:6px 0}
@media (max-width:640px){.ov-shell .ov-filters{grid-template-columns:1fr}}
@media (max-width:900px){.ov-shell .ov-hero{grid-template-columns:1fr}}
`;

export function OverviewShell({ label, chip, title, subtitle, roundDate, resultCaption, result, progressText, progress, stats, children }: {
  label: string; chip: string; title: string; subtitle?: string; roundDate?: string | null; resultCaption: string; result: string; progressText: string; progress: number; stats: OverviewStat[]; children?: ReactNode;
}) {
  const p = Math.max(0, Math.min(1, progress));
  return <section className="ov-shell" aria-label={label}>
    <style>{CSS}</style>
    <div className="ov-hero">
      <div><span className="ov-chip">{chip}</span><h2>{title}</h2>{roundDate ? <p>Ngày đánh giá: {fmtDate(roundDate)}</p> : null}{subtitle ? <p>{subtitle}</p> : null}</div>
      <div className="ov-result">
        <small>{resultCaption}</small><strong>{result}</strong><small>{progressText}</small>
        <div className="ov-track" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.round(p * 100)}%` }} /></div>
      </div>
    </div>
    <div className="ov-stats">{stats.map((s) => <div key={s.label} className={`ov-stat ${s.tone ?? ""}`}><div className="lb">{s.label}</div><div className="nb">{s.value}</div>{s.caption ? <div className="sb">{s.caption}</div> : null}</div>)}</div>
    {children}
  </section>;
}
