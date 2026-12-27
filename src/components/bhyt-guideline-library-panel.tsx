"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CopyButton, pendingUpdatesFor, useGuidelineData } from "@/components/bhyt-guideline-data";
import { VnDateInput } from "@/components/vn-date-input";
import { DOC_STATUS_LABEL, docKey, docKeysIn, glossaryIn, outdatedDocsIn, searchDocs, searchGroups, type GuidelineDoc, type GuidelineGroup } from "@/lib/byt-guideline-library";

type View = "groups" | "docs" | "glossary" | "updates";
const STATUS_TONE: Record<GuidelineDoc["status"], string> = { in_force: "success", partial: "warning", replaced: "danger" };
const GROUP_STATUS: Record<GuidelineGroup["status"], { text: string; tone: string }> = { full: { text: "Có phác đồ, đã đọc toàn văn", tone: "success" }, none: { text: "Bộ Y tế chưa có hướng dẫn riêng", tone: "muted" }, na: { text: "Không áp dụng", tone: "muted" } };

/**
 * Tab Phác đồ BYT (Rà soát chi phí BHYT): tra cứu phác đồ Bộ Y tế theo bệnh, mã ICD, số văn bản, mã quy tắc hoặc chuyên đề.
 * Mỗi bệnh có lời giải thích dễ hiểu, câu giải trình mẫu, văn bản hiện hành và văn bản cũ đã bị thay, toàn bộ nội dung đã đọc,
 * các quy tắc, chuyên đề đang dẫn. Văn bản mới nhập ở đây tự gắn nhãn "đã bị thay" ở mọi nơi còn dẫn văn bản cũ.
 */
export function BhytGuidelineLibraryPanel({ canManage, initialQuery = "", onOpenRule, onOpenTopic }: { canManage: boolean; initialQuery?: string; onOpenRule?: (code: string) => void; onOpenTopic?: (code: string) => void }) {
  const { lib, docs, updates, updatesError, reload } = useGuidelineData();
  const [q, setQ] = useState(initialQuery);
  const [view, setView] = useState<View>("groups");
  const [specialty, setSpecialty] = useState("");
  const [onlyFull, setOnlyFull] = useState(false);
  // Mở sẵn nhóm có tên trùng đúng từ khóa (khi bấm "Xem đầy đủ phác đồ" từ quy tắc, chuyên đề, dòng cảnh báo hoặc ô tìm kiếm chung).
  const [open, setOpen] = useState<string | null>(null);
  const [autoOpened, setAutoOpened] = useState(false);
  useEffect(() => {
    if (!lib || autoOpened) return;
    setAutoOpened(true);
    const hit = lib.groups.find((g) => g.name.toLowerCase() === initialQuery.trim().toLowerCase());
    if (hit) setOpen(hit.id);
  }, [lib, autoOpened, initialQuery]);
  const [adding, setAdding] = useState(false);

  const groups = useMemo(() => (lib ? searchGroups(lib, q).filter((g) => (!specialty || g.specialty === specialty) && (!onlyFull || g.status === "full")) : []), [lib, q, specialty, onlyFull]);
  const docHits = useMemo(() => searchDocs(docs, q), [docs, q]);
  const specialties = useMemo(() => (lib ? [...new Set(lib.groups.map((g) => g.specialty))].sort((a, b) => a.localeCompare(b, "vi")) : []), [lib]);
  // Gõ số văn bản: hiện thẻ văn bản lên đầu (ví dụ "3942" → đã bị QĐ 3592/2026 thay).
  const docCards = useMemo(() => { const keys = new Set(docKeysIn(q).concat(/^\s*\d{2,5}\s*$/.test(q) ? [q.trim()] : [])); return keys.size ? docs.filter((d) => keys.has(docKey(d.no))) : []; }, [docs, q]);
  const groupsCiting = (d: GuidelineDoc) => (lib ? lib.groups.filter((g) => docKeysIn(`${g.current} ${g.old}`).includes(docKey(d.no))) : []);

  if (!lib) return <section className="panel"><div className="loading-state">Đang tải thư viện phác đồ…</div></section>;
  const fullCount = lib.groups.filter((g) => g.status === "full").length;

  async function exportExcel() {
    if (!lib) return;
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    const head = (v: string) => ({ value: v, fontWeight: "bold" as const, wrap: true });
    const cell = (v: string | number | null | undefined) => ({ value: v === null || v === undefined ? "" : String(v), wrap: true });
    const gRows = [["Chuyên khoa", "Nhóm bệnh", "Trạng thái", "Văn bản hiện hành", "Văn bản cũ đã bị thay", "Hiểu nhanh", "Giải trình mẫu", "Giải trình mẫu viết cho quy tắc", "Điểm cần chú ý khi giám định, giải trình", "Tóm tắt chẩn đoán, điều trị, theo dõi", "Các bước chính", "Nội dung thay đổi", "Đề xuất BHYT", "Đề xuất quản trị lâm sàng", "Mã ICD", "Quy tắc lấy phác đồ làm căn cứ", "Chuyên đề lấy phác đồ làm căn cứ", "Nơi đã tìm (nhóm chưa có hướng dẫn)"].map(head),
      ...lib.groups.map((g) => [g.specialty, g.name, GROUP_STATUS[g.status].text, g.current, g.old, g.plain, g.template, g.templateRules.join(", "), g.notes, g.summary, g.steps.map((s) => `${s.doc}: ${s.text}`).join("\n"), [g.changes, ...g.changeRows.map((r) => `${r.item}: ${r.old} → ${r.new}. ${r.meaning}`)].filter(Boolean).join("\n"), g.bhyt, g.clinical, g.icd.join(", "), g.rules.join(", "), g.topics.join(", "), g.searched].map(cell))];
    const dRows = [["Số văn bản", "Ngày", "Tên", "Trạng thái", "Bị thay bằng", "Phạm vi thay", "Ghi chú", "Nhóm bệnh dẫn"].map(head), ...docs.map((d) => [d.no, d.date, d.title, DOC_STATUS_LABEL[d.status], d.replacedBy, d.scope, d.note, groupsCiting(d).map((g) => g.name).join("; ")].map(cell))];
    const tRows = [["Thuật ngữ", "Giải nghĩa"].map(head), ...lib.glossary.map((t) => [t.term, t.meaning].map(cell))];
    const blob = await (writeXlsxFile as any)([{ data: gRows, sheet: "Nhóm bệnh" }, { data: dRows, sheet: "Văn bản" }, { data: tRows, sheet: "Thuật ngữ" }]).toBlob();
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `phac-do-byt-${lib.checkedOn}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="panel bhyt-guideline-panel">
      <div className="panel-head"><div><h2>Phác đồ Bộ Y tế</h2><span>{fullCount} nhóm bệnh có phác đồ (đã đọc toàn văn), {lib.groups.length - fullCount} nhóm chưa có hướng dẫn riêng hoặc không áp dụng · {docs.length} văn bản · đối chiếu ngày {lib.checkedOn.split("-").reverse().join("/")}. Căn cứ chuyên môn cho quy tắc, chuyên đề và giải trình; không phải điều kiện thanh toán.</span></div>
        <div className="chip-row"><button type="button" className="button small secondary" onClick={() => void exportExcel()}>Xuất Excel</button>{canManage ? <button type="button" className="button small primary" onClick={() => setAdding(true)}>Thêm văn bản mới</button> : null}</div></div>
      <div className="toolbar"><div className="toolbar-left">
        <label className="search-box" style={{ width: "min(560px,100%)" }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên bệnh, mã ICD (E11), số văn bản (3942), mã quy tắc hoặc chuyên đề…" aria-label="Tìm phác đồ" /></label>
        {view === "groups" ? <><select value={specialty} onChange={(e) => setSpecialty(e.target.value)} aria-label="Chuyên khoa" style={{ width: "auto" }}><option value="">Mọi chuyên khoa</option>{specialties.map((s) => <option key={s}>{s}</option>)}</select>
        <label className="inline-check"><input type="checkbox" checked={onlyFull} onChange={(e) => setOnlyFull(e.target.checked)} /> Chỉ nhóm có phác đồ</label></> : null}
      </div></div>
      <nav className="tabs" role="tablist" aria-label="Cách xem">
        {([["groups", `Theo bệnh (${groups.length})`], ["docs", `Theo văn bản (${docHits.length})`], ["glossary", `Giải nghĩa thuật ngữ (${lib.glossary.length})`], ["updates", `Văn bản mới nhập (${updates.length})`]] as const).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? "active" : ""} onClick={() => setView(k)}>{t}</button>)}
      </nav>
      {docCards.length ? <div className="bhyt-guideline-doccards">{docCards.map((d) => <DocCard key={d.no} d={d} cited={groupsCiting(d)} onPick={(n) => { setView("groups"); setQ(n); }} />)}</div> : null}

      {view === "groups" ? <div className="bhyt-guideline-list">
        {groups.map((g) => {
          const isOpen = open === g.id || (groups.length === 1);
          const pending = pendingUpdatesFor(g, updates);
          return (
            <article key={g.id} className={`bhyt-guideline-item${isOpen ? " open" : ""}`}>
              <button type="button" className="bhyt-guideline-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : g.id)}>
                <span><strong>{g.name}</strong><span className="subline">{g.specialty}{g.icd.length ? ` · ${g.icd.slice(0, 6).join(", ")}${g.icd.length > 6 ? "…" : ""}` : ""}</span></span>
                <span className="subline bhyt-guideline-current">{g.current}</span>
                <span>{pending.length ? <span className="status-badge warning">Có văn bản mới</span> : <span className={`status-badge ${GROUP_STATUS[g.status].tone}`}>{GROUP_STATUS[g.status].text}</span>}</span>
              </button>
              {isOpen ? <GroupDetail g={g} docs={docs} pending={pending} glossary={lib.glossary} onOpenRule={onOpenRule} onOpenTopic={onOpenTopic} /> : null}
            </article>
          );
        })}
        {!groups.length ? <p className="empty-state">Không có nhóm bệnh khớp. Thử tên bệnh khác, mã ICD 3 ký tự hoặc số văn bản.</p> : null}
      </div> : null}

      {view === "docs" ? <div className="table-wrap"><table>
        <thead><tr><th>Số văn bản</th><th>Tên</th><th>Trạng thái</th><th>Bị thay bằng / phạm vi</th><th>Nhóm bệnh dẫn</th></tr></thead>
        <tbody>{docHits.map((d) => { const cited = groupsCiting(d); return <tr key={d.no}>
          <td><strong>{d.no}</strong>{d.date ? <span className="subline">{d.date}</span> : null}</td>
          <td>{d.title}{d.note ? <span className="subline">{d.note}</span> : null}</td>
          <td><span className={`status-badge ${STATUS_TONE[d.status]}`}>{DOC_STATUS_LABEL[d.status]}</span>{d.status === "replaced" ? <span className="subline">Không dùng làm căn cứ</span> : null}</td>
          <td>{d.replacedBy || "—"}{d.scope ? <span className="subline">{d.scope}</span> : null}</td>
          <td>{cited.length ? <div className="chip-row">{cited.map((g) => <button key={g.id} type="button" className="link-button" onClick={() => { setView("groups"); setQ(g.name); }}>{g.name}</button>)}</div> : "—"}</td>
        </tr>; })}</tbody>
      </table></div> : null}

      {view === "glossary" ? <div className="table-wrap"><table><thead><tr><th>Thuật ngữ</th><th>Giải nghĩa</th></tr></thead>
        <tbody>{lib.glossary.filter((t) => !q.trim() || `${t.term} ${t.meaning}`.toLowerCase().includes(q.trim().toLowerCase())).map((t) => <tr key={t.term}><td><strong>{t.term}</strong></td><td>{t.meaning}</td></tr>)}</tbody></table></div> : null}

      {updatesError ? <p className="alert warning">{updatesError} <button type="button" className="link-button" onClick={reload}>Tải lại</button></p> : null}
      {view === "updates" ? <UpdatesList updates={updates} canManage={canManage} onChanged={reload} groupName={(id) => lib.groups.find((g) => g.id === id)?.name ?? id} /> : null}
      {adding ? <AddDocModal groups={lib.groups} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); setView("updates"); }} /> : null}
    </section>
  );
}

function DocCard({ d, cited, onPick }: { d: GuidelineDoc; cited: GuidelineGroup[]; onPick: (name: string) => void }) {
  return (
    <div className={`alert ${d.status === "in_force" ? "success" : "warning"}`}>
      <strong>{d.no}</strong>{d.date ? ` ngày ${d.date}` : ""}{d.title ? `: ${d.title}` : ""}. <span className={`status-badge ${STATUS_TONE[d.status]}`}>{DOC_STATUS_LABEL[d.status]}</span>
      {d.status !== "in_force" ? <> Bị thay bằng {d.replacedBy}{d.scope ? ` (${d.scope})` : ""}.{d.status === "replaced" ? " Không dùng làm căn cứ." : " Phần còn lại vẫn dùng được."}</> : null}
      {cited.length ? <> Nhóm bệnh: {cited.map((g, i) => <span key={g.id}>{i ? ", " : ""}<button type="button" className="link-button" onClick={() => onPick(g.name)}>{g.name}</button></span>)}.</> : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="bhyt-guideline-section"><h3>{title}</h3>{children}</div>;
}

function GroupDetail({ g, docs, pending, glossary, onOpenRule, onOpenTopic }: { g: GuidelineGroup; docs: GuidelineDoc[]; pending: ReturnType<typeof pendingUpdatesFor>; glossary: { term: string; meaning: string }[]; onOpenRule?: (c: string) => void; onOpenTopic?: (c: string) => void }) {
  const outdated = outdatedDocsIn(g.current, docs);
  const terms = glossaryIn([g.plain, g.notes, g.summary, g.template].join(" "), glossary);
  return (
    <div className="bhyt-guideline-detail">
      {pending.map((u) => <p key={u.id} className="alert warning">Đã có văn bản mới {u.doc_no}{u.issued_on ? ` ngày ${u.issued_on.split("-").reverse().join("/")}` : ""}{u.replaces_no && u.scope !== "NEW" ? `, thay ${u.scope === "FULL" ? "toàn bộ" : "một phần"} ${u.replaces_no}` : ""}. Nội dung dưới đây theo văn bản cũ, đang cập nhật; đối chiếu văn bản mới trước khi giải trình.{u.has_file ? <> <a className="table-link" href={`/api/byt-guideline-updates/${u.id}/file`} target="_blank" rel="noreferrer">Mở file</a></> : null}</p>)}
      {outdated.map((d) => <p key={d.no} className="alert warning">{d.no} bị thay {d.status === "replaced" ? "toàn bộ" : "một phần"} bởi {d.replacedBy}{d.scope ? ` (${d.scope})` : ""}.</p>)}
      {g.status !== "full" ? <Section title="Tình trạng"><p>{g.current}</p>{g.searched ? <p className="subline">{g.searched}</p> : null}</Section> : null}
      {g.plain ? <Section title="Hiểu nhanh"><p>{g.plain}</p></Section> : null}
      {g.template ? <Section title="Giải trình mẫu"><p className="bhyt-template">{g.template}</p><p className="subline">Điền vào chỗ trong ngoặc vuông rồi dán vào cột giải trình của file BHXH. <CopyButton text={g.template} /></p>{g.templateRules.length ? <p className="subline">Mẫu này viết cho quy tắc: {g.templateRules.join(", ")}. Quy tắc khác của nhóm có mẫu chung trong “Chi tiết” của dòng cảnh báo.</p> : <p className="subline">Mẫu dùng khi giải trình chỉ định theo phác đồ này; chưa có quy tắc nào của QARICA lấy phác đồ này làm căn cứ.</p>}</Section> : null}
      {g.status === "full" ? <Section title="Văn bản"><p><strong>Hiện hành:</strong> {g.current}</p><p><strong>Văn bản cũ đã bị thay:</strong> {g.old || "—"}</p></Section> : null}
      {g.notes ? <Section title="Điểm cần chú ý khi giám định, giải trình"><p>{g.notes}</p></Section> : null}
      {g.summary && g.status === "full" ? <Section title="Tóm tắt chẩn đoán, điều trị, theo dõi"><p>{g.summary}</p></Section> : null}
      {g.steps.length ? <Section title="Các bước chính">{g.steps.map((s) => <p key={s.doc}><strong>{s.doc}:</strong> {s.text}</p>)}</Section> : null}
      {g.changes || g.changeRows.length ? <Section title="Nội dung thay đổi so với văn bản cũ">{g.changes ? <p>{g.changes}</p> : null}
        {g.changeRows.length ? <div className="table-wrap"><table><thead><tr><th>Mục</th><th>Văn bản cũ</th><th>Văn bản hiện hành</th><th>Ý nghĩa</th></tr></thead><tbody>{g.changeRows.map((r, i) => <tr key={i}><td>{r.important ? <span className="status-badge warning">Quan trọng</span> : null} {r.item}</td><td>{r.old}</td><td>{r.new}</td><td>{r.meaning}{r.affects ? <span className="subline">Ảnh hưởng: {r.affects}</span> : null}</td></tr>)}</tbody></table></div> : null}</Section> : null}
      {g.bhyt ? <Section title="Đề xuất BHYT (quy tắc, chuyên đề, giám định, giải trình)"><p>{g.bhyt}</p></Section> : null}
      {g.clinical ? <Section title="Đề xuất quản trị lâm sàng (chỉ số, audit hồ sơ)"><p>{g.clinical}</p></Section> : null}
      {g.rules.length || g.topics.length ? <Section title="Quy tắc, chuyên đề lấy phác đồ này làm căn cứ">
        {g.rules.length ? <div className="chip-row">{g.rules.map((c) => onOpenRule ? <button key={c} type="button" className="chip" onClick={() => onOpenRule(c)}>{c}</button> : <span key={c} className="chip">{c}</span>)}</div> : null}
        {g.topics.length ? <div className="chip-row" style={{ marginTop: 6 }}>{g.topics.map((c) => onOpenTopic ? <button key={c} type="button" className="chip" onClick={() => onOpenTopic(c)}>Chuyên đề {c}</button> : <span key={c} className="chip">Chuyên đề {c}</span>)}</div> : null}
      </Section> : null}
      {terms.length ? <Section title="Giải nghĩa thuật ngữ trong bài">{terms.map((t) => <p key={t.term}><strong>{t.term}:</strong> {t.meaning}</p>)}</Section> : null}
    </div>
  );
}

function UpdatesList({ updates, canManage, onChanged, groupName }: { updates: ReturnType<typeof useGuidelineData>["updates"]; canManage: boolean; onChanged: () => void; groupName: (id: string) => string }) {
  const [err, setErr] = useState("");
  if (!updates.length) return <p className="empty-state">Chưa có văn bản nào nhập thêm. {canManage ? "Bấm “Thêm văn bản mới” khi Bộ Y tế ban hành phác đồ mới." : ""}</p>;
  return (
    <div className="table-wrap">{err ? <p className="alert error">{err}</p> : null}<table>
      <thead><tr><th>Văn bản</th><th>Thay văn bản</th><th>Nhóm bệnh</th><th>File</th>{canManage ? <th /> : null}</tr></thead>
      <tbody>{updates.map((u) => <tr key={u.id}>
        <td><strong>{u.doc_no}</strong>{u.issued_on ? <span className="subline">{u.issued_on.split("-").reverse().join("/")}</span> : null}<span className="subline">{u.title}</span>{u.note ? <span className="subline">{u.note}</span> : null}</td>
        <td>{u.scope === "NEW" ? "Văn bản mới, không thay" : `${u.scope === "FULL" ? "Thay toàn bộ" : "Thay một phần"} ${u.replaces_no ?? ""}`}{u.scope_note ? <span className="subline">{u.scope_note}</span> : null}</td>
        <td>{u.group_ids.length ? u.group_ids.map(groupName).join("; ") : "—"}</td>
        <td>{u.has_file ? <a className="table-link" href={`/api/byt-guideline-updates/${u.id}/file`} target="_blank" rel="noreferrer">{u.file_name ?? "Mở file"}</a> : "—"}</td>
        {canManage ? <td><button type="button" className="button small tertiary" onClick={async () => { if (!window.confirm(`Gỡ ${u.doc_no} khỏi danh sách? Nhãn "đã bị thay" ở các màn khác cũng gỡ theo.`)) return; const r = await fetch(`/api/byt-guideline-updates?id=${u.id}`, { method: "DELETE" }); if (!r.ok) setErr((await r.json().catch(() => ({}))).error ?? "Không gỡ được."); else onChanged(); }}>Gỡ</button></td> : null}
      </tr>)}</tbody>
    </table></div>
  );
}

function AddDocModal({ groups, onClose, onSaved }: { groups: GuidelineGroup[]; onClose: () => void; onSaved: () => void }) {
  const [scope, setScope] = useState<"FULL" | "PARTIAL" | "NEW">("FULL");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const fd = new FormData(formRef.current!); fd.set("scope", scope); fd.set("group_ids", picked.join(","));
    const r = await fetch("/api/byt-guideline-updates", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Không lưu được."); return; }
    onSaved();
  }
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Thêm văn bản mới">
      <form ref={formRef} className="modal-card" onSubmit={submit}>
        <div className="modal-head"><h2>Thêm văn bản phác đồ mới</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Đóng">✕</button></div>
        <div className="modal-body form-stack">
          <div className="form-grid two">
            <label><span>Số văn bản</span><input name="doc_no" required placeholder="QĐ 1234/QĐ-BYT" /></label>
            <label><span>Ngày ban hành</span><VnDateInput name="issued_on" aria-label="Ngày ban hành" /></label>
            <label className="span-2"><span>Tên văn bản</span><input name="title" required placeholder="Hướng dẫn chẩn đoán và điều trị …" /></label>
          </div>
          <fieldset><legend>Văn bản này thay văn bản cũ nào?</legend>
            <div className="radio-row">{([["FULL", "Thay toàn bộ"], ["PARTIAL", "Thay một phần"], ["NEW", "Văn bản mới, không thay"]] as const).map(([k, t]) => <label key={k}><input type="radio" checked={scope === k} onChange={() => setScope(k)} /> {t}</label>)}</div>
            {scope !== "NEW" ? <div className="form-grid two"><label><span>Số văn bản cũ</span><input name="replaces_no" required placeholder="QĐ 3942/QĐ-BYT" /></label><label><span>Phạm vi thay (bài, chương, điều)</span><input name="scope_note" placeholder={scope === "PARTIAL" ? "Ví dụ: bài hen phế quản; Điều 3" : "Ví dụ: Điều 3"} /></label></div> : null}
          </fieldset>
          <label><span>Nhóm bệnh liên quan</span>
            <select multiple value={picked} onChange={(e) => setPicked([...e.target.selectedOptions].map((o) => o.value))} style={{ minHeight: 140 }}>{groups.filter((g) => g.status === "full").map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
            <small>Giữ Ctrl (hoặc Cmd) để chọn nhiều. Nhóm đang dẫn văn bản cũ được tự nhận ra, không cần chọn.</small></label>
          <label><span>File PDF (tối đa 20 MB)</span><input name="file" type="file" accept="application/pdf" /></label>
          <label><span>Ghi chú</span><textarea name="note" rows={2} placeholder="Ví dụ: hiệu lực từ ngày ký; điểm thay đổi chính" /></label>
          <p className="subline">Lưu xong, mọi quy tắc, chuyên đề, dòng cảnh báo còn dẫn văn bản cũ sẽ hiện nhãn “Văn bản đã bị thay”. Phần tóm tắt và giải trình mẫu của nhóm bệnh cần đọc toàn văn để cập nhật.</p>
          {err ? <p className="alert error">{err}</p> : null}
        </div>
        <div className="modal-footer"><button type="button" className="button secondary" onClick={onClose}>Hủy</button><button type="submit" className="button primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu văn bản"}</button></div>
      </form>
    </div>
  );
}
