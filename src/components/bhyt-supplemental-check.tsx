"use client";
import { useState } from "react";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { inspectSheet, sheetTable, supplemental } from "@/lib/bhyt-supplemental";

type Result = { sheet: number; report: ReturnType<typeof inspectSheet> };
export function SupplementalCheck({ selected }: { selected: () => File | undefined }) {
  const [id, setId] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function inspect() {
    const file = selected();
    setResults([]);
    if (!file) { setMessage("Chọn file ở trên trước khi kiểm tra."); return; }
    setBusy(true);
    setMessage("Đang đọc trên thiết bị…");
    try {
      const sheets = await readHisSheets(file);
      const reports = sheets.map(({ sheet, rows }, i) => {
        const table = id || sheetTable(sheet);
        return { sheet: i + 1, report: table ? inspectSheet(table, rows) : null };
      });
      setResults(reports);
      setMessage("Đã nhận diện " + reports.filter(r => r.report).length + "/" + sheets.length + " trang dữ liệu. Cột thiếu hoặc ô trống chưa đủ để kết luận vi phạm.");
    } catch {
      setMessage("Không đọc được dữ liệu. Kiểm tra lại định dạng XLSX, CSV, TSV hoặc TXT.");
    } finally { setBusy(false); }
  }
  return <details style={{ marginBlock: 12 }}>
    <summary style={{ cursor: "pointer" }}>Kiểm tra 128 trường bổ sung trên thiết bị</summary>
    <p className="subline">Dùng file đã chọn ở trên. Chức năng này chỉ đọc tại trình duyệt, không gửi dữ liệu hay ghi vào sổ. Tự nhận diện theo tên trang hoặc tên file như XML1, XML13, Bảng 4. Nếu tên khác, chọn bảng để kiểm tra các trang theo cùng mẫu.</p>
    <div className="tc-actions">
      <select aria-label="Mẫu bảng XML" value={id} disabled={busy} onChange={e => { setId(e.target.value); setResults([]); setMessage(""); }}>
        <option value="">Tự nhận diện từng trang</option>
        {Object.keys(supplemental).map(k => <option key={k} value={k}>{k} ({supplemental[k].length} trường)</option>)}
      </select>
      <button type="button" className="button secondary" onClick={inspect} disabled={busy}>Kiểm tra trên thiết bị</button>
    </div>
    <p role="status" className="tiny">{message}</p>
    {results.map(({ sheet, report }) => !report
      ? <p key={sheet}>Trang {sheet} chưa nhận diện được. Chọn mẫu bảng và kiểm tra tiêu đề trong 30 dòng đầu.</p>
      : <details key={sheet} open={results.length === 1}>
        <summary>Trang {sheet} · {report.id} · {report.count} dòng · {report.fields.filter(f => f.index >= 0 && !f.duplicate).length}/{report.fields.length} cột khớp duy nhất</summary>
        {report.reversed.count > 0 && <p role="status" className="alert warning">
          Có {report.reversed.count} dòng có ngày kết thúc trước ngày bắt đầu. Kiểm tra dòng {report.reversed.examples.join(", ")}.
        </p>}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", textAlign: "left" }}>
            <thead><tr>{["Trường", "Đọc được", "Trống", "Quá dài", "Sai kiểu số", "Sai ngày giờ", "Dòng lỗi (tối đa 5)"].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{report.fields.map(f => <tr key={f.key}><th scope="row">{f.key}</th>
              {f.index < 0 || f.duplicate ? <td colSpan={6}>{f.duplicate ? "Trùng tiêu đề, chưa đọc" : "Thiếu cột"}</td>
                : <><td>{f.ok}</td><td>{f.blank}</td><td>{f.length}</td><td>{f.number}</td><td>{f.date}</td><td>{f.examples.join(", ") || "—"}</td></>}
            </tr>)}</tbody>
          </table>
        </div>
      </details>)}
  </details>;
}
