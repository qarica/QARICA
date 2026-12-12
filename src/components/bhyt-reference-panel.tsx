"use client";
import { useEffect, useRef, useState } from "react";
import { GRADES, REFERENCE_KINDS, REFERENCE_KIND_HELP, REFERENCE_KIND_LABEL, type ReferenceKind } from "@/lib/bhyt-reference-data";

type TenderStats = { total: number; active: number; expired: number; upcoming: number; unknown: number; distinct_codes: number; duplicate_codes: number; duplicate_rows: number; blank_rows: number; bad_dates: number };
type Preview = { kind: string; count: number; skipped: number; tender?: TenderStats; facilities?: { code: string; rows: number }[] };
type DataKind = Exclude<ReferenceKind, "HOSPITAL_PROFILE">;
const DATA_KINDS = REFERENCE_KINDS.filter((k): k is DataKind => k !== "HOSPITAL_PROFILE");

// Dữ liệu tham chiếu của tổ chức (hạng bệnh viện, danh mục thuốc/VTYT, thiết bị, xuất nhập tồn phim, nhân viên làm nơi khác). Nhóm quy tắc nào chưa có dữ liệu thì tự bỏ qua.
export function BhytReferencePanel() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [grade, setGrade] = useState("");
  const [kind, setKind] = useState<DataKind>("DRUG_CATALOG");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [facility, setFacility] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const load = () => fetch("/api/bhyt-review/reference").then((r) => r.json()).then((j) => { setCounts(j.counts ?? {}); setGrade(j.grade ?? ""); }).catch(() => undefined);
  useEffect(() => { load(); }, []);
  const send = async (commit: boolean) => {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chưa chọn file." }); return; }
    setBusy(true); setMsg(null);
    const fd = new FormData(); fd.set("kind", kind); fd.set("file", file); if (commit) fd.set("commit", "1"); if (kind === "VTYT_TENDER" && facility.trim()) fd.set("facility_code", facility.trim());
    const res = await fetch("/api/bhyt-review/reference", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ tone: "error", text: j.error ?? "Không nhập được." }); return; }
    if (commit) { setPreview(null); if (fileRef.current) fileRef.current.value = ""; setMsg({ tone: "success", text: `Đã lưu ${j.count} dòng “${REFERENCE_KIND_LABEL[kind]}”.` }); load(); }
    else setPreview({ kind, count: j.count, skipped: j.skipped, tender: j.tender, facilities: j.facilities });
  };
  const saveGrade = async (g: string) => {
    setGrade(g);
    const res = await fetch("/api/bhyt-review/reference", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ grade: g }) });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? { tone: "success", text: "Đã lưu hạng bệnh viện." } : { tone: "error", text: j.error ?? "Không lưu được." });
  };
  const remove = async (k: DataKind) => {
    if (!window.confirm(`Xóa toàn bộ “${REFERENCE_KIND_LABEL[k]}”?`)) return;
    const res = await fetch(`/api/bhyt-review/reference?kind=${k}`, { method: "DELETE" });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? { tone: "success", text: `Đã xóa ${j.removed} dòng.` } : { tone: "error", text: j.error ?? "Không xóa được." });
    load();
  };
  return (
    <div>
      <p className="subline">Chỉ cần khi muốn bật các quy tắc đối chiếu danh mục/thiết bị/nhân sự/phim. Chưa nhập thì các quy tắc đó tự bỏ qua.</p>
      <label className="field">Hạng bệnh viện</label>
      <select value={grade} onChange={(e) => saveGrade(e.target.value)} aria-label="Hạng bệnh viện" className="tc-select">
        <option value="">Chưa chọn</option>
        {GRADES.map((g) => <option key={g} value={g}>{g === "DB" ? "Đặc biệt" : `Hạng ${g}`}</option>)}
      </select>
      <label className="field">Loại dữ liệu</label>
      <select value={kind} onChange={(e) => { setKind(e.target.value as DataKind); setPreview(null); }} aria-label="Loại dữ liệu tham chiếu" className="tc-select">
        {DATA_KINDS.map((k) => <option key={k} value={k}>{REFERENCE_KIND_LABEL[k]} ({counts[k] ?? 0} dòng)</option>)}
      </select>
      <p className="subline">{REFERENCE_KIND_HELP[kind]}</p>
      {kind === "VTYT_TENDER" ? <label className="field">Mã cơ sở KCB chung (tùy chọn)<input value={facility} onChange={(e) => { setFacility(e.target.value); setPreview(null); }} placeholder="Để trống = giữ mã của từng dòng trong file" aria-label="Mã cơ sở KCB chung" /></label> : null}
      <input ref={fileRef} type="file" accept=".xlsx" aria-label="File dữ liệu tham chiếu" onChange={() => setPreview(null)} />
      <div className="actions-row">
        <button type="button" className="btn" disabled={busy} onClick={() => send(false)}>Xem trước</button>
        <button type="button" className="btn primary" disabled={busy || !preview} onClick={() => send(true)}>Lưu (thay dữ liệu cũ)</button>
        {(counts[kind] ?? 0) > 0 ? <button type="button" className="btn" disabled={busy} onClick={() => remove(kind)}>Xóa loại này</button> : null}
      </div>
      {preview ? <p className="subline">Đọc được {preview.count} dòng hợp lệ, bỏ qua {preview.skipped} dòng thiếu dữ liệu. Bấm Lưu để áp dụng.</p> : null}
      {preview?.tender ? (
        <div className="subline">
          <p>{preview.tender.distinct_codes} mã vật tư · còn hiệu lực {preview.tender.active} · đã hết hạn {preview.tender.expired}{preview.tender.upcoming ? ` · chưa đến hạn ${preview.tender.upcoming}` : ""}{preview.tender.unknown ? ` · chưa rõ hiệu lực ${preview.tender.unknown}` : ""}. Dòng hết hạn vẫn được lưu để tra cứu lịch sử.</p>
          {preview.tender.duplicate_codes ? <p>{preview.tender.duplicate_codes} mã xuất hiện ở nhiều dòng ({preview.tender.duplicate_rows} dòng): nhiều giai đoạn thầu hoặc nhà thầu, được lưu thành các dòng riêng.</p> : null}
          {preview.tender.blank_rows ? <p>Đã bỏ {preview.tender.blank_rows} dòng trống (chỉ có số thứ tự hoặc công thức).</p> : null}
          {preview.tender.bad_dates ? <p className="text-danger">{preview.tender.bad_dates} dòng có ngày bắt đầu/kết thúc không đọc được — kiểm tra lại file.</p> : null}
          {preview.facilities && preview.facilities.length > 1 ? <p className="text-danger">Có {preview.facilities.length} mã cơ sở KCB khác nhau trong file: {preview.facilities.map((f) => `${f.code} (${f.rows} dòng)`).join(", ")}. Nếu có mã gõ sai, nhập mã đúng vào ô “Mã cơ sở KCB chung” rồi xem trước lại.</p> : null}
        </div>
      ) : null}
      {msg ? <p className={msg.tone === "error" ? "form-error" : "form-success"}>{msg.text}</p> : null}
    </div>
  );
}
