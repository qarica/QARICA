// Xem bộ tiêu chí có cấu trúc chuẩn (Phần → Chương → Tiêu chuẩn → Mức → tiêu chí kèm phương pháp/minh chứng),
// đúng thứ tự trong văn bản gốc. Chỉ đọc; chỉnh sửa vẫn ở trình soạn thảo bản Nháp.
export type StructuredItem = {
  id: string; code: string | null; title: string | null; description: string | null; sequence_no: number | null;
  parent_criteria_item_id: string | null; item_type: string; is_active: boolean;
  maturity_level: number | null; item_no: number | null; standard_code: string | null; standard_name: string | null;
  part_name: string | null; chapter_code: string | null; chapter_name: string | null; group_name: string | null;
  assessment_method: string | null; evidence_hint: string | null; update_flag: string | null;
  level_descriptions: Record<string, string> | null; owner_department_id: string | null; support_department_ids: string[] | null;
};
type Dept = { id: string; name: string; short_name: string | null };

const LEVEL_NAME: Record<number, string> = { 1: "Mức 1", 2: "Mức 2", 3: "Mức 3", 4: "Mức 4", 5: "Mức 5" };
const byCode = (a: { code: string | null }, b: { code: string | null }) => String(a.code).localeCompare(String(b.code), "vi", { numeric: true });

export function CriteriaStructuredViewer({ items, departments }: { items: StructuredItem[]; departments: Dept[] }) {
  const dname = new Map(departments.map(d => [d.id, d.short_name || d.name]));
  const parents = items.filter(i => !i.parent_criteria_item_id).sort((a, b) => (a.sequence_no ?? 0) - (b.sequence_no ?? 0) || byCode(a, b));
  const kids = new Map<string, StructuredItem[]>();
  for (const i of items) if (i.parent_criteria_item_id) { const a = kids.get(i.parent_criteria_item_id) ?? []; a.push(i); kids.set(i.parent_criteria_item_id, a); }
  // Phần → Chương, giữ thứ tự xuất hiện
  const parts: { part: string; chapters: { chapter: string; same: boolean; list: StructuredItem[] }[] }[] = [];
  for (const p of parents) {
    const part = p.part_name || "";
    const chapter = [p.chapter_code, p.chapter_name].filter(Boolean).join(" · ") || "Chưa phân chương";
    let pg = parts.find(x => x.part === part); if (!pg) { pg = { part, chapters: [] }; parts.push(pg); }
    let cg = pg.chapters.find(x => x.chapter === chapter); if (!cg) { cg = { chapter, same: !!p.chapter_name && p.chapter_name === p.part_name, list: [] }; pg.chapters.push(cg); }
    cg.list.push(p);
  }
  const total = items.length - parents.length;
  return (
    <section className="panel" style={{ padding: 18 }}>
      <div className="panel-title"><div><h2>Cấu trúc theo văn bản gốc</h2><p>{parents.length} tiêu chuẩn/tiêu chí{total ? ` · ${total} tiểu mục` : ""}. Bấm vào từng phần/chương để mở.</p></div></div>
      {parts.map(pg => (
        <details key={pg.part || "_"} open={parts.length === 1} style={{ marginBottom: 8 }}>
          <summary style={{ cursor: "pointer", fontWeight: 800 }}>{pg.part || "Toàn bộ"} <span className="tiny muted">({pg.chapters.reduce((n, c) => n + c.list.length, 0)} tiêu chuẩn)</span></summary>
          {pg.chapters.map(cg => cg.same
            ? <div key={cg.chapter} style={{ margin: "6px 0 6px 14px" }}>
              {cg.list.map(p => {
                const own = (kids.get(p.id) ?? []).slice().sort((a, b) => (a.maturity_level ?? 0) - (b.maturity_level ?? 0) || (a.item_no ?? 0) - (b.item_no ?? 0) || byCode(a, b));
                const ch = own.length ? own : [p]; // bộ phẳng (không có tiêu chí con): chính tiêu chí là một dòng
                const levels = Array.from(new Set(ch.map(c => c.maturity_level))).filter((l): l is number => l != null).sort();
                return (
                  <details key={p.id} style={{ margin: "6px 0 6px 14px", borderLeft: "3px solid #cbd5e1", paddingLeft: 10 }}>
                    <summary style={{ cursor: "pointer" }}><strong>{p.code}</strong> · {p.title} <span className="tiny muted">({ch.length} tiêu chí)</span></summary>
                    {p.group_name ? <div className="tiny muted" style={{ marginTop: 4 }}>{p.group_name}</div> : null}
                    {p.description ? <p className="tiny" style={{ margin: "6px 0" }}>{p.description}</p> : null}
                    {(levels.length ? levels : [null]).map(lv => {
                      const rows = ch.filter(c => (c.maturity_level ?? null) === lv);
                      return (
                        <div key={String(lv)} style={{ margin: "8px 0" }}>
                          {lv != null ? <div style={{ fontWeight: 700 }}>{LEVEL_NAME[lv] ?? "Mức " + lv}{p.level_descriptions?.[String(lv)] ? <span className="tiny muted" style={{ fontWeight: 400 }}> — {p.level_descriptions[String(lv)]}</span> : null}</div> : null}
                          <div className="table-wrap"><table>
                            <thead><tr><th style={{ width: 46 }}>STT</th><th>Tiêu chí</th><th>Phương pháp đánh giá</th><th>Minh chứng</th><th>Phụ trách</th></tr></thead>
                            <tbody>{rows.map(c => (
                              <tr key={c.id} style={c.is_active ? undefined : { opacity: .5 }}>
                                <td>{c.item_no ?? ""}</td>
                                <td><span className="code-pill">{c.code}{c.update_flag ? " " + c.update_flag : ""}</span> {c.title}</td>
                                <td className="tiny" style={{ whiteSpace: "pre-wrap" }}>{c.assessment_method || "—"}</td>
                                <td className="tiny" style={{ whiteSpace: "pre-wrap" }}>{c.evidence_hint || "—"}</td>
                                <td className="tiny">{[c.owner_department_id ? dname.get(c.owner_department_id) : null, ...(c.support_department_ids ?? []).map(id => dname.get(id))].filter(Boolean).join(" · ") || "—"}</td>
                              </tr>
                            ))}</tbody>
                          </table></div>
                        </div>
                      );
                    })}
                  </details>
                );
              })}
            </div>
            : (
            <details key={cg.chapter} style={{ margin: "6px 0 6px 14px" }}>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>{cg.chapter} <span className="tiny muted">({cg.list.length})</span></summary>
              {cg.list.map(p => {
                const ch = (kids.get(p.id) ?? []).slice().sort((a, b) => (a.maturity_level ?? 0) - (b.maturity_level ?? 0) || (a.item_no ?? 0) - (b.item_no ?? 0) || byCode(a, b));
                const levels = Array.from(new Set(ch.map(c => c.maturity_level))).filter((l): l is number => l != null).sort();
                return (
                  <details key={p.id} style={{ margin: "6px 0 6px 14px", borderLeft: "3px solid #cbd5e1", paddingLeft: 10 }}>
                    <summary style={{ cursor: "pointer" }}><strong>{p.code}</strong> · {p.title} <span className="tiny muted">({ch.length} tiêu chí)</span></summary>
                    {p.group_name ? <div className="tiny muted" style={{ marginTop: 4 }}>{p.group_name}</div> : null}
                    {p.description ? <p className="tiny" style={{ margin: "6px 0" }}>{p.description}</p> : null}
                    {(levels.length ? levels : [null]).map(lv => {
                      const rows = ch.filter(c => (c.maturity_level ?? null) === lv);
                      return (
                        <div key={String(lv)} style={{ margin: "8px 0" }}>
                          {lv != null ? <div style={{ fontWeight: 700 }}>{LEVEL_NAME[lv] ?? "Mức " + lv}{p.level_descriptions?.[String(lv)] ? <span className="tiny muted" style={{ fontWeight: 400 }}> — {p.level_descriptions[String(lv)]}</span> : null}</div> : null}
                          <div className="table-wrap"><table>
                            <thead><tr><th style={{ width: 46 }}>STT</th><th>Tiêu chí</th><th>Phương pháp đánh giá</th><th>Minh chứng</th><th>Phụ trách</th></tr></thead>
                            <tbody>{rows.map(c => (
                              <tr key={c.id} style={c.is_active ? undefined : { opacity: .5 }}>
                                <td>{c.item_no ?? ""}</td>
                                <td><span className="code-pill">{c.code}{c.update_flag ? " " + c.update_flag : ""}</span> {c.title}</td>
                                <td className="tiny" style={{ whiteSpace: "pre-wrap" }}>{c.assessment_method || "—"}</td>
                                <td className="tiny" style={{ whiteSpace: "pre-wrap" }}>{c.evidence_hint || "—"}</td>
                                <td className="tiny">{[c.owner_department_id ? dname.get(c.owner_department_id) : null, ...(c.support_department_ids ?? []).map(id => dname.get(id))].filter(Boolean).join(" · ") || "—"}</td>
                              </tr>
                            ))}</tbody>
                          </table></div>
                        </div>
                      );
                    })}
                  </details>
                );
              })}
            </details>
          ))}
        </details>
      ))}
    </section>
  );
}
