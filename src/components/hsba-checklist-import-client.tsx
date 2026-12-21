"use client";

import { useState } from "react";
import type { InternalAuditType } from "@/lib/internal-audit-types";
import type { ChecklistTemplateSummary } from "@/lib/hsba-checklist-template-types";
import { IMPORT_HEADERS, parseChecklistWorkbook, type ImportCriterion } from "@/lib/hsba-checklist-import";
import { downloadXlsx } from "@/lib/xlsx-browser";

export function HsbaChecklistImportClient({ auditType, templates, onImported }: { auditType: InternalAuditType; templates: ChecklistTemplateSummary[]; onImported: (id: string) => Promise<void> }) {
  const [target, setTarget] = useState("");
  const [name, setName] = useState("");
  const [filename, setFilename] = useState("");
  const [rows, setRows] = useState<ImportCriterion[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const eligible = templates.filter(t => t.is_active && !t.published_version && t.draft_version?.item_count === 0);
  async function read(file: File | undefined) {
    setRows([]); setFilename(""); setWarnings([]); setAck(false); setError(""); setMsg("");
    if (!file) return;
    setBusy(true);
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx") || file.size > 5_000_000) throw new Error("Chọn file .xlsx tối đa 5 MB.");
      const { default: readExcel } = await import("read-excel-file/browser");
      const sheets = await readExcel(file);
      const parsed = parseChecklistWorkbook(sheets);
      setRows(parsed.rows); setWarnings(parsed.warnings); setFilename(file.name);
      if (parsed.title && !target) setName(parsed.title.slice(0,200));
    } catch (e) { setError(e instanceof Error ? e.message : "Không đọc được Excel."); }
    finally { setBusy(false); }
  }
  async function submit() {
    setBusy(true); setError(""); setMsg("");
    try {
      const res = await fetch("/api/hsba-audit/checklist-templates/import", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({audit_type:auditType, template_id:target||null, name:name.trim(), criteria:rows})
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Không import được bảng kiểm.");
      setRows([]); setFilename(""); setName(""); setTarget("");
      setMsg(`Đã import ${json.item_count} tiêu chí vào bản Nháp. Vui lòng rà soát và phát hành khi đủ điều kiện.`);
      await onImported(json.id);
    } catch(e) { setError(e instanceof Error ? e.message : "Có lỗi xảy ra."); }
    finally { setBusy(false); }
  }
  return <section className="hsba-import-form">
    <p className="muted">Một file .xlsx tương ứng một bảng kiểm (hỗ trợ biểu mẫu QTKT gốc nhiều sheet và mẫu 3 cột), tối đa 500 tiêu chí. Chỉ nhập bản nháp, không ghi đè mẫu đã có tiêu chí hoặc đã phát hành. Không nhập thông tin người bệnh.</p>
    <button type="button" className="button secondary small hsba-excel-label" onClick={() => void downloadXlsx("Mau_import_bang_kiem", [IMPORT_HEADERS], "Bảng kiểm").catch(e => setError(String(e)))}>Tải Excel mẫu</button>
    <label>Mẫu đích<select value={target} disabled={busy} onChange={e=>setTarget(e.target.value)}><option value="">Tạo mẫu mới</option>{eligible.map(t=><option key={t.id} value={t.id}>{t.name} (Nháp trống)</option>)}</select></label>
    {!target && <label>Tên mẫu mới<input value={name} maxLength={200} disabled={busy} onChange={e=>setName(e.target.value)}/></label>}
    <label>File Excel<input type="file" accept=".xlsx" disabled={busy} onChange={e=>{void read(e.target.files?.[0]); e.target.value="";}}/></label>
    {error && <div className="alert error" role="alert">{error}</div>}
    {msg && <div className="alert success" role="status">{msg}</div>}
    {rows.length>0 && <>
      {warnings.length > 0 && <div className="alert" role="status"><strong>Lưu ý dữ liệu nguồn</strong><ul>{warnings.map((w,i)=><li key={i}>{w}</li>)}</ul><label className="inline-check hsba-inline-check"><input type="checkbox" disabled={busy} checked={ack} onChange={e=>setAck(e.target.checked)}/> Đã đối chiếu các cảnh báo với file gốc</label></div>}
      <strong>{filename} · Xem trước: {new Set(rows.map(r=>r.group)).size} nhóm · {rows.length} tiêu chí</strong>
      <div className="table-wrap" style={{maxHeight:360,overflow:"auto"}}><table><thead><tr><th>STT</th><th>Nhóm</th><th>Nội dung tiêu chí</th><th>Phân loại phụ</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td>{i+1}</td><td>{r.group}</td><td>{r.content}</td><td>{r.category}</td></tr>)}</tbody></table></div>
      <button type="button" className="button primary" disabled={busy||(warnings.length>0&&!ack)||(!target&&!name.trim())||(!!target&&!eligible.some(t=>t.id===target))} onClick={()=>void submit()}>{busy?"Đang import…":"Xác nhận import vào bản nháp"}</button>
    </>}
  </section>;
}
