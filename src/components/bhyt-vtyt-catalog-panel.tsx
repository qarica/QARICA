"use client";
import { useEffect, useRef, useState } from "react";

type Stats = { valid: number; duplicate_key: number; bad_format: number; bad_dates: number; expired: number; active: number; upcoming: number; unknown: number; blank: number; distinct_codes: number; multi_stage_codes: number };
type Facilities = { dominant: string | null; normalized: { from: string; to: string; rows: number }[]; codes: { code: string; rows: number }[] };
type Preview = { count: number; stats: Stats; facilities: Facilities };

// Danh mục VTYT trúng thầu của tổ chức (bảng bhyt_vtyt_catalog): nhập file Excel có xem trước, tra cứu ở "Tra cứu nhanh" và chi tiết ca.
export function BhytVtytCatalogPanel() {
  const [counts, setCounts] = useState<{ total: number; active: number; expired: number } | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [facility, setFacility] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const load = () => fetch("/api/bhyt-review/vtyt-catalog").then((r) => r.json()).then((j) => { if (j.ok) setCounts({ total: j.total, active: j.active, expired: j.expired }); }).catch(() => undefined);
  useEffect(() => { load(); }, []);
  const send = async (commit: boolean) => {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chưa chọn file." }); return; }
    setBusy(true); setMsg(null);
    const fd = new FormData(); fd.set("file", file); if (commit) fd.set("commit", "1"); if (facility.trim()) fd.set("facility_code", facility.trim());
    const res = await fetch("/api/bhyt-review/vtyt-catalog", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ tone: "error", text: j.error ?? "Không nhập được." }); return; }
    if (commit) { setPreview(null); if (fileRef.current) fileRef.current.value = ""; setMsg({ tone: "success", text: `Đã lưu ${j.count} dòng danh mục VTYT thầu.` }); load(); }
    else setPreview({ count: j.count, stats: j.stats, facilities: j.facilities });
  };
  const remove = async () => {
    if (!window.confirm("Xóa toàn bộ danh mục VTYT trúng thầu của tổ chức?")) return;
    const res = await fetch("/api/bhyt-review/vtyt-catalog", { method: "DELETE" });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? { tone: "success", text: `Đã xóa ${j.removed} dòng.` } : { tone: "error", text: j.error ?? "Không xóa được." });
    load();
  };
  const s = preview?.stats;
  return (
    <div>
      <p className="subline">Cột: MA_VAT_TU, TEN_VAT_TU, MA_HIEU, DON_GIA (giá thầu), DON_GIA_BH, TYLE_TT_BH, NHA_THAU, TT_THAU, TU_NGAY, DEN_NGAY, MA_CSKCB, DVKT, Quy định thanh toán… Mỗi dòng là một giai đoạn thầu nên một mã có thể có nhiều dòng; dòng đã hết hạn vẫn được lưu để tra cứu hồ sơ cũ. Chỉ để tra cứu và nhắc rà soát, chưa tự động kết luận sai sót.</p>
      <p className="subline">Hiện có {counts ? `${counts.total} dòng (còn hiệu lực ${counts.active}, đã hết hạn ${counts.expired})` : "…"}. Lưu file mới sẽ thay các dòng cùng mã cơ sở KCB; mã cơ sở khác giữ nguyên.</p>
      <label className="field">Mã cơ sở KCB chung (tùy chọn)<input value={facility} onChange={(e) => { setFacility(e.target.value); setPreview(null); }} placeholder="Để trống = giữ mã của từng dòng trong file" aria-label="Mã cơ sở KCB chung" /></label>
      <input ref={fileRef} type="file" accept=".xlsx" aria-label="File danh mục VTYT trúng thầu" onChange={() => setPreview(null)} />
      <div className="actions-row">
        <button type="button" className="btn" disabled={busy} onClick={() => send(false)}>Xem trước</button>
        <button type="button" className="btn primary" disabled={busy || !preview} onClick={() => send(true)}>Lưu danh mục</button>
        {(counts?.total ?? 0) > 0 ? <button type="button" className="btn" disabled={busy} onClick={remove}>Xóa danh mục</button> : null}
      </div>
      {preview && s ? (
        <div className="subline">
          <p><strong>Xem trước (chưa ghi gì):</strong> {s.valid} dòng hợp lệ · {s.duplicate_key} dòng trùng khóa (bỏ) · {s.bad_dates + s.bad_format} dòng lỗi ngày/định dạng (bỏ) · {s.expired} dòng đã hết hạn thầu (vẫn lưu).</p>
          <p>{s.distinct_codes} mã vật tư · còn hiệu lực {s.active}{s.upcoming ? ` · chưa đến hạn ${s.upcoming}` : ""}{s.unknown ? ` · chưa rõ hiệu lực ${s.unknown}` : ""}{s.multi_stage_codes ? ` · ${s.multi_stage_codes} mã có nhiều giai đoạn thầu` : ""}{s.blank ? ` · bỏ ${s.blank} dòng trống` : ""}.</p>
          {preview.facilities.normalized.length ? <p className="text-danger">Mã cơ sở KCB lệch một ký tự so với mã chiếm đa số ({preview.facilities.dominant}) được chuẩn hóa khi lưu: {preview.facilities.normalized.map((n) => `${n.from} → ${n.to} (${n.rows} dòng)`).join(", ")}. Mã gốc vẫn được ghi lại để đối chiếu.</p> : null}
          {preview.facilities.codes.length > 1 && !preview.facilities.normalized.length ? <p className="text-danger">File có {preview.facilities.codes.length} mã cơ sở KCB: {preview.facilities.codes.map((f) => `${f.code} (${f.rows} dòng)`).join(", ")}. Nếu có mã gõ sai, nhập mã đúng vào ô “Mã cơ sở KCB chung” rồi xem trước lại.</p> : null}
        </div>
      ) : null}
      {msg ? <p className={msg.tone === "error" ? "form-error" : "form-success"}>{msg.text}</p> : null}
    </div>
  );
}
