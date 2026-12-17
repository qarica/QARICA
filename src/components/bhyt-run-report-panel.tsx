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
      {report.integrity && !report.integrity.complete ? <div className="alert danger" role="alert"><strong>Lô CHƯA ĐỦ DỮ LIỆU:</strong> {report.integrity.reason ?? "Lần nhập chưa xử lý đủ các phần của file."} Không có quy tắc nào được hiển thị “Đạt” vì kết quả không phản ánh toàn bộ file; hãy nhập lại cùng file (nhập lại an toàn, không tạo trùng).</div> : null}
      <div className="rr-statuses" role="group" aria-label="Lọc theo kết quả">{RESULT_STATUSES.map((s) => <button key={s} type="button" className={`rr-chip rr-${TONE[s]}${status === s ? " active" : ""}`} aria-pressed={status === s} onClick={() => pick(s)}><strong>{(report.statuses[s] ?? 0).toLocaleString("vi-VN")}</strong><span>{RESULT_STATUS_LABEL[s]}</span></button>)}</div>
      {report.reference_missing.length ? <details className="rr-box rr-warning"><summary><strong>Thiếu danh mục tham chiếu</strong> ({report.reference_missing.length} mục)</summary><ul>{report.reference_missing.map((g, i) => <li key={i}>{g.reason} ({g.rule_codes.length} quy tắc)</li>)}</ul></details> : null}
      {report.insufficient_data.length ? <details className="rr-box rr-warning"><summary><strong>Không đủ dữ liệu để đánh giá</strong> ({report.insufficient_data.length} mục)</summary><ul>{report.insufficient_data.map((d) => <li key={d.key}>{d.reason} ({d.count.toLocaleString("vi-VN")})</li>)}</ul><p className="subline">“Không có phát hiện” ở các mục này nghĩa là chưa đánh giá được, không phải đã đạt.</p></details> : null}
      <details className="rr-detail" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary>{open ? "Thu gọn chi tiết" : `Xem chi tiết từng quy tắc${status ? ` · ${RESULT_STATUS_LABEL[status]}` : ""} (${rows.length})`}</summary>
        <div className="scope-note"><strong>Lưu ý:</strong> “Đạt” chỉ có nghĩa quy tắc chạy được và không có phát hiện trên phần dữ liệu đánh giá được; không phải xác nhận hồ sơ đúng. “Cần đối chiếu” là cảnh báo, không phải kết luận xuất toán.</div>
        <p className="subline">Căn cứ pháp lý: {report.legal.verified} đã đối chiếu văn bản gốc · {report.legal.partial} một phần · {report.legal.unverified} chưa xác minh. <label className="inline-check"><input type="checkbox" checked={onlyUnverified} onChange={(e) => setOnlyUnverified(e.target.checked)} /> Chỉ quy tắc chưa xác minh căn cứ</label></p>
        {report.xml_fields ? <p className="subline">Kiểm tra trường XML của lô: {report.xml_fields.totals.tables} bảng, {report.xml_fields.totals.fields_present}/{report.xml_fields.totals.fields_expected} trường có trong file, {report.xml_fields.totals.fields_with_errors} trường có lỗi định dạng/độ dài (chỉ số đếm, không lưu giá trị ô).</p> : null}
        <div className="table-wrap"><table><thead><tr><th>Quy tắc</th><th>Trạng thái</th><th>Phát hiện</th><th>Căn cứ pháp lý</th><th>Ghi chú</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.code}><td><strong>{label.get(r.code) ?? r.code}</strong><br /><span className="subline">{r.code}</span></td><td><span className={`rr-tag rr-${TONE[r.status]}`}>{RESULT_STATUS_LABEL[r.status]}</span></td><td>{r.findings || "—"}</td><td>{LEGAL_LABEL[r.legal]}</td><td className="subline">{r.reason ?? ""}</td></tr>)}</tbody></table></div>
      </details>
      <style>{`.bhyt-run-report .rr-statuses{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:10px 0}
.bhyt-run-report .rr-chip{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid;border-radius:12px;padding:8px 12px;cursor:pointer;min-height:64px;font:inherit;line-height:1.25}
.bhyt-run-report .rr-chip strong{font-size:20px;font-weight:700}
.bhyt-run-report .rr-chip span{font-size:13px}
.bhyt-run-report .rr-chip.active{outline:2px solid currentColor;outline-offset:1px}
.bhyt-run-report .rr-tag{display:inline-block;border:1px solid;border-radius:999px;padding:2px 10px;font-size:12.5px;font-weight:600;white-space:nowrap}
.bhyt-run-report :is(.rr-chip,.rr-tag,.rr-box).rr-success{background:#ecfdf3;color:#067647;border-color:#abefc6}
.bhyt-run-report :is(.rr-chip,.rr-tag,.rr-box).rr-danger{background:#fef3f2;color:#b42318;border-color:#fecdca}
.bhyt-run-report :is(.rr-chip,.rr-tag,.rr-box).rr-warning{background:#fffaeb;color:#93370d;border-color:#fedf89}
.bhyt-run-report :is(.rr-chip,.rr-tag,.rr-box).rr-muted{background:#f2f4f7;color:#475467;border-color:#d0d5dd}
.bhyt-run-report .rr-box{border:1px solid;border-radius:10px;padding:8px 12px;margin:8px 0}
.bhyt-run-report .rr-box ul{margin:6px 0 0;padding-left:20px}
.bhyt-run-report details>summary{cursor:pointer;min-height:32px;display:flex;align-items:center;gap:4px}
.bhyt-run-report .rr-detail{margin-top:8px}
.bhyt-run-report .rr-detail>summary{font-weight:600;color:var(--primary,#1d4ed8)}`}</style>
    </section>
  );
}
