"use client";
import { useEffect, useRef, useState } from "react";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { parseFacilityDepartments, suggestDepartment } from "@/lib/bhyt-department-codes";

type Row = { his_code: string; department_id: string | null; his_name?: string | null; kind?: string; exam_tables?: number | null; beds_approved?: number | null; beds_actual?: number | null; beds_hstc?: number | null; beds_hscc?: number | null; effective_from?: string | null; effective_to?: string | null; facility_code?: string | null };

// Cấu hình mã khoa trong file HIS/XML (MA_KHOA, ví dụ K03) → khoa của bệnh viện. Dùng khi nhập file để gắn khoa cho từng ca.
export function BhytDepartmentCodesPanel({ departments }: { departments: { id: string; name: string }[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    setMsg(null);
    try {
      const sheets = await readHisSheets(file);
      const parsed = sheets.flatMap((s) => parseFacilityDepartments(s.rows));
      if (!parsed.length) { setMsg({ tone: "error", text: "Không thấy cột MA_KHOA trong file. Dùng file Mẫu 01 (MA_KHOA, TEN_KHOA, GIUONG_PD…)." }); return; }
      const old = new Map((rows ?? []).map((r) => [r.his_code.toLowerCase(), r]));
      const merged: Row[] = parsed.map((p) => ({ ...p, department_id: old.get(p.his_code.toLowerCase())?.department_id ?? suggestDepartment(p.his_name, departments) }));
      const keep = (rows ?? []).filter((r) => !parsed.some((p) => p.his_code.toLowerCase() === r.his_code.toLowerCase()));
      setRows([...merged, ...keep]);
      setMsg({ tone: "success", text: `Đọc ${parsed.length} khoa/chuyên khoa từ file. Kiểm tra cột “Khoa” (ô trống = chưa khớp tên) rồi bấm Lưu.` });
    } catch (e) { setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không đọc được file." }); }
    if (fileRef.current) fileRef.current.value = "";
  };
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
      <p className="subline">Trong file HIS/XML, khoa thường là mã (cột MA_KHOA, ví dụ K03). Khai mã tương ứng với khoa của bệnh viện để hệ thống gắn đúng khoa khi nhập file. Có thể nạp file Mẫu 01 (hồ sơ cơ sở gửi BHXH: MA_KHOA, TEN_KHOA, số giường, bàn khám) để lấy cả danh mục và số giường. Mã chưa khai sẽ để “Chưa gắn khoa”.</p>
      <div className="table-wrap"><table>
        <thead><tr><th>Mã trong file</th><th>Tên trong file</th><th>Khoa của bệnh viện</th><th>Giường PD / TK</th><th>HSTC / HSCC</th><th>Bàn khám</th><th></th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td><input value={r.his_code} aria-label="Mã khoa trong file" placeholder="K03" onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, his_code: e.target.value } : x)))} /></td>
              <td>{r.his_name ?? ""}</td>
              <td><select value={r.department_id ?? ""} aria-label="Khoa" onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, department_id: e.target.value || null } : x)))}><option value="">Chọn khoa…</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></td>
              <td>{r.beds_approved ?? "—"} / {r.beds_actual ?? "—"}</td>
              <td>{r.beds_hstc ?? "—"} / {r.beds_hscc ?? "—"}</td>
              <td>{r.exam_tables ?? "—"}</td>
              <td><button type="button" className="button small secondary" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Xóa</button></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="tc-actions">
        <input ref={fileRef} type="file" accept=".xlsx,.csv" aria-label="Nạp file Mẫu 01" onChange={(e) => void loadFile(e.target.files?.[0])} />
        <button type="button" className="button secondary" onClick={() => setRows([...rows, { his_code: "", department_id: null }])}>Thêm mã khoa</button>
        <button type="button" className="button primary" disabled={busy} onClick={save}>Lưu mã khoa</button>
      </div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
    </div>
  );
}
