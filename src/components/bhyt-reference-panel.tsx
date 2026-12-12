"use client";
import { useEffect, useRef, useState } from "react";
import { GRADES, REFERENCE_KINDS, REFERENCE_KIND_HELP, REFERENCE_KIND_LABEL, type ReferenceKind } from "@/lib/bhyt-reference-data";

type Preview = { kind: string; count: number; skipped: number };
type DataKind = Exclude<ReferenceKind, "HOSPITAL_PROFILE">;
const DATA_KINDS = REFERENCE_KINDS.filter((k): k is DataKind => k !== "HOSPITAL_PROFILE");

// Dữ liệu tham chiếu của tổ chức (hạng bệnh viện, danh mục thuốc/VTYT, thiết bị, xuất nhập tồn phim, nhân viên làm nơi khác). Nhóm quy tắc nào chưa có dữ liệu thì tự bỏ qua.
export function BhytReferencePanel() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [grade, setGrade] = useState("");
  const [kind, setKind] = useState<DataKind>("DRUG_CATALOG");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const load = () => fetch("/api/bhyt-review/reference").then((r) => r.json()).then((j) => { setCounts(j.counts ?? {}); setGrade(j.grade ?? ""); }).catch(() => undefined);
  useEffect(() => { load(); }, []);
  const send = async (commit: boolean) => {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chưa chọn file." }); return; }
    setBusy(true); setMsg(null);
    const fd = new FormData(); fd.set("kind", kind); fd.set("file", file); if (commit) fd.set("commit", "1");
    const res = await fetch("/api/bhyt-review/reference", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ tone: "error", text: j.error ?? "Không nhập được." }); return; }
    if (commit) { setPreview(null); if (fileRef.current) fileRef.current.value = ""; setMsg({ tone: "success", text: `Đã lưu ${j.count} dòng “${REFERENCE_KIND_LABEL[kind]}”.` }); load(); }
    else setPreview({ kind, count: j.count, skipped: j.skipped });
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
      <input ref={fileRef} type="file" accept=".xlsx" aria-label="File dữ liệu tham chiếu" onChange={() => setPreview(null)} />
      <div className="tc-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={() => send(false)}>Xem trước</button>
        <button type="button" className="button primary" disabled={busy || !preview} onClick={() => send(true)}>Lưu (thay dữ liệu cũ)</button>
        {(counts[kind] ?? 0) > 0 ? <button type="button" className="button secondary" disabled={busy} onClick={() => remove(kind)}>Xóa loại này</button> : null}
      </div>
      {preview ? <p className="subline">Đọc được {preview.count} dòng hợp lệ, bỏ qua {preview.skipped} dòng thiếu dữ liệu. Bấm Lưu để áp dụng.</p> : null}
      {msg ? <p className={msg.tone === "error" ? "form-error" : "form-success"}>{msg.text}</p> : null}
    </div>
  );
}
