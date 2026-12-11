"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RISK_LABEL } from "@/lib/bhyt-review";

type Entry = { code: string; label: string; group: string; guide: string };
type Setting = { rule_code: string; enabled: boolean; risk_override: "LOW" | "MEDIUM" | "HIGH" | null; note: string | null };

// Bảng các quy tắc rà soát đang chạy; người quản lý bật/tắt và chỉnh mức nguy cơ theo tổ chức (logic quy tắc nằm trong mã).
// Tạm thời chỉ tra cứu: bật `editable` (và có quyền quản lý) khi muốn cho phép bật/tắt, chỉnh mức nguy cơ ngay trên giao diện.
export function BhytRulesPanel({ canManage, editable = false }: { canManage: boolean; editable?: boolean }) {
  const canEdit = canManage && editable;
  const [groups, setGroups] = useState<{ id: string; title: string }[]>([]);
  const [catalog, setCatalog] = useState<Entry[]>([]);
  const [settings, setSettings] = useState<Map<string, Setting>>(new Map());
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [state, setState] = useState<"" | "on" | "off" | "changed">("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/bhyt-review/rule-settings");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không tải được danh mục quy tắc." }); return; }
    setGroups(json.groups ?? []); setCatalog(json.catalog ?? []);
    setSettings(new Map(((json.settings ?? []) as Setting[]).map((s) => [s.rule_code, s])));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const save = async (code: string, next: { enabled: boolean; risk_override: Setting["risk_override"] }) => {
    setBusy(code); setMsg(null);
    const res = await fetch("/api/bhyt-review/rule-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rule_code: code, ...next, note: settings.get(code)?.note ?? null }) });
    const json = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) { setMsg({ tone: "error", text: json.error ?? "Không lưu được cấu hình." }); return; }
    setMsg({ tone: "success", text: "Đã lưu. Áp dụng cho các lần nhập file HIS sau; ca đã có trong sổ giữ nguyên." });
    await load();
  };

  const groupTitle = useMemo(() => new Map(groups.map((g) => [g.id, g.title])), [groups]);
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    return catalog.filter((r) => {
      const s = settings.get(r.code);
      if (group && r.group !== group) return false;
      if (state === "off" && s?.enabled !== false) return false;
      if (state === "on" && s?.enabled === false) return false;
      if (state === "changed" && !s) return false;
      return !k || r.code.toLowerCase().includes(k) || r.label.toLowerCase().includes(k) || r.guide.toLowerCase().includes(k);
    });
  }, [catalog, settings, q, group, state]);
  const offCount = [...settings.values()].filter((s) => !s.enabled).length;

  // Tải danh sách quy tắc đang hiển thị (theo bộ lọc) dạng CSV UTF-8, mở được bằng Excel.
  const downloadCsv = () => {
    const cell = (v: unknown) => { let t = v === null || v === undefined ? "" : String(v).replace(/\s+/g, " ").trim(); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
    const lines = [["Mã quy tắc", "Tên quy tắc", "Nhóm", "Hướng dẫn xử lý / căn cứ", "Mức nguy cơ", "Trạng thái", "Ghi chú cấu hình"].map(cell).join(",")];
    for (const r of rows) {
      const st = settings.get(r.code);
      lines.push([r.code, r.label, groupTitle.get(r.group) ?? r.group, r.guide, st?.risk_override ? RISK_LABEL[st.risk_override] : "Mặc định", st?.enabled === false ? "Tắt" : "Bật", st?.note ?? ""].map(cell).join(","));
    }
    const url = URL.createObjectURL(new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `bo-quy-tac-bhyt-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };

  return (
    <section className="panel">
      <div className="panel-head"><h2>Quy tắc rà soát ({catalog.length})</h2></div>
      <p className="scope-note">Danh sách lấy trực tiếp từ bộ quy tắc đang chạy nên luôn khớp. {canEdit ? "Tắt một quy tắc thì các lần nhập file sau không sinh phát hiện của quy tắc đó; chỉnh mức nguy cơ thì áp cho mọi phát hiện của quy tắc. Ca đã ghi trong sổ không bị đổi. " : ""}Cần thay đổi quy tắc (bật/tắt, mức nguy cơ, công thức, điều kiện) thì gửi đề nghị cho bộ phận kỹ thuật cập nhật. Các quy tắc theo khoảng cách giữa các lần (INTERVAL_*) và BHXH báo lỗi (BHXH_*) sinh động theo thư viện chuyên đề/file BHXH nên không liệt kê ở đây.{offCount ? ` Đang tắt ${offCount} quy tắc.` : ""}</p>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên, mã, hướng dẫn..." aria-label="Tìm quy tắc" /></label>
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm quy tắc"><option value="">Mọi nhóm</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
          <select value={state} onChange={(e) => setState(e.target.value as typeof state)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="on">Đang bật</option><option value="off">Đã tắt</option><option value="changed">Có chỉnh cấu hình</option></select>
        </div>
        <div className="toolbar-right"><button type="button" className="button secondary" onClick={downloadCsv} disabled={!rows.length}>Tải danh sách quy tắc (CSV, mở bằng Excel)</button></div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Quy tắc</th><th>Nhóm</th><th>Hướng dẫn xử lý / căn cứ</th><th>Mức nguy cơ</th><th>Bật</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const s = settings.get(r.code);
              const enabled = s?.enabled !== false;
              return (
                <tr key={r.code} className={enabled ? "" : "muted"}>
                  <td><strong>{r.label}</strong><br /><code>{r.code}</code></td>
                  <td>{groupTitle.get(r.group) ?? r.group}</td>
                  <td>{r.guide || "—"}</td>
                  <td>
                    {canEdit ? (
                      <select value={s?.risk_override ?? ""} disabled={busy === r.code} aria-label={`Mức nguy cơ ${r.code}`} onChange={(e) => void save(r.code, { enabled, risk_override: (e.target.value || null) as Setting["risk_override"] })}>
                        <option value="">Mặc định của quy tắc</option>
                        {(["LOW", "MEDIUM", "HIGH"] as const).map((x) => <option key={x} value={x}>{RISK_LABEL[x]}</option>)}
                      </select>
                    ) : (s?.risk_override ? RISK_LABEL[s.risk_override] : "Mặc định")}
                  </td>
                  <td>
                    {canEdit ? (
                      <label className="inline-check"><input type="checkbox" checked={enabled} disabled={busy === r.code} onChange={(e) => void save(r.code, { enabled: e.target.checked, risk_override: s?.risk_override ?? null })} /><span>{enabled ? "Bật" : "Tắt"}</span></label>
                    ) : (enabled ? "Bật" : "Tắt")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length ? <div className="empty-state">Không có quy tắc phù hợp.</div> : null}
    </section>
  );
}
