"use client";
import { useEffect, useState } from "react";

type Chapter = { chapter_no: number; chapter: string | null; total: number; approved: number };
type Dashboard = { pl1: Chapter[]; pl2: Chapter[]; totals: Record<string, number> };
type View = "pl1" | "pl2" | "all" | "class";
type ClassRow = { cls: string; total: number; on_portal: number };
type ClassChapter = { chapter_no: number; chapter: string | null; total: number; counts: Record<string, number> };
type ClassData = { classes: ClassRow[]; chapters: ClassChapter[]; totals: Record<string, number> };
// Thứ tự hiển thị phân loại PTTT (TT50); "NONE" là chưa phân loại.
const CLASS_ORDER = ["PĐB", "P1", "P2", "P3", "TĐB", "T1", "T2", "T3", "NONE"];
const className = (c: string) => (c === "NONE" ? "Chưa phân loại" : c);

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

function ClassView({ data }: { data: ClassData }) {
  const t = data.totals;
  const byCls = new Map(data.classes.map((c) => [c.cls, c]));
  const order = [...CLASS_ORDER, ...data.classes.map((c) => c.cls).filter((c) => !CLASS_ORDER.includes(c))].filter((c) => byCls.has(c));
  return (
    <>
      <div className="tc-kpis">
        <div className="tc-kpi"><span>Nhóm phẫu thuật (P)</span><strong>{fmt(t.surgery)}</strong><em>{pct(t.surgery, t.total)} danh mục</em></div>
        <div className="tc-kpi"><span>Nhóm thủ thuật (T)</span><strong>{fmt(t.procedure)}</strong><em>{pct(t.procedure, t.total)} danh mục</em></div>
        <div className="tc-kpi"><span>Chưa phân loại</span><strong>{fmt(t.unclassified)}</strong><em>{pct(t.unclassified, t.total)} · cần bổ sung phân loại</em></div>
        <div className="tc-kpi"><span>Đã áp cổng BHYT</span><strong>{pct(t.on_portal, t.total)}</strong><em>{fmt(t.on_portal)}/{fmt(t.total)} kỹ thuật</em></div>
      </div>
      <section className="panel">
        <div className="panel-title"><h2>Theo phân loại PTTT (TT50)</h2><span>Kỹ thuật BV đang dùng, kèm trạng thái áp cổng BHYT</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Phân loại</th><th>Số kỹ thuật</th><th>Tỷ trọng</th><th>Đã áp cổng BHYT</th><th>Chưa áp cổng</th><th>Tỷ lệ áp cổng</th><th /></tr></thead>
            <tbody>
              {order.map((c) => { const r = byCls.get(c)!; return (
                <tr key={c}><td>{className(c)}</td><td>{fmt(r.total)}</td><td>{pct(r.total, t.total)}</td><td>{fmt(r.on_portal)}</td><td>{fmt(r.total - r.on_portal)}</td><td>{pct(r.on_portal, r.total)}</td><td className="tc-bar-cell"><Bar value={r.on_portal} total={r.total} /></td></tr>
              ); })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <div className="panel-title"><h2>Phân loại theo chương</h2><span>Số kỹ thuật BV ở từng loại trong mỗi chương Phụ lục 1</span></div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Chương</th>{order.map((c) => <th key={c}>{className(c)}</th>)}<th>Tổng</th></tr></thead>
            <tbody>
              {data.chapters.map((ch) => (
                <tr key={ch.chapter_no}><td>{ch.chapter_no ? `${ch.chapter_no}. ` : ""}{(ch.chapter || `Chương ${ch.chapter_no}`).replace(/^\d+\s*\.\s*/, "")}</td>{order.map((c) => <td key={c}>{ch.counts[c] ? fmt(ch.counts[c]) : "—"}</td>)}<td>{fmt(ch.total)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}


type QtktGap = { technique_id: string; code: string; name: string; group_name: string | null; departments: string[] };
type QtktData = { approved: number; covered: number; gaps: QtktGap[]; total: number; page: number; pageSize: number };
// Độ phủ QTKT/phác đồ: kỹ thuật đã duyệt cho khoa mà chưa có văn bản hiệu lực (PUBLISHED) trong Kiểm soát tài liệu.
function QtktCoverage() {
  const [page, setPage] = useState(1);
  const [d, setD] = useState<QtktData | null>(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    fetch(`/api/technique-catalog/qtkt-coverage?page=${page}`).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Không tải được độ phủ QTKT.");
      if (!Number.isInteger(j?.approved) || !Number.isInteger(j?.covered) || !Array.isArray(j?.gaps)) throw new Error("Thiếu dữ liệu độ phủ QTKT.");
      setD(j);
    }).catch((e) => setErr(e.message));
  }, [page]);
  if (err) return <div className="alert error">{err}</div>;
  if (!d) return null;
  const missing = d.approved - d.covered;
  const pages = Math.max(1, Math.ceil(d.total / d.pageSize));
  return (
    <section className="panel">
      <div className="panel-title"><h2>Độ phủ QTKT / phác đồ</h2><span>Kỹ thuật đã duyệt cho khoa, có văn bản hiệu lực trong Kiểm soát tài liệu</span></div>
      <div className="tc-kpis">
        <div className="tc-kpi"><span>Có QTKT/phác đồ hiệu lực</span><strong>{pct(d.covered, d.approved)}</strong><em>{fmt(d.covered)}/{fmt(d.approved)} kỹ thuật đã duyệt cho khoa</em></div>
        <div className="tc-kpi"><span>Chưa gắn văn bản hiệu lực</span><strong>{fmt(missing)}</strong><em>{missing ? "cần soạn hoặc gắn văn bản" : d.approved ? "đã đủ" : "chưa có kỹ thuật được duyệt"}</em></div>
      </div>
      {missing ? <div className="tc-gap-bar"><button type="button" className="button small secondary" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Ẩn danh sách kỹ thuật còn thiếu" : `Xem danh sách kỹ thuật còn thiếu (${fmt(missing)})`}</button></div> : null}
      {open ? (
        <>
          <div className="table-wrap"><table>
            <thead><tr><th>Mã</th><th>Tên kỹ thuật</th><th>Khoa được duyệt</th></tr></thead>
            <tbody>{d.gaps.map((g) => <tr key={g.technique_id}><td><span className="code-pill">{g.code}</span></td><td>{g.name}{g.group_name ? <span className="subline">{g.group_name}</span> : null}</td><td>{g.departments.join(", ")}</td></tr>)}</tbody>
          </table></div>
          {pages > 1 ? <div className="tc-actions"><button type="button" className="button small secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button><span>Trang {page}/{pages}</span><button type="button" className="button small secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</button></div> : null}
          <p className="subline">Gắn văn bản ở Danh mục kỹ thuật → bấm Chi tiết của kỹ thuật → QTKT / phác đồ. Văn bản phải đã phát hành (bước Phát hành) trong Kiểm soát tài liệu.</p>
        </>
      ) : null}
    </section>
  );
}

export function TechniqueDashboardClient() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [view, setView] = useState<View>("pl1");
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/technique-catalog/dashboard").then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Không tải được dữ liệu.");
      setData(j);
    }).catch((e) => setErr(e.message));
    fetch("/api/technique-catalog/dashboard/classes").then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Không tải được thống kê phân loại.");
      setClassData(j);
    }).catch((e) => setErr(e.message));
  }, []);

  const t = data?.totals;
  const empty = t && !t.pl1_total && !t.pl2_total;
  const kpi = (title: string, a: number, b: number, sub: string) => (
    <div className="tc-kpi" key={title}><span>{title}</span><strong>{pct(a, b)}</strong><em>{fmt(a)}/{fmt(b)} · {sub}</em></div>
  );
  const showPl1 = view === "pl1" || view === "all";
  const showPl2 = view === "pl2" || view === "all";

  return (
    <>
      {err ? <div className="alert error">{err}</div> : null}
      <div className="toolbar">
        <div className="toolbar-left" role="tablist" aria-label="Chọn phụ lục xem">
          {([["pl1", "Theo Phụ lục 1 (đang áp dụng)"], ["pl2", "Theo Phụ lục 2 (từ 1/1/2028)"], ["class", "Theo phân loại PTTT"]] as [View, string][]).map(([k, l]) => (
            <button type="button" role="tab" aria-selected={view === k} key={k} className={`button small ${view === k ? "primary" : "secondary"}`} onClick={() => setView(k)}>{l}</button>
          ))}
        </div>
      </div>
      <QtktCoverage />
      {empty ? <div className="scope-note">Chưa có dữ liệu Phụ lục TT23. Vào tab <strong>Nhập dữ liệu nguồn</strong> để nhập Phụ lục 1, Phụ lục 2 và danh sách BYT đã phê duyệt.</div> : null}
      {view === "class" ? (classData ? <ClassView data={classData} /> : null) : null}
      {t && view !== "class" ? (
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
