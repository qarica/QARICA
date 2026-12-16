"use client";
import { Fragment, useMemo, useState } from "react";
import { countTags, filterRows, PART_LABELS, STEP1_LABELS, STEP2_LABELS, TAG_LABELS, TAG_ORDER, type ChangeTag, type CompareRow } from "@/lib/criteria-version-compare";

// Bảng so sánh 3 phiên bản: chỉ để xem, không ghi gì. Bộ lọc nằm trên URL xuất Excel để file khớp với màn hình.
const TAG_TONE: Record<ChangeTag, string> = {
  SAME: "muted", RENAMED: "info", UPDATED_2026: "warning", DROPPED: "danger", SPLIT: "info", MERGE: "info", NO_TCCS: "warning", NEW: "success",
};

export function CriteriaVersionCompareClient({ rows, departments }: { rows: CompareRow[]; departments: { id: string; name: string }[] }) {
  const [part, setPart] = useState("");
  const [tag, setTag] = useState<ChangeTag | "">("");
  const [department, setDepartment] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const dname = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);
  const counts = useMemo(() => countTags(rows), [rows]);
  const parts = useMemo(() => Array.from(new Set(rows.map((r) => r.part))), [rows]);
  const usedDepts = useMemo(() => departments.filter((d) => rows.some((r) => r.ownerDepartmentId === d.id)), [rows, departments]);
  const shown = useMemo(() => filterRows(rows, { part, tag, department, q }), [rows, part, tag, department, q]);
  const exportHref = "/api/criteria-sets/compare/export?" + new URLSearchParams({ ...(part ? { part } : {}), ...(tag ? { tag } : {}), ...(department ? { department } : {}), ...(q ? { q } : {}) }).toString();
  const filtered = !!(part || tag || department || q);

  return (
    <section className="panel" style={{ padding: 0 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "14px 14px 0" }}>
        {TAG_ORDER.map((t) => (
          <button key={t} type="button" className={`button small ${tag === t ? "primary" : "secondary"}`} aria-pressed={tag === t} onClick={() => setTag(tag === t ? "" : t)}>
            {TAG_LABELS[t]} <strong>{counts[t]}</strong>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-box" style={{ width: 260 }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã hoặc tên tiêu chí" aria-label="Tìm mã hoặc tên tiêu chí" />
          </label>
          <select value={part} onChange={(e) => setPart(e.target.value)} aria-label="Lọc theo phần" style={{ width: 240 }}>
            <option value="">Tất cả các phần</option>
            {parts.map((p) => <option key={p} value={p}>{PART_LABELS[p] ?? p}</option>)}
          </select>
          <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Lọc theo khoa chủ trì" style={{ width: 200 }}>
            <option value="">Tất cả khoa chủ trì</option>
            {usedDepts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          {filtered ? <button type="button" className="button tertiary small" onClick={() => { setPart(""); setTag(""); setDepartment(""); setQ(""); }}>Bỏ lọc</button> : null}
        </div>
        <a className="button secondary" href={exportHref} download>Xuất Excel ({shown.length} dòng)</a>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th style={{ width: 90 }}>Bộ 83</th><th style={{ width: 90 }}>Bộ 2.0</th><th style={{ width: 120 }}>83 → 2.0</th><th>TCCS 01:2026 tương ứng</th><th style={{ width: 150 }}>→ TCCS</th><th style={{ width: 130 }}>Khoa chủ trì</th></tr></thead>
          <tbody>
            {shown.length === 0 ? <tr><td colSpan={6}><div className="empty-state compact">Không có tiêu chí nào khớp bộ lọc.</div></td></tr> : null}
            {shown.map((r) => (
              <Fragment key={r.key}>
                <tr onClick={() => setOpen(open === r.key ? null : r.key)} style={{ cursor: "pointer" }} aria-expanded={open === r.key}>
                  <td>{r.code83 ? <><strong>{r.code83}</strong><span className="subline">{r.title83}</span></> : <span className="muted">—</span>}</td>
                  <td>{r.code20 ? <strong>{r.code20}</strong> : <span className="muted">—</span>}</td>
                  <td>
                    {r.step1 ? <span className={`status-badge ${r.step1 === "SAME" ? "muted" : r.step1 === "DROPPED" ? "danger" : "info"}`}>{STEP1_LABELS[r.step1]}</span> : null}
                    {r.flags.updated + r.flags.pending > 0 ? <span className="subline">{r.flags.updated} tiểu mục cập nhật 2026{r.flags.pending ? `, ${r.flags.pending} chờ quyết định` : ""}</span> : null}
                  </td>
                  <td>{r.targets.length ? r.targets.map((t) => <div key={t.code}><span className="code-pill">{t.code}</span> {t.title}</div>) : <span className="muted">Chưa có tiêu chuẩn tương ứng</span>}</td>
                  <td><span className={`status-badge ${TAG_TONE[r.step2 === "NEW" ? "NEW" : r.step2 === "NONE" ? "NO_TCCS" : r.step2 === "ONE" ? "SAME" : "SPLIT"]}`}>{STEP2_LABELS[r.step2]}</span></td>
                  <td className="tiny">{r.ownerDepartmentId ? dname.get(r.ownerDepartmentId) ?? "" : <span className="muted">Chưa giao</span>}</td>
                </tr>
                {open === r.key ? (
                  <tr><td colSpan={6} style={{ background: "#f8fafb" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 14 }}>
                      <div><div className="subline" style={{ fontWeight: 800 }}>BỘ 83 TIÊU CHÍ</div>{r.code83 ? <p style={{ margin: "4px 0" }}><strong>{r.code83}</strong> {r.title83}</p> : <p className="muted">Không có</p>}</div>
                      <div><div className="subline" style={{ fontWeight: 800 }}>BỘ 2.0 (2026)</div>{r.code20 ? <p style={{ margin: "4px 0" }}><strong>{r.code20}</strong> {r.title20}</p> : <p className="muted">{r.code83 ? "Đã bỏ ở bộ 2.0" : "Không có"}</p>}</div>
                      <div><div className="subline" style={{ fontWeight: 800 }}>TCCS 01:2026</div>
                        {r.targets.length ? r.targets.map((t) => (
                          <p key={t.code} style={{ margin: "4px 0" }}><strong>{t.code}</strong> {t.title}
                            {t.confidence ? <span className="subline">Độ tin cậy ghép: {t.confidence}{t.sharedWith.length ? ` · cùng ghép với ${t.sharedWith.join(", ")}` : ""}</span> : null}
                          </p>
                        )) : <p className="muted">Chưa có tiêu chuẩn tương ứng</p>}
                      </div>
                    </div>
                  </td></tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
