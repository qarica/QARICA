"use client";
import { useEffect, useRef, useState } from "react";
import { VnDateInput } from "@/components/vn-date-input";
import { GRADES, REFERENCE_KINDS, REFERENCE_KIND_HELP, REFERENCE_KIND_LABEL, type ReferenceKind } from "@/lib/bhyt-reference-data";

type Preview = { kind: string; count: number; skipped: number; unique_codes?: number; duplicate_rows?: number; name_differs?: number; not_in_shared_codes?: number | null };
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
  const [validFrom, setValidFrom] = useState(""); const [validTo, setValidTo] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const load = () => fetch("/api/bhyt-review/reference").then((r) => r.json()).then((j) => { setCounts(j.counts ?? {}); setGrade(j.grade ?? ""); }).catch(() => undefined);
  useEffect(() => { load(); }, []);
  const send = async (commit: boolean) => {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chưa chọn file." }); return; }
    setBusy(true); setMsg(null);
    const fd = new FormData(); fd.set("kind", kind); fd.set("file", file); if (commit) fd.set("commit", "1"); if (kind === "EQUIP_REQUIRED") { if (validFrom) fd.set("valid_from", validFrom); if (validTo) fd.set("valid_to", validTo); }
    const res = await fetch("/api/bhyt-review/reference", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ tone: "error", text: j.error ?? "Không nhập được." }); return; }
    if (commit) { setPreview(null); if (fileRef.current) fileRef.current.value = ""; setMsg({ tone: "success", text: `Đã lưu ${j.count} dòng “${REFERENCE_KIND_LABEL[kind]}”.` }); load(); }
    else setPreview({ kind, count: j.count, skipped: j.skipped, unique_codes: j.unique_codes, duplicate_rows: j.duplicate_rows, name_differs: j.name_differs, not_in_shared_codes: j.not_in_shared_codes });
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
      <p className="subline">{REFERENCE_KIND_HELP[kind]}{kind === "DRUG_CATALOG" ? " Danh sách đã nạp và điều kiện thanh toán từng thuốc xem ở tab Danh mục thuốc." : ""}</p>
      {kind === "EQUIP_REQUIRED" ? (
        <div className="tc-actions">
          <label className="field">Hiệu lực từ <VnDateInput value={validFrom} onChange={(e) => { setValidFrom(e.target.value); setPreview(null); }} aria-label="Hiệu lực từ ngày" /></label>
          <label className="field">Hiệu lực đến <VnDateInput value={validTo} onChange={(e) => { setValidTo(e.target.value); setPreview(null); }} aria-label="Hiệu lực đến ngày" /></label>
        </div>
      ) : null}
      <input ref={fileRef} type="file" accept=".xlsx" aria-label="File dữ liệu tham chiếu" onChange={() => setPreview(null)} />
      <div className="tc-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={() => send(false)}>Xem trước</button>
        <button type="button" className="button primary" disabled={busy || !preview} onClick={() => send(true)}>Lưu (thay dữ liệu cũ)</button>
        {(counts[kind] ?? 0) > 0 ? <button type="button" className="button secondary" disabled={busy} onClick={() => remove(kind)}>Xóa loại này</button> : null}
      </div>
      {preview ? <p className="subline">Đọc được {preview.count} dòng hợp lệ, bỏ qua {preview.skipped} dòng thiếu dữ liệu. Bấm Lưu để áp dụng.</p> : null}
      {preview && preview.unique_codes !== undefined ? <p className="subline">Danh sách bắt buộc mã máy: {preview.unique_codes} mã duy nhất, {preview.duplicate_rows ?? 0} dòng trùng mã, {preview.name_differs ?? 0} dòng có tên TT23 khác tên phê duyệt{preview.not_in_shared_codes != null ? `, ${preview.not_in_shared_codes} mã chưa có trong bảng mã dùng chung` : ""}.</p> : null}
      {msg ? <p className={msg.tone === "error" ? "form-error" : "form-success"}>{msg.text}</p> : null}
    </div>
  );
}
