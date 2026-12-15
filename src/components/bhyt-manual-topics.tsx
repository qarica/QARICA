"use client";
import { useState } from "react";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { reviewSheets } from "@/lib/bhyt-manual-topics";

export function ManualTopics({selected}: {selected: () => File | undefined}) {
  const [result,setResult] = useState<ReturnType<typeof reviewSheets> | null>(null);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  async function review() {
    const file = selected();
    setResult(null);
    if (!file) { setMessage("Chọn file dòng chi phí ở trên."); return; }
    setBusy(true); setMessage("Đang lọc trên thiết bị…");
    try {
      const data = reviewSheets(await readHisSheets(file));
      setResult(data);
      setMessage("Đã đọc " + data.parsed + " dòng. Bỏ qua " + data.ignored + " trang khác mẫu, " + data.skipped +
        " dòng thiếu dữ liệu và " + data.mixed + " mã ca lẫn người bệnh.");
    } catch { setMessage("Không đọc được file. Kiểm tra định dạng và tiêu đề."); }
    finally { setBusy(false); }
  }
  return <details style={{marginBlock:12}}>
    <summary style={{cursor:"pointer"}}>Lọc hồ sơ cần đối chiếu · 26 chuyên đề</summary>
    <p className="subline">Dùng một file của cùng đơn vị và kỳ dữ liệu. Bộ lọc dựa vào tên, mã và thời gian trên dòng chi phí, có thể bỏ sót khi thiếu cột hoặc dùng tên khác. Không ghi vào sổ và không tính tiền giảm trừ.</p>
    <button type="button" className="button secondary" onClick={review} disabled={busy}>Lọc trên thiết bị</button>
    <p role="status">{message}</p>
    {result && (result.stats.length ? <>
      <p>Dòng ví dụ có dạng trang.dòng, tối đa 5 vị trí mỗi mục. Một dòng có thể thuộc nhiều mục.</p>
      <div style={{overflowX:"auto"}}><table style={{width:"100%",textAlign:"left"}}>
        <thead><tr><th>Chuyên đề</th><th>Số dòng</th><th>Vị trí</th><th>Cần xác minh</th></tr></thead>
        <tbody>{result.stats.map(t => <tr key={t.id}><th scope="row">{t.id} · {t.title}</th><td>{t.count}</td><td>{t.examples.join(", ") || "—"}</td><td>{t.proof}</td></tr>)}</tbody>
      </table></div></> : <p>Chưa có dòng khớp bộ lọc. Chưa thể kết luận hồ sơ hợp lệ.</p>)}
  </details>;
}
