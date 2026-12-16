"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type SelfSheetDept = { id: string; name: string; total: number; imported: number };
type Preview = { department: string; summary: { total: number; filled: number; invalid: number; blank: number }; rows: { rowNumber: number; code: string; errors: string[] }[] };

// Phiếu tự chấm theo khoa: QLCL tải phiếu Excel cho từng khoa chủ trì, khoa điền, QLCL nhập lại một lần cho cả khoa.
export function DepartmentSelfSheetsPanel({ recordId, status, departments, canManage }: { recordId: string; status: string; departments: SelfSheetDept[]; canManage: boolean }) {
  const router = useRouter();
  const canImport = canManage && status === "IN_PROGRESS";
  const [deptId, setDeptId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [inputKey, setInputKey] = useState(0);

  async function send(mode: "preview" | "commit") {
    if (!deptId || !file) return setMsg({ tone: "error", text: "Chọn khoa/phòng và file phiếu trước." });
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("department_id", deptId); fd.append("mode", mode);
      const res = await fetch(`/api/assessments/${recordId}/self-sheets`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (data.summary) setPreview({ department: data.department || "", summary: data.summary, rows: data.rows || [] });
      if (!res.ok) return setMsg({ tone: "error", text: data.error || "Không đọc được phiếu." });
      if (mode === "commit") {
        setMsg({ tone: "success", text: `Đã nhập ${data.imported} tiêu chí khoa tự chấm của ${data.department}. Các tiêu chí này ở trạng thái Đã gửi, chờ QLCL thẩm định.` });
        setPreview(null); setFile(null); setInputKey(k => k + 1); router.refresh();
      }
    } finally { setBusy(false); }
  }

  const total = departments.reduce((s, d) => s + d.total, 0);
  const imported = departments.reduce((s, d) => s + d.imported, 0);
  return (
    <section className="panel" style={{ marginBottom: 12 }}>
      <details>
        <summary style={{ cursor: "pointer", padding: "14px 18px", fontWeight: 800 }}>
          Phiếu tự chấm theo khoa <span className="tiny muted" style={{ fontWeight: 400 }}>· {departments.length} khoa/phòng · {imported}/{total} tiêu chí đã nhập từ phiếu khoa</span>
        </summary>
        <div style={{ padding: "0 18px 16px", display: "grid", gap: 10 }}>
          <p className="tiny muted" style={{ margin: 0 }}>Tải phiếu Excel cho từng khoa (chỉ gồm tiêu chí khoa đó chủ trì), gửi khoa điền, rồi nhập lại file khoa gửi về. Kết quả nhập được ghi là do khoa tự chấm; QLCL thẩm định, nếu chỉnh khác thì ghi lý do ở từng tiêu chí.</p>
          {msg ? <div className={"alert " + msg.tone}>{msg.text}</div> : null}
          {departments.length === 0 ? <div className="empty-state">Đợt này chưa phân công khoa/phòng chủ trì. Phân công ở mục bên dưới trước khi xuất phiếu.</div> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Khoa/phòng chủ trì</th><th style={{ width: 110 }}>Số tiêu chí</th><th style={{ width: 140 }}>Đã nhập từ phiếu</th><th style={{ width: 140 }}>Phiếu</th></tr></thead>
              <tbody>{departments.map(d => (
                <tr key={d.id}>
                  <td>{d.name}</td><td>{d.total}</td><td>{d.imported}/{d.total}</td>
                  <td><a className="button secondary small" href={`/api/assessments/${recordId}/self-sheets?department=${d.id}`} download>Tải phiếu</a></td>
                </tr>))}</tbody>
            </table></div>
          )}
          {canImport && departments.length ? (
            <div style={{ display: "grid", gap: 8 }}>
              <strong>Nhập phiếu khoa gửi về</strong>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <select style={{ maxWidth: 280 }} value={deptId} onChange={e => { setDeptId(e.target.value); setPreview(null); }} aria-label="Khoa/phòng của phiếu">
                  <option value="">Chọn khoa/phòng…</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <input key={inputKey} type="file" accept=".xlsx" onChange={e => { setFile(e.target.files?.[0] ?? null); setPreview(null); }} aria-label="File phiếu tự chấm" />
                <button type="button" className="button secondary small" disabled={busy || !deptId || !file} onClick={() => send("preview")}>{busy ? "Đang đọc..." : "Kiểm tra phiếu"}</button>
                {preview && preview.summary.invalid === 0 && preview.summary.filled > 0 ? <button type="button" className="button primary small" disabled={busy} onClick={() => send("commit")}>Nhập {preview.summary.filled} tiêu chí</button> : null}
              </div>
              {preview ? (
                <div className={"alert " + (preview.summary.invalid ? "warning" : "info")}>
                  {preview.department}: {preview.summary.filled} tiêu chí có kết quả, {preview.summary.blank} để trống, {preview.summary.invalid} dòng lỗi (trên {preview.summary.total} tiêu chí của khoa).
                  {preview.summary.invalid ? " Sửa các dòng lỗi trong file rồi kiểm tra lại; phiếu chỉ được nhập khi không còn lỗi." : ""}
                  {preview.rows.length ? <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{preview.rows.slice(0, 30).map(r => <li key={r.rowNumber}>Dòng {r.rowNumber} ({r.code}): {r.errors.join(" ")}</li>)}</ul> : null}
                  {preview.rows.length > 30 ? <div className="tiny">… và {preview.rows.length - 30} dòng lỗi khác.</div> : null}
                </div>
              ) : null}
            </div>
          ) : !canImport && canManage ? <div className="scope-note">Chỉ nhập phiếu khi đợt đang ở giai đoạn tự đánh giá.</div> : null}
        </div>
      </details>
    </section>
  );
}
