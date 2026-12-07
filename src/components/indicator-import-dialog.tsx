"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icon";

type Row = { rowNumber: number; code: string; errors: string[] };
type Summary = { total: number; valid: number; invalid: number };

// Nhập số liệu chỉ số hàng loạt: tải mẫu (các kỳ đo đang mở) → điền → "Xem trước" (KHÔNG ghi) → xác nhận lưu nháp.
export function IndicatorImportButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function reset() { setFile(null); setRows(null); setSummary(null); setError(""); setDone(""); }
  function close() { if (busy) return; setOpen(false); reset(); }

  async function send(mode: "preview" | "commit") {
    if (!file) return setError("Vui lòng chọn file Excel (.xlsx) hoặc CSV.");
    setBusy(true); setError("");
    try {
      const form = new FormData();
      form.set("file", file); form.set("mode", mode);
      const res = await fetch("/api/indicators/measurements/import", { method: "POST", body: form });
      const json = await res.json().catch(() => ({}));
      if (json.rows) { setRows(json.rows); setSummary(json.summary); }
      if (!res.ok) throw new Error(json.error || "Không xử lý được file.");
      if (mode === "commit") { setDone(`Đã lưu nháp ${json.imported} kỳ đo${json.summary.invalid ? `, ${json.summary.invalid} dòng lỗi chưa lưu` : ""}. Mở từng kỳ đo để kiểm tra rồi bấm Gửi.`); router.refresh(); }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally { setBusy(false); }
  }

  const bad = (rows ?? []).filter((r) => r.errors.length);
  return <>
    <button type="button" className="button secondary" onClick={() => setOpen(true)}><Icon name="file-input" size={16} /> Nhập số liệu từ Excel</button>
    {open ? <div className="modal-backdrop"><div className="modal-card xl" role="dialog" aria-label="Nhập số liệu chỉ số từ Excel">
      <div className="modal-head"><div><div className="eyebrow">CHỈ SỐ CHẤT LƯỢNG</div><h2>Nhập số liệu từ Excel / CSV</h2></div><button type="button" className="icon-button" onClick={close} aria-label="Đóng"><Icon name="x" /></button></div>
      <div className="modal-body form-stack">
        {error ? <div className="alert error">{error}</div> : null}
        {done ? <div className="alert success">{done}</div> : null}
        <p className="muted tiny">Tải file mẫu (mỗi dòng là một kỳ đo đang mở), điền <strong>Tử số + Mẫu số</strong> hoặc <strong>Giá trị đo</strong>, rồi tải lên. Hệ thống kiểm tra từng dòng trước; chỉ lưu <strong>nháp</strong>, không tự gửi hay xác minh.</p>
        <div className="ls-import-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <a className="button secondary small" href="/api/indicators/measurements/import" download><Icon name="download" size={15} /> Tải file mẫu</a>
          <input type="file" accept=".xlsx,.csv" aria-label="Chọn file số liệu" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRows(null); setSummary(null); setError(""); setDone(""); }} />
          <button type="button" className="button primary small" disabled={busy || !file} onClick={() => void send("preview")}>{busy ? "Đang xử lý..." : "Xem trước"}</button>
        </div>
        {summary && !done ? <div className="alert success">Tìm thấy {summary.total} dòng: <strong>{summary.valid} hợp lệ</strong>{summary.invalid ? `, ${summary.invalid} dòng lỗi (sẽ bị bỏ qua)` : ""}.</div> : null}
        {bad.length ? <div className="table-wrap"><table><thead><tr><th>Dòng</th><th>Mã kỳ đo</th><th>Lỗi</th></tr></thead><tbody>{bad.slice(0, 100).map((r) => <tr key={r.rowNumber}><td>{r.rowNumber}</td><td>{r.code || "-"}</td><td className="text-danger">{r.errors.join("; ")}</td></tr>)}</tbody></table></div> : null}
      </div>
      <div className="modal-footer">
        <button type="button" className="button secondary" onClick={close} disabled={busy}>Đóng</button>
        <button type="button" className="button primary" disabled={busy || !summary || summary.valid === 0 || !!done} onClick={() => void send("commit")}><Icon name="save" size={17} /> Lưu nháp {summary?.valid ?? 0} kỳ đo hợp lệ</button>
      </div>
    </div></div> : null}
  </>;
}
