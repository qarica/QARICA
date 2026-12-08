"use client";
import { useCallback, useEffect, useState } from "react";

type Source = { key: string; label: string; description: string; kind: "rate" | "count" };
type Row = { id: string; code: string; name: string; department: string; calculation_type: string | null; unit: string | null; frequency: string; status: string; source_key: string | null };
type Item = { code: string; period: string; status: "computed" | "skipped" | "error"; detail: string };
const compatible = (s: Source, calc: string | null) => { const t = String(calc || "").toUpperCase(); return ["PERCENTAGE", "RATIO", "RATE"].includes(t) ? s.kind === "rate" : ["COUNT", "RAW"].includes(t) ? s.kind === "count" : false; };
const STATUS_LABEL: Record<Item["status"], string> = { computed: "Đã điền nháp", skipped: "Bỏ qua", error: "Lỗi" };

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}

export function IndicatorAutoClient({ canManage, canEnter }: { canManage: boolean; canEnter: boolean }) {
  const [year, setYear] = useState<number | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { const j = await call("/api/indicators/auto-bindings", "GET"); setYear(j.work_year); setSources(j.sources); setRows(j.assignments); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function bind(row: Row, key: string) {
    setBusy(true); setMsg(null);
    try { await call("/api/indicators/auto-bindings", "PUT", { assignment_id: row.id, source_key: key || null, work_year: year }); setMsg({ tone: "success", text: key ? "Đã gắn nguồn tự tính." : "Đã bỏ nguồn tự tính." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function compute() {
    if (!window.confirm("Tính và điền nháp cho mọi kỳ đo nháp/bị trả lại của các chỉ số đã gắn nguồn? Giá trị đã gửi hoặc đã xác minh không bị thay đổi.")) return;
    setBusy(true); setMsg(null); setItems(null);
    try { const j = await call("/api/indicators/auto-compute", "POST", { work_year: year }); setItems(j.items); setMsg({ tone: j.errors ? "error" : "success", text: j.message || `Đã điền ${j.computed} kỳ, bỏ qua ${j.skipped}, lỗi ${j.errors}.` }); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  const bound = rows.filter((r) => r.source_key).length;

  return (
    <>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left"><span className="subline">Năm {year ?? "—"}: {bound}/{rows.length} chỉ số đã gắn nguồn tự tính</span></div>
          {canEnter ? <button type="button" className="button primary" disabled={busy || !bound} onClick={compute}>Tính và điền nháp</button> : null}
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Chỉ số</th><th>Khoa</th><th>Cách tính</th><th>Nguồn tự tính</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const current = sources.find((s) => s.key === r.source_key);
                return (
                  <tr key={r.id}>
                    <td>{r.code ? `${r.code} · ` : ""}{r.name}</td>
                    <td>{r.department}</td>
                    <td>{r.calculation_type || "—"}{r.unit ? ` (${r.unit})` : ""}</td>
                    <td>
                      {canManage ? (
                        <select value={r.source_key ?? ""} disabled={busy} aria-label={`Nguồn tự tính cho ${r.code || r.name}`} onChange={(e) => bind(r, e.target.value)}>
                          <option value="">Nhập tay</option>
                          {sources.filter((s) => compatible(s, r.calculation_type)).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                      ) : (current ? current.label : "Nhập tay")}
                      {current ? <span className="subline">{current.description}</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Chưa có phân công chỉ số cho năm này.</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
      </section>
      {items ? (
        <section className="panel">
          <div className="panel-head"><h2>Kết quả lần tính</h2></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Chỉ số</th><th>Kỳ</th><th>Kết quả</th><th>Chi tiết</th></tr></thead>
            <tbody>{items.map((i, n) => <tr key={n}><td>{i.code}</td><td>{i.period}</td><td>{STATUS_LABEL[i.status]}</td><td>{i.detail}</td></tr>)}</tbody>
          </table></div>
          {!items.length ? <div className="empty-state compact">Không có kỳ đo nháp nào cần tính.</div> : null}
        </section>
      ) : null}
    </>
  );
}
