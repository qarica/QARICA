"use client";
import { useEffect, useMemo, useState } from "react";
import { OBJECT_LABEL } from "@/lib/bhyt-batches";
import { caseGuide } from "@/lib/bhyt-explain";
import type { Dashboard, DoctorRow, Money } from "@/lib/bhyt-dashboard";

type Payload = { year: string; quarter: string | null; previous_key: string | null; current: Dashboard; previous: Dashboard | null; people: Record<string, string> };
const money = (v: number) => new Intl.NumberFormat("vi-VN").format(Math.round(v)) + " đ";
const PALETTE = ["#1d4ed8", "#f59e0b", "#16a34a", "#9333ea", "#dc2626", "#0891b2", "#db2777", "#65a30d", "#64748b"];

function Donut({ items, label }: { items: { key: string; value: number }[]; label: string }) {
  const total = items.reduce((a, i) => a + i.value, 0);
  const R = 52, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="bhyt-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={label}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#edf2f3" strokeWidth="22" />
        {total > 0 ? items.map((i, idx) => { const len = (i.value / total) * C; const el = <circle key={i.key} cx="70" cy="70" r={R} fill="none" stroke={PALETTE[idx % PALETTE.length]} strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />; off += len; return el; }) : null}
        <text x="70" y="66" textAnchor="middle" className="bhyt-donut-n">{total > 0 ? Math.round(total / 1000).toLocaleString("vi-VN") : "0"}</text>
        <text x="70" y="82" textAnchor="middle" className="bhyt-donut-u">nghìn đồng</text>
      </svg>
      <ul className="bhyt-legend">{items.map((i, idx) => <li key={i.key}><span className="bhyt-dot" style={{ background: PALETTE[idx % PALETTE.length] }} /> <span className="bhyt-legend-k">{i.key}</span><strong>{total ? Math.round((i.value / total) * 100) : 0}%</strong><em>{money(i.value)}</em></li>)}</ul>
    </div>
  );
}
const top = (rows: { key: string; money: Money }[], max = 7) => { const head = rows.slice(0, max).map((r) => ({ key: r.key, value: r.money.amount })); const rest = rows.slice(max).reduce((a, r) => a + r.money.amount, 0); return rest > 0 ? [...head, { key: "Khác", value: rest }] : head; };
const delta = (cur: number, prev: number | null | undefined) => (prev === null || prev === undefined ? "" : prev === 0 ? (cur === 0 ? "không đổi" : "mới phát sinh") : `${cur >= prev ? "▲" : "▼"} ${Math.abs(Math.round(((cur - prev) / prev) * 100))}% so với kỳ trước`);

export function BhytDashboardPanel({ quarters, deptName, onOpenDoctor }: { quarters: { v: string; l: string }[]; deptName: Map<string, string>; onOpenDoctor: (code: string) => void }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(String(thisYear));
  const [quarter, setQuarter] = useState("");
  const [data, setData] = useState<Payload | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true; setLoading(true); setErr("");
    const sp = new URLSearchParams(); if (quarter) sp.set("quarter", quarter); else sp.set("year", year);
    fetch(`/api/bhyt-review/dashboard?${sp}`).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Không tải được tổng hợp."); if (live) setData(j); }).catch((e) => live && setErr(e.message)).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [year, quarter]);
  const cur = data?.current, prev = data?.previous;
  const doctorName = (d: DoctorRow) => (d.practitioner_id && data?.people[d.practitioner_id]) || "Chưa nối hồ sơ hành nghề";
  const quarterTable = useMemo(() => { if (!data || data.quarter) return []; return ["Q1", "Q2", "Q3", "Q4"].map((q) => ({ q, now: cur?.by_period.find((p) => p.key.endsWith(q))?.money, before: prev?.by_period.find((p) => p.key.endsWith(q))?.money })).filter((r) => (r.now?.n ?? 0) > 0 || (r.before?.n ?? 0) > 0); }, [data, cur, prev]);
  const exportCsv = () => {
    if (!cur) return;
    const cell = (v: unknown) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t)) t = "'" + t; return /[",\n\r;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const lines = [["Mã hành nghề", "Bác sĩ", "Giám định quý (đ)", "Chuyên đề (đ)", "Khác (đ)", "Tổng đã gộp trùng (đ)", "Số dòng", "Xuất toán thật (đ)"].map(cell).join(",")];
    for (const d of cur.by_doctor) lines.push([d.staff_code, doctorName(d), d.quarterly.amount, d.topic.amount, d.other.amount, d.total.amount, d.total.n, d.total.rejected].map(cell).join(","));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = `bhyt-theo-bac-si-${quarter || year}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <section className="panel">
        <div className="toolbar"><div className="toolbar-left">
          <select value={quarter ? quarter.slice(0, 4) : year} disabled={!!quarter} onChange={(e) => setYear(e.target.value)} aria-label="Năm" className="tc-select">{[0, 1, 2, 3].map((i) => <option key={i} value={String(thisYear - i)}>Năm {thisYear - i}</option>)}</select>
          <select value={quarter} onChange={(e) => setQuarter(e.target.value)} aria-label="Quý" className="tc-select"><option value="">Cả năm</option>{quarters.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
          {data?.previous_key ? <span className="subline">So sánh với {data.previous_key}</span> : null}
        </div></div>
      </section>
      {err ? <div className="alert error">{err}</div> : null}
      {loading && !cur ? <div className="empty-state compact">Đang tải...</div> : null}
      {cur ? (
        <>
          <div className="tc-kpis">
            <div className="tc-kpi"><span>BHXH nêu (tiền nguy cơ)</span><strong>{money(cur.total.amount)}</strong><em>{delta(cur.total.amount, prev?.total.amount)}</em></div>
            <div className="tc-kpi"><span>Xuất toán thật</span><strong>{money(cur.total.rejected)}</strong><em>{delta(cur.total.rejected, prev?.total.rejected)}</em></div>
            <div className="tc-kpi"><span>Số ca · số dòng</span><strong>{cur.cases.toLocaleString("vi-VN")} · {cur.total.n.toLocaleString("vi-VN")}</strong><em>{cur.deduped_away ? `đã gộp ${cur.deduped_away.toLocaleString("vi-VN")} dòng trùng` : "không có dòng trùng"}</em></div>
            <div className="tc-kpi"><span>Tự kiểm tra (không cộng)</span><strong>{cur.self_check_rows.toLocaleString("vi-VN")}</strong><em>dòng, xem riêng trong sổ</em></div>
          </div>
          {cur.total.n === 0 ? <div className="empty-state">Chưa có dữ liệu giám định quý hoặc chuyên đề trong kỳ này. Nhập file ở tab “Sổ rà soát” và chọn đúng loại, quý của lô.</div> : (
            <>
              <div className="chart-grid">
                <section className="panel"><div className="panel-head"><h2>Tiền theo nhóm lỗi</h2></div><div className="panel-body"><Donut label="Tiền theo nhóm lỗi" items={top(cur.by_rule.map((r) => ({ key: caseGuide(r.key)?.title ?? r.key, money: r.money })))} /></div></section>
                <section className="panel"><div className="panel-head"><h2>Tiền theo đối tượng</h2></div><div className="panel-body"><Donut label="Tiền theo đối tượng" items={top(cur.by_object.map((r) => ({ key: OBJECT_LABEL[r.key as keyof typeof OBJECT_LABEL] ?? "Chưa phân loại", money: r.money })))} /></div></section>
              </div>
              {quarterTable.length ? (
                <section className="panel"><div className="panel-head"><h2>So sánh theo quý{data?.previous_key ? ` (năm ${year} và ${data.previous_key})` : ""}</h2></div><div className="table-wrap"><table>
                  <thead><tr><th>Quý</th><th>Năm {year}</th><th>Năm trước</th><th>Chênh lệch</th></tr></thead>
                  <tbody>{quarterTable.map((r) => <tr key={r.q}><td>{r.q}</td><td>{money(r.now?.amount ?? 0)} <span className="subline">{r.now?.n ?? 0} dòng</span></td><td>{money(r.before?.amount ?? 0)} <span className="subline">{r.before?.n ?? 0} dòng</span></td><td>{delta(r.now?.amount ?? 0, r.before?.amount ?? 0) || "—"}</td></tr>)}</tbody>
                </table></div></section>
              ) : null}
              <section className="panel">
                <div className="panel-head"><h2>Theo bác sĩ (mã hành nghề người chỉ định)</h2><button type="button" className="button small secondary" onClick={exportCsv}>Tải CSV</button></div>
                <div className="table-wrap"><table>
                  <thead><tr><th>Bác sĩ</th><th>Giám định quý</th><th>Chuyên đề</th><th>Tổng (đã gộp trùng)</th><th>Xuất toán thật</th><th>Xem ca</th></tr></thead>
                  <tbody>{cur.by_doctor.slice(0, 30).map((d) => <tr key={d.staff_code}><td><strong>{doctorName(d)}</strong><span className="subline">Mã {d.staff_code}</span></td><td>{money(d.quarterly.amount)}<span className="subline">{d.quarterly.n} dòng</span></td><td>{money(d.topic.amount)}<span className="subline">{d.topic.n} dòng</span></td><td><strong>{money(d.total.amount)}</strong><span className="subline">{d.total.n} dòng</span></td><td>{money(d.total.rejected)}</td><td>{d.staff_code.startsWith("(") ? null : <button type="button" className="button small secondary" onClick={() => onOpenDoctor(d.staff_code)}>Xem ca</button>}</td></tr>)}</tbody>
                </table></div>
                <p className="subline" style={{ padding: "0 14px 12px" }}>Chỉ để rà soát và rút kinh nghiệm, không phải kết luận lỗi cá nhân. Hiển thị tối đa 30 người nhiều nhất; tải CSV để xem đủ.</p>
              </section>
              <section className="panel">
                <div className="panel-head"><h2>Theo khoa</h2></div>
                {(() => { const rows = cur.by_department.slice(0, 10); const max = Math.max(1, ...rows.map((d) => d.money.amount)); return (
                  <div className="bhyt-bars" role="img" aria-label="Biểu đồ tiền BHXH nêu theo khoa">{rows.map((d) => <div className="bhyt-bar" key={d.key ?? "none"}><span>{d.key ? deptName.get(d.key) ?? "—" : "Chưa gắn khoa"}</span><span className="bhyt-bar-track"><span className="bhyt-bar-fill" style={{ width: `${Math.max(2, (d.money.amount / max) * 100)}%` }} /></span><strong>{money(d.money.amount)}</strong></div>)}</div>
                ); })()}
                <div className="table-wrap"><table>
                  <thead><tr><th>Khoa</th><th>Tiền BHXH nêu</th><th>Số dòng</th><th>Xuất toán thật</th></tr></thead>
                  <tbody>{cur.by_department.slice(0, 15).map((d) => <tr key={d.key ?? "none"}><td>{d.key ? deptName.get(d.key) ?? "—" : "Chưa gắn khoa"}</td><td>{money(d.money.amount)}</td><td>{d.money.n}</td><td>{money(d.money.rejected)}</td></tr>)}</tbody>
                </table></div>
              </section>
              <p className="scope-note">Cách tính: chỉ cộng lô Giám định quý, Giám định chuyên đề và Khác; lô Bệnh viện tự kiểm tra không cộng. Hai dòng cùng mã liên kết, cùng nội dung lỗi, cùng mã mục, cùng ngày y lệnh và ngày trả kết quả chỉ tính một lần. “BHXH nêu” là tiền nguy cơ, chưa phải khoản đã bị xuất toán; chỉ các ca ở trạng thái “Bị xuất toán” được tính vào “Xuất toán thật”. Kỳ lấy theo quý của lô, không theo ngày nhập.</p>
            </>
          )}
        </>
      ) : null}
    </>
  );
}
