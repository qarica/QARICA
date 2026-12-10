"use client";

import { useEffect, useState } from "react";
import { MIN_SAMPLE, OUTCOMES, OUTCOME_LABEL, type Breakdown } from "@/lib/bhyt-report";

type Data = { quarter: string | null; previous_quarter: string | null; report: { overall: Breakdown; by_rule: Breakdown[]; by_department: Breakdown[] }; previous: Breakdown | null; coverage?: { insurer_cases: number; pre_warned: number; rate: number | null } };
const money = (v: number) => new Intl.NumberFormat("vi-VN").format(v) + " đ";
const pct = (v: number | null) => (v === null ? `chưa đủ mẫu (cần ≥ ${MIN_SAMPLE} ca có kết luận)` : `${Math.round(v * 100)}%`);
const csvCell = (v: unknown) => { const t = String(v ?? ""); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

/** Báo cáo kết quả theo quý: tiền tránh được so với bị xuất toán, tỷ lệ cảnh báo phải sửa của từng quy tắc, theo khoa. Chỉ đọc. */
export function BhytReportPanel({ quarters, deptName, ruleLabel }: { quarters: { v: string; l: string }[]; deptName: Map<string, string>; ruleLabel: (k: string) => string }) {
  const [quarter, setQuarter] = useState(quarters[0]?.v ?? "");
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let off = false;
    (async () => {
      setBusy(true); setErr("");
      try {
        const r = await fetch(`/api/bhyt-review/report?${quarter ? `quarter=${quarter}` : ""}`);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Không tải được báo cáo.");
        if (!off) setData(j);
      } catch (e: any) { if (!off) { setErr(e.message); setData(null); } }
      if (!off) setBusy(false);
    })();
    return () => { off = true; };
  }, [quarter]);

  const o = data?.report.overall;
  const dl = () => {
    if (!data) return;
    const head = ["Nhóm", "Tên", "Tổng ca", "Tổng tiền nguy cơ", ...OUTCOMES.map((k) => OUTCOME_LABEL[k] + " (ca)"), ...OUTCOMES.map((k) => OUTCOME_LABEL[k] + " (tiền)"), "Tỷ lệ phải sửa/xuất toán"];
    const line = (g: string, name: string, b: Breakdown) => [g, name, b.total.count, b.total.amount, ...OUTCOMES.map((k) => b.outcomes[k].count), ...OUTCOMES.map((k) => b.outcomes[k].amount), b.rate === null ? "chưa đủ mẫu" : Math.round(b.rate * 100) + "%"].map(csvCell).join(",");
    const rows = [head.map(csvCell).join(","), line("Tổng", quarter || "Mọi quý", data.report.overall), ...data.report.by_rule.map((b) => line("Quy tắc", ruleLabel(b.key ?? "Nhập tay"), b)), ...data.report.by_department.map((b) => line("Khoa", b.key ? deptName.get(b.key) ?? "—" : "Chưa gắn khoa", b))];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = `bhyt-bao-cao-${quarter || "tat-ca"}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <section className="panel bhyt-report">
      <div className="panel-head"><h2>Báo cáo kết quả rà soát</h2></div>
      <div className="panel-body">
        <div className="tc-actions">
          <select value={quarter} onChange={(e) => setQuarter(e.target.value)} aria-label="Quý báo cáo" className="tc-select"><option value="">Mọi quý</option>{quarters.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}</select>
          <button type="button" className="button secondary" disabled={!data} onClick={dl}>Tải báo cáo (CSV)</button>
          <button type="button" className="button secondary" onClick={() => window.print()}>In</button>
        </div>
        {busy ? <p className="tiny" role="status">Đang tính…</p> : null}
        {err ? <div className="alert error">{err}</div> : null}
        {o ? (
          <>
            <div className="tc-kpis">
              <div className="tc-kpi"><span>Tiền nguy cơ đã phát hiện</span><strong>{money(o.total.amount)}</strong><em>{o.total.count.toLocaleString("vi-VN")} ca{data?.previous ? ` · quý trước ${data.previous.total.count.toLocaleString("vi-VN")} ca / ${money(data.previous.total.amount)}` : ""}</em></div>
              <div className="tc-kpi"><span>Tránh được (đã sửa trước khi gửi)</span><strong>{money(o.outcomes.CORRECTED.amount)}</strong><em>{o.outcomes.CORRECTED.count} ca</em></div>
              <div className="tc-kpi"><span>Bị xuất toán</span><strong>{money(o.outcomes.REJECTED.amount)}</strong><em>{o.outcomes.REJECTED.count} ca</em></div>
              <div className="tc-kpi"><span>Còn mở</span><strong>{money(o.outcomes.OPEN.amount)}</strong><em>{o.outcomes.OPEN.count.toLocaleString("vi-VN")} ca</em></div>
            </div>
            <div className="table-wrap"><table>
              <thead><tr><th>Kết cục</th><th>Số ca</th><th>Tiền nguy cơ</th></tr></thead>
              <tbody>{OUTCOMES.map((k) => <tr key={k}><td>{OUTCOME_LABEL[k]}</td><td>{o.outcomes[k].count.toLocaleString("vi-VN")}</td><td>{money(o.outcomes[k].amount)}</td></tr>)}</tbody>
            </table></div>
            <p className="scope-note">Cách đọc: “tránh được” chỉ tính ca được ghi nhận <strong>Đã điều chỉnh</strong>; ca tự đóng khi danh mục khoa được cập nhật <strong>không</strong> tính là tránh được vì đó là cảnh báo không còn đúng. Ca đóng thẳng không rõ kết cục không được dùng để tính tỷ lệ. Nên ghi nhận Đã điều chỉnh hoặc Bị xuất toán trước rồi mới đóng ca; kết cục được giữ lại sau khi đóng. Ca đóng thẳng từ “Mới phát hiện” sẽ không có kết cục.</p>
            {data?.coverage && data.coverage.insurer_cases > 0 ? (
              <p className="scope-note"><strong>Độ phủ:</strong> BHXH nêu {data.coverage.insurer_cases.toLocaleString("vi-VN")} ca; hệ thống đã cảnh báo trước {data.coverage.pre_warned.toLocaleString("vi-VN")} ca ({data.coverage.rate === null ? `chưa đủ mẫu, cần ≥ ${MIN_SAMPLE} ca BHXH nêu` : Math.round(data.coverage.rate * 100) + "%"}). Ca BHXH nêu mà hệ thống không cảnh báo là chỗ cần bổ sung quy tắc. Chỉ tính ca còn trong sổ nên tỷ lệ có thể thấp hơn thực tế.</p>
            ) : null}
            <h3>Quy tắc nào cảnh báo đúng?</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Quy tắc</th><th>Số ca</th><th>Tiền nguy cơ</th><th>Đã sửa / xuất toán</th><th>Đã giải trình</th><th>Tỷ lệ phải sửa hoặc xuất toán</th></tr></thead>
              <tbody>{data.report.by_rule.map((b) => <tr key={b.key ?? "manual"}><td>{b.key ? ruleLabel(b.key) : "Nhập tay"}</td><td>{b.total.count.toLocaleString("vi-VN")}</td><td>{money(b.total.amount)}</td><td>{b.confirmed}</td><td>{b.outcomes.EXPLAINED.count}</td><td>{pct(b.rate)}</td></tr>)}</tbody>
            </table></div>
            <h3>Theo khoa</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Khoa</th><th>Số ca</th><th>Tiền nguy cơ</th><th>Còn mở</th><th>Đã sửa</th><th>Xuất toán</th></tr></thead>
              <tbody>{data.report.by_department.map((b) => <tr key={b.key ?? "none"}><td>{b.key ? deptName.get(b.key) ?? "—" : "Chưa gắn khoa"}</td><td>{b.total.count.toLocaleString("vi-VN")}</td><td>{money(b.total.amount)}</td><td>{b.outcomes.OPEN.count}</td><td>{b.outcomes.CORRECTED.count}</td><td>{b.outcomes.REJECTED.count}</td></tr>)}</tbody>
            </table></div>
          </>
        ) : null}
      </div>
    </section>
  );
}
