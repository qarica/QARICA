"use client";
import { useEffect, useState } from "react";

type Chapter = { chapter_no: number; chapter: string | null; total: number; approved: number };
type Dashboard = { pl1: Chapter[]; pl2: Chapter[]; totals: Record<string, number> };
type View = "pl1" | "pl2" | "all";

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "—");
const fmt = (n: number) => new Intl.NumberFormat("vi-VN").format(n);
const label = (c: Chapter) => (c.chapter || `Chương ${c.chapter_no}`).replace(/^\d+\s*\.\s*/, "");

function Bar({ value, total }: { value: number; total: number }) {
  const w = total ? Math.min(100, (value / total) * 100) : 0;
  return <div className="tc-bar" aria-hidden="true"><i style={{ width: `${w}%` }} /></div>;
}

function ChapterTable({ rows, basis }: { rows: Chapter[]; basis: string }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Chương {basis}</th><th>Tổng TT23</th><th>BV được duyệt</th><th>Chưa được duyệt</th><th>Tỷ lệ</th><th /></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={`${c.chapter_no}-${c.chapter}`}>
              <td>{c.chapter_no ? `${c.chapter_no}. ` : ""}{label(c)}</td>
              <td>{fmt(c.total)}</td>
              <td>{fmt(c.approved)}</td>
              <td>{fmt(c.total - c.approved)}</td>
              <td>{pct(c.approved, c.total)}</td>
              <td className="tc-bar-cell"><Bar value={c.approved} total={c.total} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TechniqueDashboardClient() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [view, setView] = useState<View>("pl1");
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/technique-catalog/dashboard").then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Không tải được dữ liệu.");
      setData(j);
    }).catch((e) => setErr(e.message));
  }, []);

  const t = data?.totals;
  const empty = t && !t.pl1_total && !t.pl2_total;
  const kpi = (title: string, a: number, b: number, sub: string) => (
    <div className="tc-kpi" key={title}><span>{title}</span><strong>{pct(a, b)}</strong><em>{fmt(a)}/{fmt(b)} · {sub}</em></div>
  );
  const showPl1 = view !== "pl2";
  const showPl2 = view !== "pl1";

  return (
    <>
      {err ? <div className="alert error">{err}</div> : null}
      <div className="toolbar">
        <div className="toolbar-left" role="tablist" aria-label="Chọn phụ lục xem">
          {([["pl1", "Theo Phụ lục 1 (đang áp dụng)"], ["pl2", "Theo Phụ lục 2 (từ 1/1/2028)"], ["all", "Tổng hợp"]] as [View, string][]).map(([k, l]) => (
            <button type="button" role="tab" aria-selected={view === k} key={k} className={`button small ${view === k ? "primary" : "secondary"}`} onClick={() => setView(k)}>{l}</button>
          ))}
        </div>
      </div>
      {empty ? <div className="scope-note">Chưa có dữ liệu Phụ lục TT23. Vào tab <strong>Nhập dữ liệu nguồn</strong> để nhập Phụ lục 1, Phụ lục 2 và danh sách BYT đã phê duyệt.</div> : null}
      {t ? (
        <div className="tc-kpis">
          {showPl1 ? kpi("BV được duyệt / Phụ lục 1", t.pl1_approved, t.pl1_total, `${fmt(t.pl1_total - t.pl1_approved)} chưa được duyệt`) : null}
          {showPl2 ? kpi("Đã ánh xạ sang Phụ lục 2", t.pl2_approved, t.pl2_total, `${fmt(t.pl2_total - t.pl2_approved)} chưa ánh xạ`) : null}
          <div className="tc-kpi"><span>Kỹ thuật BYT đã duyệt cho BV</span><strong>{fmt(t.byt_total)}</strong><em>{t.byt_not_in_pl1 ? `${t.byt_not_in_pl1} mã không có trong Phụ lục 1, cần rà soát` : "Mọi mã đều có trong Phụ lục 1"}</em></div>
        </div>
      ) : null}
      {data && showPl1 ? <section className="panel"><div className="panel-title"><h2>Theo chương Phụ lục 1</h2><span>Danh mục áp dụng đến hết 31/12/2027 (TT25/2026/TT-BYT)</span></div><ChapterTable rows={data.pl1} basis="PL1" /></section> : null}
      {data && showPl2 ? <section className="panel"><div className="panel-title"><h2>Theo chương Phụ lục 2</h2><span>Áp dụng từ 1/1/2028; “được duyệt” tính qua ánh xạ mã cũ - mới, chưa phản ánh phần ánh xạ còn thiếu</span></div><ChapterTable rows={data.pl2} basis="PL2" /></section> : null}
    </>
  );
}
