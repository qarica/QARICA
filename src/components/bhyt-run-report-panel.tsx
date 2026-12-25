"use client";
import { useMemo, useState } from "react";
import { RESULT_STATUSES, RESULT_STATUS_LABEL, type ResultStatus } from "@/lib/bhyt-coverage";
import { buildRuleCatalog } from "@/lib/bhyt-rule-catalog";
import type { RunReport } from "@/lib/bhyt-run-report";

const TONE: Record<ResultStatus, string> = { PASS: "success", FAIL: "danger", REVIEW_REQUIRED: "warning", INSUFFICIENT_DATA: "muted", REFERENCE_MISSING: "warning", NOT_APPLICABLE: "muted" };
const LEGAL_LABEL = { VERIFIED: "Đã đối chiếu văn bản gốc", PARTIAL: "Mới đối chiếu một phần", UNVERIFIED: "Chưa xác minh căn cứ" } as const;

/** Phạm vi kiểm tra của một lô: quy tắc nào đã chạy / chưa chạy / thiếu dữ liệu / thiếu danh mục / thiếu căn cứ. Trạng thái ở MỨC QUY TẮC của lô — "Đạt" chỉ nghĩa là không có phát hiện trong phần dữ liệu đánh giá được. */
export function BhytRunReportPanel({ report, title }: { report: RunReport; title?: string }) {
  const [status, setStatus] = useState<ResultStatus | "">("");
  const [onlyUnverified, setOnlyUnverified] = useState(false);
  const [open, setOpen] = useState(false);
  const label = useMemo(() => new Map(buildRuleCatalog().map((r) => [r.code, r.label])), []);
  const rows = report.rules.filter((r) => (!status || r.status === status) && (!onlyUnverified || r.legal === "UNVERIFIED"));
  // Bấm một nút kết quả: lọc theo trạng thái đó và mở phần chi tiết; bấm lại thì bỏ lọc.
  const pick = (s: ResultStatus) => { const next = status === s ? "" : s; setStatus(next); if (next) setOpen(true); };
  return (
    <section className="panel bhyt-run-report" aria-label="Phạm vi kiểm tra của lô">
      <div className="panel-head"><h3>{title ?? "Phạm vi kiểm tra của lô"}</h3><span className="subline">{new Date(report.generated_at).toLocaleString("vi-VN")} · {report.rules_total} quy tắc{report.rule_master ? ` · phiên bản ${report.rule_master.version} · ${report.rule_master.rules_with_evaluation} quy tắc có bằng chứng thực thi` : ""}</span></div>
      <div className="panel-body">
      {report.integrity && !report.integrity.complete ? <div className="alert danger" role="alert"><strong>Lô CHƯA ĐỦ DỮ LIỆU:</strong> {report.integrity.reason ?? "Lần nhập chưa xử lý đủ các phần của file."} Không có quy tắc nào được hiển thị “Đạt” vì kết quả không phản ánh toàn bộ file; hãy nhập lại cùng file (nhập lại an toàn, không tạo trùng).</div> : null}
      <div className="rr-statuses" role="group" aria-label="Lọc theo kết quả">{RESULT_STATUSES.map((s) => <button key={s} type="button" className={`rr-kpi rr-${TONE[s]}${status === s ? " active" : ""}`} aria-pressed={status === s} onClick={() => pick(s)}><span>{RESULT_STATUS_LABEL[s]}</span><strong>{(report.statuses[s] ?? 0).toLocaleString("vi-VN")}</strong></button>)}</div>
      {report.reference_missing.length ? <details className="rr-box rr-warning"><summary>Thiếu danh mục tham chiếu ({report.reference_missing.length} mục)</summary><ul>{report.reference_missing.map((g, i) => <li key={i}>{g.reason} ({g.rule_codes.length} quy tắc)</li>)}</ul></details> : null}
      {report.insufficient_data.length ? <details className="rr-box rr-warning"><summary>Không đủ dữ liệu để đánh giá ({report.insufficient_data.length} mục)</summary><ul>{report.insufficient_data.map((d) => <li key={d.key}>{d.reason} ({d.count.toLocaleString("vi-VN")})</li>)}</ul><p className="subline">“Không có phát hiện” ở các mục này nghĩa là chưa đánh giá được, không phải đã đạt.</p></details> : null}
      <details className="rr-box rr-detail" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary>{open ? "Thu gọn chi tiết" : `Xem chi tiết từng quy tắc${status ? ` · ${RESULT_STATUS_LABEL[status]}` : ""} (${rows.length})`}</summary>
        <div className="rr-detail-body">
        <div className="scope-note"><strong>Lưu ý:</strong> “Đạt” chỉ có nghĩa quy tắc chạy được và không có phát hiện trên phần dữ liệu đánh giá được; không phải xác nhận hồ sơ đúng. “Cần đối chiếu” là cảnh báo, không phải kết luận xuất toán.</div>
        <p className="rr-note">Căn cứ pháp lý: {report.legal.verified} đã đối chiếu văn bản gốc · {report.legal.partial} một phần · {report.legal.unverified} chưa xác minh. <label className="inline-check"><input type="checkbox" checked={onlyUnverified} onChange={(e) => setOnlyUnverified(e.target.checked)} /> Chỉ quy tắc chưa xác minh căn cứ</label></p>
        {report.xml_fields ? <p className="rr-note">Kiểm tra trường XML của lô: {report.xml_fields.totals.tables} bảng, {report.xml_fields.totals.fields_present}/{report.xml_fields.totals.fields_expected} trường có trong file, {report.xml_fields.totals.fields_with_errors} trường có lỗi định dạng/độ dài (chỉ số đếm, không lưu giá trị ô).</p> : null}
        </div>
        <div className="table-wrap"><table><thead><tr><th>Quy tắc</th><th>Trạng thái</th><th>Phát hiện</th><th>Căn cứ pháp lý</th><th>Ghi chú</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.code}><td><strong>{label.get(r.code) ?? r.code}</strong><br /><span className="subline">{r.code}</span></td><td><span className={`status-badge ${TONE[r.status]}`}>{RESULT_STATUS_LABEL[r.status]}</span></td><td>{r.findings || "—"}</td><td>{LEGAL_LABEL[r.legal]}</td><td className="subline">{r.reason ?? ""}</td></tr>)}</tbody></table></div>
      </details>
      </div>
      <style>{`.bhyt-run-report>.panel-body{padding:14px 16px;display:grid;gap:12px}
.bhyt-run-report .rr-statuses{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.bhyt-run-report .rr-kpi{--rr-dot:#98a2b3;--rr-ink:#475467;display:flex;flex-direction:column;align-items:flex-start;gap:4px;width:100%;min-height:0;text-align:left;background:#fff;color:var(--text);border:1px solid rgba(150,178,216,.38);border-top:3px solid var(--rr-dot);border-radius:16px;box-shadow:0 1px 2px rgba(31,64,128,.05),0 6px 16px rgba(31,64,128,.06);padding:14px 16px;cursor:pointer;font:inherit;transition:border-color .15s,box-shadow .15s}
.bhyt-run-report .rr-kpi span{font-size:12px;font-weight:700;color:var(--muted);line-height:1.3}
.bhyt-run-report .rr-kpi strong{font-size:24px;line-height:1.1;font-weight:800;letter-spacing:-.02em;color:var(--rr-ink)}
.bhyt-run-report .rr-kpi:hover{background:#f8fafc}
.bhyt-run-report .rr-kpi.active{border-color:var(--brand);border-top-color:var(--rr-dot);box-shadow:0 0 0 2px rgba(14,124,102,.12)}
.bhyt-run-report .rr-kpi:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.bhyt-run-report .rr-kpi.rr-success{--rr-dot:var(--umc-green-dot,#22a45a);--rr-ink:var(--umc-green-ink,#166534)}
.bhyt-run-report .rr-kpi.rr-danger{--rr-dot:#e5484d;--rr-ink:#b42318}
.bhyt-run-report .rr-kpi.rr-warning{--rr-dot:var(--umc-amber-dot,#f08a1c);--rr-ink:var(--umc-amber-ink,#9a4a07)}
.bhyt-run-report .rr-box{border:1px solid var(--line);border-radius:12px;background:#fff}
.bhyt-run-report .rr-box>summary{cursor:pointer;min-height:40px;display:flex;align-items:center;padding:10px 14px;font-size:12px;font-weight:700;color:#46555c}
.bhyt-run-report .rr-box[open]>summary{border-bottom:1px solid var(--line)}
.bhyt-run-report .rr-box.rr-warning{background:var(--umc-amber,#fdf0e1);border-color:#f5d9b5}
.bhyt-run-report .rr-box.rr-warning>summary{color:var(--umc-amber-ink,#9a4a07)}
.bhyt-run-report .rr-box ul{margin:0;padding:10px 14px 4px 32px;font-size:12px;line-height:1.5}
.bhyt-run-report .rr-box>p.subline{padding:0 14px 10px}
.bhyt-run-report .rr-detail>summary{color:var(--brand)}
.bhyt-run-report .rr-detail-body{padding:12px 14px;display:grid;gap:8px}
.bhyt-run-report .rr-note{margin:0;font-size:12px;color:var(--muted);line-height:1.5}`}</style>
    </section>
  );
}
