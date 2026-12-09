import { structureOverview, type StructureItem } from "@/lib/set-dashboard";

// Sheet "Tổng quan" của Excel nguồn: số tiêu chuẩn / tiêu chí theo chương × mức, kèm đối chiếu với con số văn bản gốc.
export function SetOverview({ items, expected, hasLevels }: { items: StructureItem[]; expected?: { parents: number; children: number } | null; hasLevels: boolean }) {
  if (!items.length) return null;
  const o = structureOverview(items, expected ?? undefined);
  const levels = hasLevels ? Array.from(new Set(o.rows.flatMap(r => Object.keys(r.byLevel).map(Number)))).sort((a, b) => a - b) : [];
  const totals = (k: number) => o.rows.reduce((n, r) => n + (r.byLevel[k] ?? 0), 0);
  return <section className="panel">
    <div className="panel-title"><div><h2>Tổng quan cấu trúc</h2><p>Số tiêu chuẩn và tiêu chí theo chương{levels.length ? " và theo mức" : ""} của phiên bản đang xem.</p></div>
      {o.check ? <span className={`status-badge ${o.check.parentsOk && o.check.childrenOk ? "success" : "danger"}`}>{o.check.parentsOk && o.check.childrenOk ? "Khớp văn bản gốc" : "Lệch văn bản gốc"}</span> : null}</div>
    <div style={{ padding: "0 18px 18px", display: "grid", gap: 10 }}>
      <div className="table-wrap"><table><thead><tr><th>Chương/nhóm</th><th>Tiêu chuẩn</th>{levels.map(k => <th key={k}>Mức {k}</th>)}<th>Tổng tiêu chí</th></tr></thead><tbody>
        {o.rows.map(r => <tr key={r.key}><td data-label="Chương"><strong>{r.key}</strong></td><td data-label="Tiêu chuẩn">{r.standards}</td>{levels.map(k => <td key={k} data-label={`Mức ${k}`}>{r.byLevel[k] ?? 0}</td>)}<td data-label="Tổng">{r.total}</td></tr>)}
        <tr className="row-total detail-total"><td><strong>Tổng cộng</strong></td><td><strong>{o.parents}</strong></td>{levels.map(k => <td key={k}><strong>{totals(k)}</strong></td>)}<td><strong>{o.children || o.parents}</strong></td></tr>
      </tbody></table></div>
      {o.check ? <p className="tiny muted">Đối chiếu văn bản gốc: {o.check.expected.parents} tiêu chuẩn / {o.check.expected.children} tiêu chí — hiện có {o.check.parents} / {o.check.children}.</p> : null}
    </div>
  </section>;
}
