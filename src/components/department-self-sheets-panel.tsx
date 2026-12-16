"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type SelfSheetDept = { id: string; name: string; total: number; imported: number };
type Summary = { total: number; filled: number; invalid: number; blank: number };
type FileCheck = {
  key: string;
  file: File;
  state: "checking" | "ok" | "error" | "imported";
  department?: string;
  departmentId?: string;
  summary?: Summary;
  rows?: { rowNumber: number; code: string; errors: string[] }[];
  message?: string;
};

// Phiếu tự chấm theo khoa: QLCL tải phiếu Excel (từng khoa hoặc cả gói), khoa điền, QLCL nhập lại nhiều phiếu một lần.
// Khoa của mỗi phiếu được nhận từ dòng "Mã khoa/phòng" ở đầu file nên không phải chọn tay.
export function DepartmentSelfSheetsPanel({ recordId, status, departments, canManage }: { recordId: string; status: string; departments: SelfSheetDept[]; canManage: boolean }) {
  const router = useRouter();
  const canImport = canManage && status === "IN_PROGRESS";
  const [checks, setChecks] = useState<FileCheck[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success" | "warning"; text: string } | null>(null);
  const [inputKey, setInputKey] = useState(0);

  async function post(file: File, mode: "preview" | "commit", departmentId: string) {
    const fd = new FormData();
    fd.append("file", file); fd.append("department_id", departmentId); fd.append("mode", mode);
    const res = await fetch(`/api/assessments/${recordId}/self-sheets`, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  async function checkFiles(list: FileList | null) {
    const files = Array.from(list ?? []).filter(f => /\.xlsx$/i.test(f.name));
    setMsg(null);
    if (!files.length) { setChecks([]); return; }
    const start: FileCheck[] = files.map((file, i) => ({ key: `${i}-${file.name}`, file, state: "checking" }));
    setChecks(start);
    setBusy(true);
    try {
      const out: FileCheck[] = [];
      for (const c of start) {
        try {
          const { ok, data } = await post(c.file, "preview", "auto");
          const base = { ...c, department: data.department, departmentId: data.departmentId, summary: data.summary, rows: data.rows || [] };
          if (!ok) out.push({ ...base, state: "error", message: data.error || "Không đọc được phiếu." });
          else if (data.summary?.invalid) out.push({ ...base, state: "error", message: `Còn ${data.summary.invalid} dòng lỗi, sửa file rồi chọn lại.` });
          else if (!data.summary?.filled) out.push({ ...base, state: "error", message: "Phiếu chưa có kết quả tự chấm nào." });
          else out.push({ ...base, state: "ok" });
        } catch { out.push({ ...c, state: "error", message: "Không gửi được file, thử lại." }); }
        setChecks([...out, ...start.slice(out.length)]);
      }
      const seen = new Map<string, number>();
      for (const c of out) if (c.state === "ok" && c.departmentId) seen.set(c.departmentId, (seen.get(c.departmentId) ?? 0) + 1);
      const dup = out.filter(c => c.state === "ok" && c.departmentId && (seen.get(c.departmentId) ?? 0) > 1);
      if (dup.length) {
        setChecks(out.map(c => dup.includes(c) ? { ...c, state: "error", message: "Có hơn một phiếu của cùng khoa này. Chỉ chọn một phiếu mỗi khoa." } : c));
      } else setChecks(out);
    } finally { setBusy(false); }
  }

  async function importAll() {
    const ready = checks.filter(c => c.state === "ok" && c.departmentId);
    if (!ready.length) return;
    setBusy(true); setMsg(null);
    let done = 0, items = 0, failed = 0;
    const next = [...checks];
    try {
      for (const c of ready) {
        const i = next.indexOf(c);
        try {
          const { ok, data } = await post(c.file, "commit", c.departmentId!);
          if (ok) { done++; items += Number(data.imported || 0); next[i] = { ...c, state: "imported", message: `Đã nhập ${data.imported} tiêu chí.` }; }
          else { failed++; next[i] = { ...c, state: "error", message: data.error || "Không nhập được phiếu." }; }
        } catch { failed++; next[i] = { ...c, state: "error", message: "Không gửi được file, thử lại." }; }
        setChecks([...next]);
      }
    } finally {
      setBusy(false);
      setMsg(failed
        ? { tone: "warning", text: `Đã nhập ${done} phiếu (${items} tiêu chí). ${failed} phiếu chưa nhập được, xem lý do ở bảng.` }
        : { tone: "success", text: `Đã nhập ${done} phiếu (${items} tiêu chí). Các tiêu chí này ở trạng thái Đã gửi, chờ QLCL thẩm định.` });
      if (done) router.refresh();
    }
  }

  function reset() { setChecks([]); setMsg(null); setInputKey(k => k + 1); }

  const total = departments.reduce((s, d) => s + d.total, 0);
  const imported = departments.reduce((s, d) => s + d.imported, 0);
  const readyCount = checks.filter(c => c.state === "ok").length;
  const readyItems = checks.filter(c => c.state === "ok").reduce((s, c) => s + (c.summary?.filled ?? 0), 0);
  return (
    <section className="panel" style={{ marginBottom: 12 }}>
      <details open={canImport}>
        <summary style={{ cursor: "pointer", padding: "14px 18px", fontWeight: 800 }}>
          Phiếu tự chấm theo khoa <span className="tiny muted" style={{ fontWeight: 400 }}>· {departments.length} khoa/phòng · {imported}/{total} tiêu chí đã nhập từ phiếu khoa</span>
        </summary>
        <div style={{ padding: "0 18px 16px", display: "grid", gap: 10 }}>
          <p className="tiny muted" style={{ margin: 0 }}>Tải phiếu Excel (mỗi khoa chỉ gồm tiêu chí khoa đó chủ trì), gửi khoa điền, rồi nhập lại các file khoa gửi về. Kết quả nhập được ghi là do khoa tự chấm; QLCL thẩm định, nếu chỉnh khác thì ghi lý do ở từng tiêu chí.</p>
          {msg ? <div className={"alert " + msg.tone}>{msg.text}</div> : null}
          {departments.length === 0 ? <div className="empty-state">Đợt này chưa phân công khoa/phòng chủ trì. Phân công ở mục &quot;Phân công khoa/phòng theo đợt&quot; ngay phía trên trước khi xuất phiếu.</div> : (
            <>
              <div className="actions"><a className="button secondary small" href={`/api/assessments/${recordId}/self-sheets?all=1`} download>Tải phiếu tất cả {departments.length} khoa (.zip)</a></div>
              <div className="table-wrap"><table>
                <thead><tr><th>Khoa/phòng chủ trì</th><th style={{ width: 110 }}>Số tiêu chí</th><th style={{ width: 140 }}>Đã nhập từ phiếu</th><th style={{ width: 140 }}>Phiếu</th></tr></thead>
                <tbody>{departments.map(d => (
                  <tr key={d.id}>
                    <td>{d.name}</td><td>{d.total}</td><td>{d.imported}/{d.total}</td>
                    <td><a className="button secondary small" href={`/api/assessments/${recordId}/self-sheets?department=${d.id}`} download>Tải phiếu</a></td>
                  </tr>))}</tbody>
              </table></div>
            </>
          )}
          {canImport && departments.length ? (
            <div style={{ display: "grid", gap: 8 }}>
              <strong>Nhập phiếu khoa gửi về</strong>
              <div className="tiny muted">Chọn một hoặc nhiều file cùng lúc. Phần mềm tự nhận khoa theo mã ở đầu phiếu và kiểm tra trước khi nhập.</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <input key={inputKey} type="file" accept=".xlsx" multiple disabled={busy} onChange={e => void checkFiles(e.target.files)} aria-label="Các file phiếu tự chấm" />
                {readyCount ? <button type="button" className="button primary small" disabled={busy} onClick={() => void importAll()}>{busy ? "Đang nhập..." : `Nhập ${readyCount} phiếu hợp lệ (${readyItems} tiêu chí)`}</button> : null}
                {checks.length && !busy ? <button type="button" className="button tertiary small" onClick={reset}>Chọn lại</button> : null}
              </div>
              {checks.length ? (
                <div className="table-wrap"><table>
                  <thead><tr><th>File</th><th>Khoa/phòng</th><th style={{ width: 200 }}>Kiểm tra</th></tr></thead>
                  <tbody>{checks.map(c => (
                    <tr key={c.key}>
                      <td>{c.file.name}</td>
                      <td>{c.department || "—"}</td>
                      <td>
                        {c.state === "checking" ? <span className="tiny muted">Đang kiểm tra...</span> : null}
                        {c.state === "ok" ? <span>Sẵn sàng: {c.summary?.filled} tiêu chí có kết quả, {c.summary?.blank} để trống</span> : null}
                        {c.state === "imported" ? <span className="status-badge success">{c.message}</span> : null}
                        {c.state === "error" ? <div><span className="status-badge danger">Chưa nhập được</span> <span className="tiny">{c.message}</span>
                          {c.rows?.length ? <ul className="tiny" style={{ margin: "4px 0 0", paddingLeft: 18 }}>{c.rows.slice(0, 10).map(r => <li key={r.rowNumber}>Dòng {r.rowNumber} ({r.code}): {r.errors.join(" ")}</li>)}{c.rows.length > 10 ? <li>… và {c.rows.length - 10} dòng lỗi khác.</li> : null}</ul> : null}</div> : null}
                      </td>
                    </tr>))}</tbody>
                </table></div>
              ) : null}
            </div>
          ) : !canImport && canManage ? <div className="scope-note">Chỉ nhập phiếu khi đợt đang ở giai đoạn tự đánh giá.</div> : null}
        </div>
      </details>
    </section>
  );
}
