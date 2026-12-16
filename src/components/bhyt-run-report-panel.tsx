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
  const label = useMemo(() => new Map(buildRuleCatalog().map((r) => [r.code, r.label])), []);
  const rows = report.rules.filter((r) => (!status || r.status === status) && (!onlyUnverified || r.legal === "UNVERIFIED"));
  return (
    <section className="panel bhyt-run-report" aria-label="Phạm vi kiểm tra của lô">
      <div className="panel-head"><h3>{title ?? "Phạm vi kiểm tra của lô"}</h3><span className="subline">{new Date(report.generated_at).toLocaleString("vi-VN")} · {report.rules_total} quy tắc{report.rule_master ? ` · phiên bản ${report.rule_master.version} · ${report.rule_master.rules_with_evaluation} quy tắc có bằng chứng thực thi` : ""}</span></div>
      {report.integrity && !report.integrity.complete ? <div className="alert danger" role="alert"><strong>Lô CHƯA ĐỦ DỮ LIỆU:</strong> {report.integrity.reason ?? "Lần nhập chưa xử lý đủ các phần của file."} Không có quy tắc nào được hiển thị “Đạt” vì kết quả không phản ánh toàn bộ file; hãy nhập lại cùng file (nhập lại an toàn, không tạo trùng).</div> : null}
      <div className="scope-note"><strong>Lưu ý:</strong> “Đạt” chỉ có nghĩa quy tắc chạy được và không có phát hiện trên phần dữ liệu đánh giá được; không phải xác nhận hồ sơ đúng. “Cần đối chiếu” là cảnh báo, không phải kết luận xuất toán.</div>
      <div className="rr-statuses">{RESULT_STATUSES.map((s) => <button key={s} type="button" className={`rr-chip ${TONE[s]}${status === s ? " active" : ""}`} aria-pressed={status === s} onClick={() => setStatus(status === s ? "" : s)}><strong>{report.statuses[s] ?? 0}</strong> {RESULT_STATUS_LABEL[s]}</button>)}</div>
      <p className="subline">Căn cứ pháp lý: {report.legal.verified} đã đối chiếu văn bản gốc · {report.legal.partial} một phần · {report.legal.unverified} chưa xác minh. <label className="inline-check"><input type="checkbox" checked={onlyUnverified} onChange={(e) => setOnlyUnverified(e.target.checked)} /> Chỉ quy tắc chưa xác minh căn cứ</label></p>
      {report.xml_fields ? <p className="subline">Kiểm tra trường XML của lô: {report.xml_fields.totals.tables} bảng, {report.xml_fields.totals.fields_present}/{report.xml_fields.totals.fields_expected} trường có trong file, {report.xml_fields.totals.fields_with_errors} trường có lỗi định dạng/độ dài (chỉ số đếm, không lưu giá trị ô).</p> : null}
      {report.reference_missing.length ? <div className="alert warning" role="status"><strong>Thiếu danh mục tham chiếu:</strong><ul>{report.reference_missing.map((g, i) => <li key={i}>{g.reason} ({g.rule_codes.length} quy tắc)</li>)}</ul></div> : null}
      {report.insufficient_data.length ? <div className="alert warning" role="status"><strong>Không đủ dữ liệu:</strong><ul>{report.insufficient_data.map((d) => <li key={d.key}>{d.reason} ({d.count.toLocaleString("vi-VN")})</li>)}</ul></div> : null}
      <div className="table-wrap"><table><thead><tr><th>Quy tắc</th><th>Trạng thái</th><th>Phát hiện</th><th>Căn cứ pháp lý</th><th>Ghi chú</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.code}><td><strong>{label.get(r.code) ?? r.code}</strong><br /><span className="subline">{r.code}</span></td><td><span className={`badge ${TONE[r.status]}`}>{RESULT_STATUS_LABEL[r.status]}</span></td><td>{r.findings || "—"}</td><td>{LEGAL_LABEL[r.legal]}</td><td className="subline">{r.reason ?? ""}</td></tr>)}</tbody></table></div>
      <style>{`.bhyt-run-report .rr-statuses{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.bhyt-run-report .rr-chip{border:1px solid var(--line,#d0d5dd);background:var(--surface,#fff);border-radius:999px;padding:6px 12px;cursor:pointer;min-height:36px}.bhyt-run-report .rr-chip.active{outline:2px solid var(--primary,#1d4ed8)}.bhyt-run-report .rr-chip.danger{border-color:#b42318}.bhyt-run-report .rr-chip.warning{border-color:#b54708}`}</style>
    </section>
  );
}
