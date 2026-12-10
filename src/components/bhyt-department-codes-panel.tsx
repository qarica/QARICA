"use client";
import { useEffect, useState } from "react";

type Row = { his_code: string; department_id: string };

// Cấu hình mã khoa trong file HIS/XML (MA_KHOA, ví dụ K03) → khoa của bệnh viện. Dùng khi nhập file để gắn khoa cho từng ca.
export function BhytDepartmentCodesPanel({ departments }: { departments: { id: string; name: string }[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/bhyt-review/department-codes").then((r) => r.json()).then((j) => { if (alive) setRows(j.items ?? []); }).catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, []);
  const save = async () => {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/bhyt-review/department-codes", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: rows ?? [] }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? { tone: "success", text: `Đã lưu ${j.count} mã khoa.` } : { tone: "error", text: j.error ?? "Không lưu được." });
  };
  if (rows === null) return <p className="subline">Đang tải...</p>;
  return (
    <div>
      <p className="subline">Trong file HIS/XML, khoa thường là mã (cột MA_KHOA, ví dụ K03). Khai mã tương ứng với khoa của bệnh viện để hệ thống gắn đúng khoa khi nhập file. Mã chưa khai sẽ để “Chưa gắn khoa”.</p>
      <div className="table-wrap"><table>
        <thead><tr><th>Mã trong file</th><th>Khoa</th><th></th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td><input value={r.his_code} aria-label="Mã khoa trong file" placeholder="K03" onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, his_code: e.target.value } : x)))} /></td>
              <td><select value={r.department_id} aria-label="Khoa" onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, department_id: e.target.value } : x)))}><option value="">Chọn khoa…</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></td>
              <td><button type="button" className="button small secondary" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Xóa</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="tc-actions">
        <button type="button" className="button secondary" onClick={() => setRows([...rows, { his_code: "", department_id: "" }])}>Thêm mã khoa</button>
        <button type="button" className="button primary" disabled={busy} onClick={save}>Lưu mã khoa</button>
      </div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
    </div>
  );
}
