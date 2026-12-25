import type { ReactNode } from "react";

/** Khung tổng quan dùng chung cho mọi bộ tiêu chí (TCCS, KSNK-Lao, 83TC/48TC, Bộ 2.0): khối kết quả + hàng thẻ chỉ số.
 * Chỉ là khung trình bày; số liệu và cách tính do từng bộ cung cấp. */
const fmtDate = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${m[3]}/${m[2]}/${m[1]}` : d; };
export type OverviewStat = { label: string; value: ReactNode; caption?: ReactNode; tone?: "ok" | "bad" | "warn" };

const CSS = `
.ov-shell{display:grid;gap:14px}
.ov-shell .ov-hero{display:grid;grid-template-columns:1fr minmax(260px,340px);gap:18px;padding:22px 24px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#0f2b46 0%,#14507a 60%,#1d6f8f 100%)}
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
