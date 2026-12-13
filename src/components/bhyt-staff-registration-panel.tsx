"use client";
import { useEffect, useRef, useState } from "react";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { parseStaffRegistrationRows, type StaffRegistration } from "@/lib/bhyt-staff-registration";

// Danh sách nhân sự đăng ký KCB BHYT với BHXH (file Excel có cột MA_KHOA, MA_BHXH, MACCHN, THOIGIAN_NGAY, THOIGIAN_TUAN…).
// Chỉ gửi lên mã định danh nghề nghiệp; họ tên và cột cá nhân khác bị bỏ ngay ở trình duyệt.
export function BhytStaffRegistrationPanel() {
  const [info, setInfo] = useState<{ available: boolean; count: number } | null>(null);
  const [pending, setPending] = useState<StaffRegistration[] | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const reload = () => fetch("/api/bhyt-review/staff-registrations").then((r) => r.json()).then((j) => setInfo({ available: !!j.available, count: j.count ?? 0 })).catch(() => setInfo({ available: false, count: 0 }));
  useEffect(() => { void reload(); }, []);
  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    setMsg(null);
    try {
      const sheets = await readHisSheets(file);
      const all = sheets.map((s) => parseStaffRegistrationRows(s.rows));
      if (!all.some((p) => p.headerFound)) { setMsg({ tone: "error", text: "Không thấy cột MA_KHOA và MA_BHXH/MACCHN trong file. File PDF dạng ảnh cần nhập lại sang Excel." }); return; }
      const items = all.flatMap((p) => p.items);
      const skipped = all.flatMap((p) => p.skipped);
      setPending(items);
      setMsg({ tone: items.length ? "success" : "error", text: `Đọc ${items.length} dòng hợp lệ${skipped.length ? `, bỏ ${skipped.length} dòng (${skipped.slice(0, 3).map((s) => `dòng ${s.row}: ${s.reason}`).join("; ")}${skipped.length > 3 ? "…" : ""})` : ""}. Bấm Lưu để thay danh sách hiện tại.` });
    } catch (e) { setMsg({ tone: "error", text: e instanceof Error ? e.message : "Không đọc được file." }); }
    if (fileRef.current) fileRef.current.value = "";
  };
  const save = async () => {
    if (!pending?.length) return;
    setBusy(true); setMsg(null);
    const res = await fetch("/api/bhyt-review/staff-registrations", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: pending }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) { setPending(null); void reload(); }
    setMsg(res.ok ? { tone: "success", text: `Đã lưu ${j.count} dòng đăng ký.` } : { tone: "error", text: j.error ?? "Không lưu được." });
  };
  return (
    <div>
      <p className="subline">Danh sách nhân sự đã đăng ký KCB BHYT với cơ quan BHXH (mã khoa, mã BHXH/CCHN, khung giờ, thứ làm việc, hiệu lực). Dùng để kiểm tra người thực hiện có đăng ký đúng khoa và khung giờ không. Chưa nạp thì các quy tắc này được ghi là “chưa đánh giá được”, không phải đạt.</p>
      <p className="subline">{info === null ? "Đang tải…" : !info.available ? "Chức năng chưa được kích hoạt trên môi trường này." : `Hiện có ${info.count} dòng đăng ký.`}{pending ? ` Chờ lưu: ${pending.length} dòng.` : ""}</p>
      <div className="tc-actions">
        <input ref={fileRef} type="file" accept=".xlsx,.csv" aria-label="Nạp danh sách nhân sự đăng ký KCB BHYT" onChange={(e) => void loadFile(e.target.files?.[0])} />
        <button type="button" className="button primary" disabled={busy || !pending?.length} onClick={save}>Lưu danh sách</button>
      </div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
    </div>
  );
}
