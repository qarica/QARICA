"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type AssignGroup = {
  key: string; title: string; part: string; chapter: string; count: number;
  leadId: string; supportIds: string[]; mixed: boolean;
};
type Dept = { id: string; name: string };

// Phân công khoa/phòng theo đợt: mỗi dòng là một tiêu chuẩn (hoặc tiêu chí với bộ phẳng); lưu áp cho mọi tiêu chí con của đợt này.
export function RoundAssignmentPanel({ recordId, status, groups, departments, canManage }: { recordId: string; status: string; groups: AssignGroup[]; departments: Dept[]; canManage: boolean }) {
  const router = useRouter();
  const editable = canManage && ["DRAFT", "IN_PROGRESS"].includes(status);
  const [draft, setDraft] = useState<Record<string, { lead: string; support: string[] }>>({});
  const [saved, setSaved] = useState<Record<string, { lead: string; support: string[] }>>({}); // đã lưu trong phiên này (màn hình cập nhật ngay, không chờ tải lại)
  const [q, setQ] = useState("");
  const [onlyEmpty, setOnlyEmpty] = useState(false);
  const [reason, setReason] = useState("");
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(() => groups.some(g => !g.leadId)); // chỉ mở sẵn lúc đầu; sau đó do người dùng điều khiển
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const base = (g: AssignGroup) => saved[g.key] ?? { lead: g.leadId, support: g.supportIds };
  const cur = (g: AssignGroup) => draft[g.key] ?? base(g);
  const dirtyKeys = Object.keys(draft).filter(k => { const g = groups.find(x => x.key === k)!; const d = draft[k]; const b0 = base(g); return d.lead !== b0.lead || d.support.join() !== b0.support.join(); });
  const missing = groups.filter(g => !cur(g).lead).length;
  const rows = useMemo(() => groups.filter(g => (!onlyEmpty || !cur(g).lead) && (!q.trim() || (g.key + " " + g.title + " " + g.chapter).toLowerCase().includes(q.toLowerCase()))), [groups, q, onlyEmpty, draft, saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (g: AssignGroup, patch: Partial<{ lead: string; support: string[] }>) => setDraft(d => ({ ...d, [g.key]: { ...cur(g), ...patch } }));
  const dn = (id: string) => departments.find(d => d.id === id)?.name || "";

  async function save() {
    if (!dirtyKeys.length) return;
    if (status === "IN_PROGRESS" && reason.trim().length < 3) return setMsg({ tone: "error", text: "Đợt đang chạy: vui lòng ghi lý do đổi phân công." });
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/assessments/${recordId}/assignments`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, assignments: dirtyKeys.map(k => ({ key: k, lead_department_id: draft[k].lead, support_department_ids: draft[k].support })) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ tone: "error", text: data.error || "Không lưu được phân công." });
      setMsg({ tone: "success", text: `Đã lưu phân công (${data.updated_count} tiêu chí được cập nhật).` });
      setSaved(s0 => ({ ...s0, ...Object.fromEntries(dirtyKeys.map(k => [k, draft[k]])) })); setDraft({}); setReason(""); router.refresh();
    } finally { setBusy(false); }
  }

  return (
    <section className="panel" style={{ marginBottom: 12 }}>
      <details open={open} onToggle={e => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary style={{ cursor: "pointer", padding: "14px 18px", fontWeight: 800 }}>
          Phân công khoa/phòng theo đợt <span className="tiny muted" style={{ fontWeight: 400 }}>· {groups.length} dòng · {missing ? `${missing} dòng chưa có khoa/phòng chủ trì` : "đã đủ khoa/phòng chủ trì"}</span>
        </summary>
        <div style={{ padding: "0 18px 16px", display: "grid", gap: 10 }}>
          <p className="tiny muted" style={{ margin: 0 }}>Bộ tiêu chí chỉ là mẫu: phân công ở đây chỉ áp dụng cho đợt này, không cần phát hành lại bộ tiêu chí. Khoa/phòng điền sẵn là gợi ý từ mẫu, có thể đổi.</p>
          {msg ? <div className={"alert " + msg.tone}>{msg.text}</div> : null}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input style={{ maxWidth: 280 }} placeholder="Tìm mã/tên tiêu chuẩn..." value={q} onChange={e => setQ(e.target.value)} aria-label="Tìm tiêu chuẩn" />
            <label className="inline-check"><input type="checkbox" checked={onlyEmpty} onChange={e => setOnlyEmpty(e.target.checked)} /> Chỉ dòng chưa có chủ trì</label>
            {editable ? <>
              <select style={{ maxWidth: 260 }} value={bulk} onChange={e => setBulk(e.target.value)} aria-label="Chọn khoa/phòng để áp hàng loạt"><option value="">Áp một khoa/phòng cho các dòng đang lọc…</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
              <button type="button" className="button secondary small" disabled={!bulk} onClick={() => { rows.forEach(g => set(g, { lead: bulk, support: cur(g).support.filter(s => s !== bulk) })); setBulk(""); }}>Áp làm chủ trì ({rows.length})</button>
            </> : null}
          </div>
          <div className="table-wrap"><table>
            <thead><tr><th style={{ width: 70 }}>Mã</th><th>Tiêu chuẩn / tiêu chí</th><th style={{ width: 70 }}>Số tiêu chí</th><th style={{ minWidth: 200 }}>Chủ trì</th><th style={{ minWidth: 220 }}>Hỗ trợ</th></tr></thead>
            <tbody>{rows.map(g => { const c = cur(g); const changed = dirtyKeys.includes(g.key); return (
              <tr key={g.key} style={changed ? { background: "#fffbeb" } : undefined}>
                <td><span className="code-pill">{g.key}</span></td>
                <td>{g.title}<div className="tiny muted">{g.chapter}{g.mixed ? " · đang khác nhau giữa các tiêu chí con" : ""}</div></td>
                <td>{g.count}</td>
                <td><select disabled={!editable || busy} value={c.lead} onChange={e => set(g, { lead: e.target.value, support: c.support.filter(s => s !== e.target.value) })}><option value="">— chưa chọn —</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></td>
                <td>
                  <div className="chip-row">{c.support.map(s => <span key={s} className="chip">{dn(s)}{editable ? <button type="button" aria-label="Bỏ" style={{ border: 0, background: "transparent", cursor: "pointer" }} onClick={() => set(g, { support: c.support.filter(x => x !== s) })}>×</button> : null}</span>)}</div>
                  {editable ? <select disabled={busy} value="" onChange={e => e.target.value && set(g, { support: [...c.support, e.target.value] })}><option value="">+ Thêm hỗ trợ</option>{departments.filter(d => d.id !== c.lead && !c.support.includes(d.id)).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select> : null}
                </td>
              </tr>); })}</tbody>
          </table></div>
          {!editable ? <div className="scope-note">{canManage ? "Đợt đã qua giai đoạn tự đánh giá nên không đổi phân công." : "Bạn chỉ có quyền xem phân công."}</div> : (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {status === "IN_PROGRESS" ? <input style={{ maxWidth: 360 }} placeholder="Lý do đổi phân công (bắt buộc khi đợt đang chạy)" value={reason} onChange={e => setReason(e.target.value)} /> : null}
              <button type="button" className="button primary" disabled={busy || !dirtyKeys.length} onClick={save}>{busy ? "Đang lưu..." : `Lưu phân công (${dirtyKeys.length} dòng đổi)`}</button>
              {dirtyKeys.length ? <button type="button" className="button tertiary" onClick={() => setDraft({})}>Bỏ thay đổi</button> : null}
            </div>
          )}
        </div>
      </details>
    </section>
  );
}
