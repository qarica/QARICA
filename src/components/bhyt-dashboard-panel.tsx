"use client";
import { useEffect, useMemo, useState } from "react";
import { downloadXlsx } from "@/lib/xlsx-browser";
import { OBJECT_LABEL } from "@/lib/bhyt-batches";
import { caseGuide } from "@/lib/bhyt-explain";
import type { Dashboard, DeadlineSummary, DoctorRow, Money } from "@/lib/bhyt-dashboard";

type Payload = { year: string; quarter: string | null; previous_key: string | null; current: Dashboard; previous: Dashboard | null; people: Record<string, string>; restricted?: boolean; trend: { key: string; post_audit: number; thematic_inspection: number; self_rate: number | null }[]; deadlines: DeadlineSummary };
const SOURCE_OPTIONS = [{ v: "", l: "Tất cả nguồn (tách lớp)" }, { v: "self_audit", l: "1. Tự kiểm tra" }, { v: "pre_notice", l: "2. BHXH gửi trước" }, { v: "post_audit", l: "3. Sau giám định" }, { v: "thematic_inspection", l: "4. Chuyên đề / Thanh tra" }];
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

export function BhytDashboardPanel({ quarters, deptName, onOpenDoctor, onOpenDepartment, ruleLabel }: { quarters: { v: string; l: string }[]; deptName: Map<string, string>; onOpenDoctor: (code: string) => void; onOpenDepartment: (id: string) => void; ruleLabel?: (k: string) => string }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(String(thisYear));
  const [quarter, setQuarter] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [source, setSource] = useState("");
  const [department, setDepartment] = useState("");
  const [soonDays, setSoonDays] = useState(3);
  const [data, setData] = useState<Payload | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true; setLoading(true); setErr("");
    const sp = new URLSearchParams(); if (quarter) sp.set("quarter", quarter); else sp.set("year", year);
    if (source) sp.set("source", source); if (department) sp.set("department", department); sp.set("soon_days", String(soonDays));
    fetch(`/api/bhyt-review/dashboard?${sp}`).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok || !j.current) throw new Error(j.error || "Không tải được tổng hợp."); if (live) setData(j); }).catch((e) => live && setErr(e.message)).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [year, quarter, source, department, soonDays]);
  const cur = loading || err ? undefined : data?.current, prev = loading || err ? undefined : data?.previous;
  const doctorName = (d: DoctorRow) => (d.practitioner_id && data?.people[d.practitioner_id]) || "Chưa có hồ sơ CCHN";
  const quarterTable = useMemo(() => { if (!data || data.quarter) return []; return ["Q1", "Q2", "Q3", "Q4"].map((q) => ({ q, now: cur?.by_period.find((p) => p.key.endsWith(q))?.money, before: prev?.by_period.find((p) => p.key.endsWith(q))?.money })).filter((r) => (r.now?.n ?? 0) > 0 || (r.before?.n ?? 0) > 0); }, [data, cur, prev]);
  const exportXlsx = () => {
    if (!cur || data?.restricted) return;
    const rows: (string | number)[][] = [["Mã hành nghề", "Bác sĩ", "Giám định quý (đ)", "Chuyên đề (đ)", "Thanh tra (đ)", "Khác (đ)", "Tổng đã gộp trùng (đ)", "Số dòng"]];
    for (const d of cur.by_doctor) rows.push([String(d.staff_code ?? ""), doctorName(d), d.quarterly.amount, d.topic.amount, d.inspection.amount, d.other.amount, d.total.amount, d.total.n]);
    void downloadXlsx(`bhyt-theo-bac-si-${quarter || year}.xlsx`, rows, "Theo bác sĩ");
  };
  return (
    <>
      <section className="panel">
        <div className="toolbar"><div className="toolbar-left">
          <select value={quarter ? quarter.slice(0, 4) : year} disabled={!!quarter} onChange={(e) => setYear(e.target.value)} aria-label="Năm" className="tc-select">{[0, 1, 2, 3].map((i) => <option key={i} value={String(thisYear - i)}>Năm {thisYear - i}</option>)}</select>
          <select value={quarter} onChange={(e) => setQuarter(e.target.value)} aria-label="Quý" className="tc-select"><option value="">Cả năm</option>{quarters.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
          {data && !data.restricted ? <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Nguồn dữ liệu" className="tc-select">{SOURCE_OPTIONS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select> : null}
          {data && !data.restricted ? <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Khoa" className="tc-select"><option value="">Tất cả khoa</option>{[...deptName].sort((a, b) => a[1].localeCompare(b[1], "vi")).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select> : null}
          {data?.previous_key ? <span className="subline">So sánh với {data.previous_key}</span> : null}
        </div></div>
      </section>
      {err ? <div className="alert error">{err}</div> : null}
      {loading && !cur ? <div className="empty-state compact">Đang tải...</div> : null}
      {cur ? (
        <>
          <p className="subline">{data?.restricted ? "Số liệu của khoa bạn — chỉ các ca đã gửi về khoa. " : ""}Lớp 1 — số liệu BHXH nêu chính thức (sau giám định + chuyên đề/thanh tra, đã gộp trùng)</p>
          <div className="tc-kpis">
            <div className="tc-kpi"><span>Tổng tiền BHXH nêu (chính thức)</span><strong>{money(cur.total.amount)}</strong><em>{delta(cur.total.amount, prev?.total.amount)} · Sau giám định: {money(cur.official.post_audit.amount)} · Chuyên đề/thanh tra: {money(cur.official.thematic_inspection.amount)}</em></div>
            <div className="tc-kpi"><span>Số ca · số dòng</span><strong>{cur.cases.toLocaleString("vi-VN")} · {cur.total.n.toLocaleString("vi-VN")}</strong><em>{cur.deduped_away ? `đã loại ${cur.deduped_away.toLocaleString("vi-VN")} dòng trùng` : "không có dòng trùng"}</em></div>
            <div className="tc-kpi"><span>Đã điều chỉnh (tránh được)</span><strong>{money(cur.outcome.corrected.amount)}</strong><em>{cur.outcome.corrected.n.toLocaleString("vi-VN")} dòng</em></div>
            <div className="tc-kpi"><span>Đã giải trình</span><strong>{money(cur.outcome.explained.amount)}</strong><em>{cur.outcome.explained.n.toLocaleString("vi-VN")} dòng</em></div>
            <div className="tc-kpi"><span>Bị xuất toán</span><strong>{money(cur.outcome.rejected.rejected)}</strong><em>{cur.outcome.rejected.n.toLocaleString("vi-VN")} dòng</em></div>
            <div className="tc-kpi"><span>Còn mở (chưa xử lý)</span><strong>{money(cur.outcome.open.amount)}</strong><em>{cur.outcome.open.n.toLocaleString("vi-VN")} dòng</em></div>
          </div>
          {data ? <div className="tc-kpis" aria-label="Hạn xử lý">
            <div className="tc-kpi"><span>Quá hạn xử lý (đã gửi khoa, còn mở)</span><strong>{data.deadlines.overdue.n.toLocaleString("vi-VN")} ca</strong><em>{money(data.deadlines.overdue.amount)}</em></div>
            <div className="tc-kpi"><span>Sắp đến hạn (trong <select value={soonDays} onChange={(e) => setSoonDays(Number(e.target.value))} aria-label="Số ngày sắp đến hạn" className="tc-select">{[1, 2, 3, 5, 7, 14].map((n) => <option key={n} value={n}>{n}</option>)}</select> ngày)</span><strong>{data.deadlines.due_soon.n.toLocaleString("vi-VN")} ca</strong><em>{money(data.deadlines.due_soon.amount)}</em></div>
            <div className="tc-kpi"><span>Đã gửi khoa nhưng chưa đặt hạn</span><strong>{data.deadlines.no_due.n.toLocaleString("vi-VN")} ca</strong><em>{money(data.deadlines.no_due.amount)}</em></div>
            <div className="tc-kpi"><span>Tự đóng do danh mục cập nhật · Đóng không rõ kết cục</span><strong>{cur.outcome.auto_closed.n.toLocaleString("vi-VN")} · {cur.outcome.closed_other.n.toLocaleString("vi-VN")} dòng</strong><em>{money(cur.outcome.auto_closed.amount)} · {money(cur.outcome.closed_other.amount)}</em></div>
          </div> : null}
          {data && data.deadlines.by_department.length ? <p className="subline">Quá hạn / sắp đến hạn theo khoa: {data.deadlines.by_department.slice(0, 6).map((d) => `${d.key ? deptName.get(d.key) ?? "—" : "Chưa gắn khoa"} (${d.overdue}/${d.due_soon})`).join("; ")}. Hạn do phòng QLCL/BHYT đặt khi gửi ca về khoa.</p> : null}
          {data?.restricted ? null : <>
          <p className="subline">Lớp 2 — chủ động và cảnh báo sớm (không cộng vào tiền chính thức)</p>
          <div className="tc-kpis">
            <div className="tc-kpi"><span>BHXH gửi trước (chưa tính tiền)</span><strong>{cur.pre_notice_rows ? `${cur.pre_notice.money.amount.toLocaleString("vi-VN")} đ · ${cur.pre_notice_rows.toLocaleString("vi-VN")} dòng` : "Chưa có"}</strong><em>{cur.pre_notice_rows ? `${cur.pre_notice_confirmed.toLocaleString("vi-VN")} đã có trong file chính thức · ${cur.pre_notice.handled_early.toLocaleString("vi-VN")} đã điều chỉnh sớm` : "Nhập lô loại “BHXH gửi trước”"}</em></div>
            <div className="tc-kpi"><span>Bệnh viện tự kiểm tra (tỷ lệ lỗi)</span><strong>{cur.self_audit.rate === null ? "Chưa có" : `${cur.self_audit.rate.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`}</strong><em>{cur.self_audit.rate === null ? "Cần nhập số dòng đã kiểm của lô tự kiểm tra" : `${cur.self_audit.findings.toLocaleString("vi-VN")} ca lỗi / ${cur.self_audit.rows_checked.toLocaleString("vi-VN")} dòng đã kiểm · ${cur.self_audit.batches} lô`}</em></div>
          </div>
          </>}
          {cur.total.n === 0 ? <div className="empty-state">Chưa có dữ liệu giám định quý, chuyên đề hoặc thanh tra trong kỳ này. Nhập file ở tab “Sổ rà soát” và chọn đúng loại, quý của lô.</div> : (
            <>
              <div className="chart-grid">
                <section className="panel"><div className="panel-head"><h2>Tiền theo nhóm lỗi</h2></div><div className="panel-body"><Donut label="Tiền theo nhóm lỗi" items={top(cur.by_rule.map((r) => ({ key: caseGuide(r.key)?.title ?? (ruleLabel ? ruleLabel(r.key) : r.key), money: r.money })))} /></div></section>
                <section className="panel"><div className="panel-head"><h2>Tiền theo loại chi phí</h2></div><div className="panel-body"><Donut label="Tiền theo loại chi phí" items={top(cur.by_object.map((r) => ({ key: OBJECT_LABEL[r.key as keyof typeof OBJECT_LABEL] ?? "Chưa phân loại", money: r.money })))} /></div></section>
              </div>
              {data && data.trend.length ? (() => { const max = Math.max(1, ...data.trend.map((t) => t.post_audit + t.thematic_inspection)); const maxRate = Math.max(1, ...data.trend.map((t) => t.self_rate ?? 0)); return (
                <section className="panel"><div className="panel-head"><h2>{data.restricted ? "Xu hướng theo quý: tiền BHXH nêu" : "Xu hướng theo quý: tiền BHXH nêu và tỷ lệ lỗi tự kiểm tra"}</h2></div>
                  <div className="bhyt-bars" role="img" aria-label="Biểu đồ cột chồng tiền BHXH nêu theo quý và tỷ lệ lỗi tự kiểm tra">{data.trend.map((t) => <div className="bhyt-bar" key={t.key}><span>{t.key}</span><span className="bhyt-bar-track stack"><span className="bhyt-bar-fill" style={{ width: `${(t.post_audit / max) * 100}%`, background: PALETTE[0] }} /><span className="bhyt-bar-fill" style={{ width: `${(t.thematic_inspection / max) * 100}%`, background: PALETTE[1] }} /></span><strong>{money(t.post_audit + t.thematic_inspection)}</strong>{data.restricted ? null : <span className="subline">Tự KT: {t.self_rate === null ? "chưa có" : `${t.self_rate.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`}{t.self_rate !== null ? ` ${"▮".repeat(Math.max(1, Math.round((t.self_rate / maxRate) * 5)))}` : ""}</span>}</div>)}</div>
                  <p className="subline" style={{ padding: "0 14px 12px" }}><span className="bhyt-dot" style={{ background: PALETTE[0] }} /> Sau giám định · <span className="bhyt-dot" style={{ background: PALETTE[1] }} /> Chuyên đề / thanh tra.{data.restricted ? "" : " Tỷ lệ lỗi tự kiểm tra thấp dần qua các quý là dấu hiệu tự kiểm tra có hiệu quả; cần đủ dữ liệu nhiều quý mới kết luận được."}</p>
                </section>); })() : null}
              {quarterTable.length ? (
                <section className="panel"><div className="panel-head"><h2>So sánh theo quý{data?.previous_key ? ` (năm ${year} và ${data.previous_key})` : ""}</h2></div><div className="table-wrap"><table>
                  <thead><tr><th>Quý</th><th>Năm {year}</th><th>Năm trước</th><th>Chênh lệch</th></tr></thead>
                  <tbody>{quarterTable.map((r) => <tr key={r.q}><td>{r.q}</td><td>{money(r.now?.amount ?? 0)} <span className="subline">{r.now?.n ?? 0} dòng</span></td><td>{money(r.before?.amount ?? 0)} <span className="subline">{r.before?.n ?? 0} dòng</span></td><td>{delta(r.now?.amount ?? 0, r.before?.amount ?? 0) || "—"}</td></tr>)}</tbody>
                </table></div></section>
              ) : null}
              {data?.restricted ? null : (
              <section className="panel">
                <div className="panel-head"><h2>Theo bác sĩ (mã hành nghề người chỉ định)</h2><button type="button" className="button small secondary" onClick={exportXlsx}>Xuất Excel</button></div>
                <div className="table-wrap"><table>
                  <thead><tr><th>Bác sĩ</th><th>Giám định quý</th><th>Chuyên đề</th><th>Thanh tra</th><th>Tổng (đã gộp trùng)</th><th>Xem ca</th></tr></thead>
                  <tbody>{(showAll ? cur.by_doctor : cur.by_doctor.slice(0, 30)).map((d) => <tr key={d.staff_code}><td><strong>{doctorName(d)}</strong><span className="subline">Mã {d.staff_code}</span></td><td>{money(d.quarterly.amount)}<span className="subline">{d.quarterly.n} dòng</span></td><td>{money(d.topic.amount)}<span className="subline">{d.topic.n} dòng</span></td><td>{money(d.inspection.amount)}<span className="subline">{d.inspection.n} dòng</span></td><td><strong>{money(d.total.amount)}</strong><span className="subline">{d.total.n} dòng</span></td><td>{d.staff_code.startsWith("(") ? null : <button type="button" className="button small secondary" onClick={() => onOpenDoctor(d.staff_code)}>Xem ca</button>}</td></tr>)}</tbody>
                </table></div>
                <p className="subline" style={{ padding: "0 14px 12px" }}>Chỉ để rà soát và rút kinh nghiệm, không phải kết luận lỗi cá nhân. {showAll ? "Đang hiển thị toàn bộ." : `Hiển thị ${Math.min(30, cur.by_doctor.length)}/${cur.by_doctor.length} người nhiều nhất.`} {cur.by_doctor.length > 30 || cur.by_department_detail.length > 20 ? <button type="button" className="button small secondary" onClick={() => setShowAll((v) => !v)}>{showAll ? "Thu gọn" : "Hiện tất cả"}</button> : null} Tải Excel để xem đủ.</p>
              </section>
              )}
              {data?.restricted ? null : (
              <section className="panel">
                <div className="panel-head"><h2>Theo khoa</h2></div>
                {(() => { const rows = cur.by_department.slice(0, 10); const max = Math.max(1, ...rows.map((d) => d.money.amount)); return (
                  <div className="bhyt-bars" role="img" aria-label="Biểu đồ tiền BHXH nêu theo khoa">{rows.map((d) => <div className="bhyt-bar" key={d.key ?? "none"}><span>{d.key ? deptName.get(d.key) ?? "—" : "Chưa gắn khoa"}</span><span className="bhyt-bar-track"><span className="bhyt-bar-fill" style={{ width: `${Math.max(2, (d.money.amount / max) * 100)}%` }} /></span><strong>{money(d.money.amount)}</strong></div>)}</div>
                ); })()}
                <div className="table-wrap"><table>
                  <thead><tr><th>Khoa</th><th>Tự KT (ca lỗi)</th><th>BHXH gửi trước (ca)</th><th>Chính thức nêu (tiền)</th><th>Còn mở (ca)</th><th>Đã xuất toán (tiền)</th><th>Xem ca</th></tr></thead>
                  <tbody>{(showAll ? cur.by_department_detail : cur.by_department_detail.slice(0, 20)).map((d) => <tr key={d.key ?? "none"}><td>{d.key ? deptName.get(d.key) ?? "—" : "Chưa gắn khoa"}</td><td>{d.self_findings}</td><td>{d.pre_notice}</td><td>{money(d.official.amount)}<span className="subline">{d.official.n} dòng</span></td><td>{d.open.n}</td><td>{money(d.rejected.rejected)}</td><td>{d.key ? <button type="button" className="button small secondary" onClick={() => onOpenDepartment(d.key as string)}>Xem ca</button> : "—"}</td></tr>)}</tbody>
                </table></div>
                <p className="subline" style={{ padding: "0 14px 12px" }}>Tỷ lệ lỗi tự kiểm tra tính chung cho cả viện (số dòng đã kiểm chỉ lưu theo lô, chưa tách được theo khoa), nên bảng này chỉ nêu số ca lỗi.</p>
              </section>
              )}
              <p className="scope-note">Cách tính: chỉ cộng lô Giám định quý, Giám định chuyên đề, Thanh tra và Khác; lô Bệnh viện tự kiểm tra không cộng. Hai dòng cùng mã liên kết, cùng nội dung lỗi, cùng mã mục, cùng ngày y lệnh và ngày trả kết quả chỉ tính một lần. “BHXH nêu” là tiền nguy cơ, chưa phải khoản đã bị xuất toán. Kỳ lấy theo quý của lô, không theo ngày nhập.</p>
            </>
          )}
        </>
      ) : null}
    </>
  );
}
