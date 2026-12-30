"use client";


import { DecisionCell, useDecisionIndex } from "./technique-decision-cell";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NumberedPager as Pager, ResultCount } from "@/components/numbered-pager";
import { VnDateInput } from "@/components/vn-date-input";
import { csvToRows } from "@/lib/xlsx-rows";
import { readHisSheets } from "@/lib/bhyt-file-read";
import { parseGroupDeptMap, type GroupDeptMapResult } from "@/lib/technique-group-map";
import { IcdSummary } from "./technique-icd";
import { DvktPaySummary } from "./pay-conditions";
import { PaySheetCard } from "./pay-sheet";
import { buildPaySheet } from "@/lib/bhyt-pay-sheet";
import {
  APPROVAL_STATUS_LABEL, TECHNIQUE_CLASSES, TECHNIQUE_CLASS_NONE, TT23_STATUS_LABEL, TT23_STATUSES,
  type ApprovalStatus, type TechniqueApproval, type TechniqueItem, type Tt23Status,
} from "@/lib/technique-catalog";

type Dept = { id: string; name: string; code?: string | null; short_name?: string | null };
const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v));
const APPROVAL_TONE: Record<string, string> = { PROPOSED: "warning", APPROVED: "success", SUSPENDED: "muted", REVOKED: "danger" };

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Thao tác không thành công.");
  return json;
}

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}


/* ───────── QTKT / phác đồ gắn với kỹ thuật ───────── */
type LinkedDoc = { id: string; title: string; document_code: string | null; version_label: string | null; stage: string; review_date: string | null };
function QtktLinks({ techniqueId, canManage, onChanged }: { techniqueId: string; canManage: boolean; onChanged?: () => void }) {
  const [docs, setDocs] = useState<LinkedDoc[] | null>(null);
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [found, setFound] = useState<{ id: string; title: string; document_code: string | null; version_label: string | null }[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const reload = useCallback(async () => {
    try { const j = await call(`/api/technique-catalog/${techniqueId}/documents`, "GET"); setDocs(j.documents); } catch (e: any) { setErr(e.message); }
  }, [techniqueId]);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    if (!canManage || dq.trim().length < 2) { setFound([]); return; }
    call(`/api/technique-catalog/qtkt/documents?q=${encodeURIComponent(dq.trim())}`, "GET").then((j) => setFound(j.documents)).catch(() => setFound([]));
  }, [dq, canManage]);
  async function link(documentId: string) {
    setBusy(true); setErr("");
    try { await call(`/api/technique-catalog/${techniqueId}/documents`, "POST", { document_id: documentId }); setQ(""); setFound([]); await reload(); onChanged?.(); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }
  async function unlink(documentId: string) {
    if (!window.confirm("Bỏ gắn văn bản này khỏi kỹ thuật?")) return;
    setBusy(true); setErr("");
    try { await call(`/api/technique-catalog/${techniqueId}/documents?document_id=${documentId}`, "DELETE"); await reload(); onChanged?.(); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  }
  const effective = (docs ?? []).filter((d) => d.stage === "PUBLISHED");
  return (
    <div className="tc-qtkt">
      {err ? <span className="text-danger">{err}</span> : null}
      {!docs ? "Đang tải..." : docs.length ? (
        <ul>{docs.map((d) => (
          <li key={d.id}>
            <span className={`status-badge ${d.stage === "PUBLISHED" ? "success" : "warning"}`}>{d.stage === "PUBLISHED" ? "Hiệu lực" : "Chưa ban hành"}</span> {d.title}
            <span className="subline">{[d.document_code, d.version_label].filter(Boolean).join(" · ") || "—"}</span>
            {canManage ? <button type="button" className="tc-expand" disabled={busy} onClick={() => unlink(d.id)}>Bỏ gắn</button> : null}
          </li>
        ))}</ul>
      ) : <span className="text-danger">Chưa có QTKT/phác đồ gắn với kỹ thuật này.</span>}
      {docs && docs.length && !effective.length ? <span className="subline text-danger">Chưa có văn bản nào đang hiệu lực.</span> : null}
      {canManage ? (
        <div className="tc-qtkt-add">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm QTKT/phác đồ đã phát hành để gắn (gõ ≥ 2 ký tự)" aria-label="Tìm văn bản để gắn" />
          {found.length ? <ul className="tc-qtkt-found">{found.filter((f) => !(docs ?? []).some((d) => d.id === f.id)).map((f) => <li key={f.id}><button type="button" className="button small secondary" disabled={busy} onClick={() => link(f.id)}>Gắn</button> {f.title}<span className="subline">{[f.document_code, f.version_label].filter(Boolean).join(" · ")}</span></li>)}</ul> : null}
        </div>
      ) : null}
    </div>
  );
}

/* ───────── Danh mục ───────── */
export function TechniqueCatalogClient({ departments, groups, canManage, kpi }: { departments: Dept[]; groups: string[]; canManage: boolean; kpi: { total: number; converted: number; pending: number } }) {
  const decisions=useDecisionIndex();
  const [items, setItems] = useState<TechniqueItem[]>([]);
  const [approvals, setApprovals] = useState<TechniqueApproval[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [tt23, setTt23] = useState("");
  const [cls, setCls] = useState("");
  const [openId, setOpenId] = useState("");
  const [adv, setAdv] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [edit, setEdit] = useState<Partial<TechniqueItem> | null>(null);
  const [propose, setPropose] = useState<TechniqueItem | null>(null);
  const [proposeDepts, setProposeDepts] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dq = useDebounced(q);
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page) });
      if (dq) sp.set("q", dq);
      if (group) sp.set("group", group);
      if (tt23) sp.set("tt23_status", tt23);
      if (cls) sp.set("class", cls);
      const json = await call(`/api/technique-catalog?${sp}`, "GET");
      setItems(json.items); setApprovals(json.approvals); setTotal(json.total);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page, dq, group, tt23, cls]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [dq, group, tt23, cls]);

  async function save() {
    if (!edit) return;
    setBusy(true); setMsg(null);
    try {
      if (edit.id) {
        // Chỉ gửi mã tương đương/giá khi người dùng đã đổi, để không tạo bản ghi HIS từ giá trị chỉ để xem.
        const orig = items.find((i) => i.id === edit.id);
        const body: Record<string, unknown> = { ...edit };
        if ((edit.equiv_code || "") === (orig?.equiv_code || "")) delete body.equiv_code;
        if (String(edit.price_bhyt ?? "") === String(orig?.price_bhyt ?? "")) delete body.price_bhyt;
        delete body.price_fee;
        await call(`/api/technique-catalog/${edit.id}`, "PATCH", body);
      }
      else await call("/api/technique-catalog", "POST", edit);
      setEdit(null); setMsg({ tone: "success", text: "Đã lưu kỹ thuật." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function submitPropose() {
    if (!propose) return;
    setBusy(true); setMsg(null);
    try {
      await call("/api/technique-catalog/approvals", "POST", { technique_id: propose.id, department_ids: proposeDepts });
      setPropose(null); setProposeDepts([]); setMsg({ tone: "success", text: "Đã đề xuất kỹ thuật cho khoa. Chờ phê duyệt ở tab Phê duyệt theo khoa." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function importFile(file: File) {
    setBusy(true); setMsg(null);
    try {
      const rows = csvToRows(await file.text(), true);
      const json = await call("/api/technique-catalog/import", "POST", { rows });
      setMsg({ tone: "success", text: `Import xong: thêm ${json.inserted}, cập nhật ${json.updated}, bỏ qua ${json.skipped} dòng.` }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  const pct = conversionPercent(Number(kpi.converted), Number(kpi.total));
  return (
    <>
      <div className="tc-kpis">
        <div className="tc-kpi"><span>Tổng kỹ thuật đang dùng</span><strong>{kpi.total}</strong></div>
        <div className="tc-kpi"><span>Đã xử lý Phụ lục 2 TT23</span><strong>{kpi.total ? pct.toLocaleString("vi-VN")+"%" : "—"}</strong><em>{Number(kpi.converted).toLocaleString("vi-VN")}/{Number(kpi.total).toLocaleString("vi-VN")}</em></div>
        <div className="tc-kpi"><span>Đề xuất chờ phê duyệt</span><strong>{kpi.pending}</strong></div>
      </div>

      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã, tên hoặc mã TT23..." aria-label="Tìm kỹ thuật" /></label>
            <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Chương kỹ thuật" className="tc-select"><option value="">Tất cả chương</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}</select>
            <button type="button" className="button secondary" aria-expanded={adv || !!tt23 || !!cls} onClick={() => setAdv(!adv)}>Lọc nâng cao{tt23 || cls ? " •" : ""}</button>
            {adv || tt23 || cls ? <><select value={tt23} onChange={(e) => setTt23(e.target.value)} aria-label="Trạng thái TT23" className="tc-select"><option value="">Mọi trạng thái TT23</option>{TT23_STATUSES.map((s) => <option key={s} value={s}>{TT23_STATUS_LABEL[s]}</option>)}</select>
            <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Phân loại PTTT (TT50)" className="tc-select"><option value="">Mọi phân loại PTTT</option>{TECHNIQUE_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}<option value={TECHNIQUE_CLASS_NONE}>Chưa phân loại</option></select></> : null}
          </div>
          {canManage ? (
            <div className="toolbar-left">
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
              <button type="button" className="button secondary" disabled={busy} onClick={() => fileRef.current?.click()}>Import CSV</button>
              <button type="button" className="button primary" onClick={() => setEdit({ tt23_status: "NOT_CONVERTED" })}>Thêm kỹ thuật</button>
            </div>
          ) : null}
        </div>
        <ResultCount total={total} loading={loading} />
        <div className="table-wrap">
          <table className="tc-catalog-table">
            <thead><tr><th>Mã TT23 (PL1)</th><th className="tc-name-col">Tên kỹ thuật theo TT23</th><th>QĐ QTKT</th><th>Mã tương đương</th><th>Chương / phân loại PTTT</th><th>Giá BHYT theo NQ</th><th className="tc-dept-col">Khoa được duyệt</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
            <tbody>
              {items.map((it) => {
                const ap = approvals.filter((a) => a.technique_id === it.id);
                return (
                  <Fragment key={it.id}>
                  <tr className={it.is_active ? "" : "tc-inactive"}>
                    <td><span className="code-pill">{it.code}</span></td>
                    <td className="tc-name-col"><div className="tc-name-row"><div>{it.pl1_name || it.name}{it.pl1_name && it.pl1_name.trim().toLowerCase() !== it.name.trim().toLowerCase() ? <span className="subline" title="Tên đang lưu trong danh mục của bệnh viện">Tên trong danh mục BV: {it.name}</span> : null}{it.is_active ? null : <span className="subline">Ngừng sử dụng</span>}<DvktPaySummary items={it.pay_conditions} /><IcdSummary icd={it.icd} /></div><button type="button" className="tc-expand" aria-expanded={openId === it.id} onClick={() => setOpenId(openId === it.id ? "" : it.id)}>{openId === it.id ? "Thu gọn ▴" : "Chi tiết ▾"}</button></div></td>
                    <DecisionCell index={decisions} name={it.pl1_name||it.name} codes={[it.his_code,it.equiv_code].filter(Boolean).join(",")} pl1={it.code}/>
                    <td>{it.equiv_code ? <span className="code-pill">{it.equiv_code}</span> : "—"}{(it.equiv_count ?? 0) > 1 ? <span className="subline">+{(it.equiv_count ?? 1) - 1} mã khác</span> : null}</td>
                    <td>{it.group_name || "—"}{it.technique_class ? <span className="subline">{it.technique_class}</span> : null}</td>
                    <td className="tc-num">{(it.nq_price_count ?? 0) <= 0 || it.nq_price_min == null ? "—" : it.nq_price_min === it.nq_price_max ? money(it.nq_price_min) : `${money(it.nq_price_min)} – ${money(it.nq_price_max)}`}{(it.nq_price_count ?? 0) > 1 ? <span className="subline">{it.nq_price_count} mức theo mã tương đương</span> : null}</td>
                    <td className="tc-dept-col"><div className="chip-row tc-approved-departments">{ap.length ? ap.map((a) => <span key={a.id} className={`status-badge ${APPROVAL_TONE[a.status]}`} title={APPROVAL_STATUS_LABEL[a.status]}>{deptName.get(a.department_id) || "Khoa"}</span>) : "—"}</div></td>
                    {canManage ? <td><div className="tc-actions"><button type="button" className="button small secondary" onClick={() => setEdit({ ...it })}>Sửa</button><button type="button" className="button small secondary" disabled={!it.is_active} onClick={() => { setPropose(it); setProposeDepts([]); }}>Đề xuất khoa</button></div></td> : null}
                  </tr>
                  {openId === it.id ? (
                    <tr className="tc-variants"><td colSpan={canManage ? 8 : 7}>
                      <dl className="tc-detail">
                        <div><dt>Mã TT23 (PL2)</dt><dd>{it.tt23_code || it.pl2_code ? <span className="code-pill">{it.tt23_code || it.pl2_code}</span> : "—"}{!it.tt23_code && (it.pl2_count ?? 0) > 1 ? <span className="subline">+{(it.pl2_count ?? 1) - 1} mã PL2 khác</span> : null}{it.pl2_name ? <span className="subline" title="Tên theo Phụ lục 2 TT23">{it.pl2_name}</span> : null}{it.tt23_status === "CONVERTED" ? <span className="tc-tick" role="img" aria-label={TT23_STATUS_LABEL[it.tt23_status]} title={TT23_STATUS_LABEL[it.tt23_status]}>✓</span> : <span className={`status-badge ${it.tt23_status === "NOT_APPLICABLE" ? "muted" : "warning"}`}>{TT23_STATUS_LABEL[it.tt23_status]}</span>}</dd></div>
                        <div><dt>Trên HIS (mã, tên, giá BHYT)</dt><dd>{it.his_code ? <><span className="code-pill">{it.his_code}</span>{it.his_name ? <span className="subline">{it.his_name}</span> : null}<span className="subline">Giá BHYT: {money(it.price_bhyt)}</span></> : "—"}</dd></div>
                      <div className="tc-detail-wide"><dt>Phiếu điều kiện thanh toán BHYT</dt><dd><PaySheetCard sheet={buildPaySheet({ kind: "DVKT", code: it.equiv_code || it.code, name: it.pl1_name || it.name,
                        approved: ap.filter((a) => a.status === "APPROVED").map((a) => deptName.get(a.department_id) || "Khoa"), proposed: ap.filter((a) => a.status === "PROPOSED").map((a) => deptName.get(a.department_id) || "Khoa"),
                        price_bhyt: it.nq_price_min ?? it.price_bhyt ?? null, equivs: it.equiv_code ? [{ code: it.equiv_code, name: it.his_name ?? null, price_bhyt: it.nq_price_min ?? it.price_bhyt ?? null, needs_device: !!it.needs_device }] : undefined,
                        pay_conditions: it.pay_conditions, icd_allow: it.icd?.allow ?? [], icd_deny: it.icd?.deny ?? [], icd_hints: it.icd_hints ?? [], companions: it.companions ?? [] })} /><a className="button" href={`/bhyt-review?tab=lookup&tech=${encodeURIComponent(it.code)}`}>Kiểm ca với kỹ thuật này</a></dd></div>
                      <div><dt>QTKT / phác đồ</dt><dd><QtktLinks techniqueId={it.id} canManage={canManage} /></dd></div>
                      </dl>
                    </td></tr>
                  ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {!loading && !items.length ? <div className="empty-state">Chưa có kỹ thuật nào khớp bộ lọc.{canManage ? " Dùng Import CSV (cột Mã, Tên, Nhóm, Loại, Mã TT23) hoặc Thêm kỹ thuật." : ""}</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>

      {edit ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head"><h2>{edit.id ? "Sửa kỹ thuật" : "Thêm kỹ thuật"}</h2></div>
            <div className="modal-body">
              <div className="form-grid two">
                <label><span>Mã kỹ thuật *</span><input value={edit.code || ""} disabled={!!edit.id} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></label>
                <label><span>Chương</span><input list="tc-groups" value={edit.group_name || ""} onChange={(e) => setEdit({ ...edit, group_name: e.target.value })} /><datalist id="tc-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist></label>
                <label className="span-2"><span>Tên kỹ thuật *</span><input value={edit.name || ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
                <label><span>Loại (phân loại PTTT...)</span><input value={edit.technique_class || ""} onChange={(e) => setEdit({ ...edit, technique_class: e.target.value })} /></label>
                <label><span>Mã theo Phụ lục 2 TT23</span><input value={edit.tt23_code || ""} onChange={(e) => setEdit({ ...edit, tt23_code: e.target.value })} /></label>
                {edit.id ? (
                  <>
                    <label><span>Trạng thái chuyển đổi TT23</span><select value={edit.tt23_status || "NOT_CONVERTED"} onChange={(e) => setEdit({ ...edit, tt23_status: e.target.value as Tt23Status })}>{TT23_STATUSES.map((s) => <option key={s} value={s}>{TT23_STATUS_LABEL[s]}</option>)}</select></label>
                    <label className="inline-check"><input type="checkbox" checked={edit.is_active !== false} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} /> Đang sử dụng</label>
                  </>
                ) : null}
                {edit.id ? (
                  <>
                    <label><span>Mã tương đương (cổng BHYT)</span><input value={edit.equiv_code || ""} placeholder="01.0002.1778" onChange={(e) => setEdit({ ...edit, equiv_code: e.target.value })} /></label>
                    <label><span>Giá BHYT trên HIS (đồng)</span><input inputMode="numeric" value={edit.price_bhyt ?? ""} onChange={(e) => setEdit({ ...edit, price_bhyt: e.target.value as unknown as number })} /></label>
                    <p className="subline span-2">Mã tương đương và giá BHYT trên HIS lưu vào nguồn HIS của bệnh viện, dùng cho tra cứu và đối chiếu. Giá theo NQ lấy từ Bảng giá nhập ở tab Nhập dữ liệu nguồn.</p>
                  </>
                ) : null}
                <label className="span-2"><span>Ghi chú</span><textarea rows={2} value={edit.note || ""} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
              </div>
            </div>
            <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setEdit(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !edit.code?.trim() || !edit.name?.trim()} onClick={save}>Lưu</button></div>
          </div>
        </div>
      ) : null}

      {propose ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head"><h2>Đề xuất khoa thực hiện</h2></div>
            <div className="modal-body">
              <p className="scope-note"><strong>{propose.code}</strong> — {propose.name}</p>
              <div className="department-checks">
                {departments.map((d) => <label key={d.id} className="inline-check"><input type="checkbox" checked={proposeDepts.includes(d.id)} onChange={(e) => setProposeDepts(e.target.checked ? [...proposeDepts, d.id] : proposeDepts.filter((x) => x !== d.id))} /> {d.name}</label>)}
              </div>
            </div>
            <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setPropose(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !proposeDepts.length} onClick={submitPropose}>Gửi đề xuất</button></div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ───────── Phê duyệt theo khoa ───────── */
type ApprovalRow = TechniqueApproval & { technique?: { code: string; name: string } | null };
type GroupRow = { group_name: string; techniques: number; approved_any: number; proposed_any: number };
type AssignResult = { dry: boolean; techniques: number; departments: number; pairs: number; existing: number; new: number; status: string };

/** Chia kỹ thuật cho khoa theo chương: chọn chương + các khoa, xem trước số mục mới rồi chia. Có số quyết định thì ghi đã duyệt, để trống thì chờ phê duyệt. */
function AssignByGroupPanel({ departments, onDone }: { departments: Dept[]; onDone: () => void }) {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [group, setGroup] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [ref, setRef] = useState("");
  const [effective, setEffective] = useState("");
  const [result, setResult] = useState<AssignResult | null>(null);
  const [plan, setPlan] = useState<GroupDeptMapResult | null>(null);
  const [planTotal, setPlanTotal] = useState<{ pairs: number; existing: number; new: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  async function readPlan(file: File) {
    setBusy(true); setMsg(null); setPlanTotal(null);
    try {
      const sheets = (await readHisSheets(file)).map((x) => ({ name: x.sheet, rows: x.rows }));
      const r = parseGroupDeptMap(sheets, groups.map((g) => g.group_name), departments);
      if (!r.rows) throw new Error("Không thấy bảng có cột Chương (hoặc Nhóm) và cột Khoa trong file.");
      setPlan(r);
    } catch (e: any) { setPlan(null); setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function runPlan(dry: boolean) {
    if (!plan?.pairs.length) return;
    if (!dry && !window.confirm(`Chia kỹ thuật của ${plan.pairs.length} chương cho các khoa trong bảng${ref.trim() ? ` và ghi ĐÃ PHÊ DUYỆT theo ${ref.trim()}` : " ở trạng thái chờ phê duyệt"}?`)) return;
    setBusy(true); setMsg(null);
    try {
      const total = { pairs: 0, existing: 0, new: 0 };
      for (const p of plan.pairs) {
        const j = await call("/api/technique-catalog/approvals/bulk", "POST", { group_name: p.group_name, department_ids: p.department_ids, approval_ref: ref, effective_date: effective || null, dry });
        total.pairs += j.pairs; total.existing += j.existing; total.new += j.new;
      }
      if (dry) setPlanTotal(total);
      else { setMsg({ tone: "success", text: `Đã chia theo bảng: thêm ${total.new.toLocaleString("vi-VN")} mục (${total.existing.toLocaleString("vi-VN")} mục đã có, giữ nguyên).` }); setPlan(null); setPlanTotal(null); if (fileRef.current) fileRef.current.value = ""; await load(); onDone(); }
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  const load = useCallback(async () => { try { const j = await call("/api/technique-catalog/approvals/bulk", "GET"); setGroups(j.groups ?? []); } catch (e: any) { setMsg({ tone: "error", text: e.message }); } }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = (id: string) => { setResult(null); setPicked((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; }); };
  async function run(dry: boolean) {
    if (group === null || !picked.size) { setMsg({ tone: "error", text: "Chọn chương và ít nhất một khoa/phòng." }); return; }
    if (!dry && !window.confirm(`Chia ${result?.new ?? ""} mục kỹ thuật cho ${picked.size} khoa/phòng${ref.trim() ? ` và ghi ĐÃ PHÊ DUYỆT theo ${ref.trim()}` : " ở trạng thái chờ phê duyệt"}?`)) return;
    setBusy(true); setMsg(null);
    try {
      const j = await call("/api/technique-catalog/approvals/bulk", "POST", { group_name: group, department_ids: [...picked], approval_ref: ref, effective_date: effective || null, dry });
      setResult(j);
      if (!dry) { setMsg({ tone: "success", text: `Đã chia: thêm ${j.new} mục (${j.existing} mục đã có từ trước, giữ nguyên).` }); setResult(null); await load(); onDone(); }
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  return (
    <details className="tc-details">
      <summary>Chia kỹ thuật cho khoa theo chương</summary>
      <p className="subline">Chọn một chương của danh mục và các khoa/phòng được thực hiện. Một kỹ thuật có thể chia cho nhiều khoa. Mục đã có (mọi trạng thái) được giữ nguyên. Việc cấp quyền thực hiện cho từng bác sĩ vẫn làm riêng ở “Phân quyền” theo phạm vi hành nghề.</p>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <label className="field">Cách nhanh: nạp bảng chương → khoa từ Excel (cột “Chương” và cột “Khoa”, khoa ghi tên hoặc mã, nhiều khoa ngăn bằng dấu ;)</label>
      <input ref={fileRef} type="file" accept=".xlsx,.csv" disabled={busy || !groups.length} aria-label="Bảng chương khoa" onChange={(e) => { const f = e.target.files?.[0]; setPlanTotal(null); if (f) void readPlan(f); else setPlan(null); }} />
      {plan ? (
        <div className="subline">
          <p>Khớp {plan.pairs.length} chương với {new Set(plan.pairs.flatMap((p) => p.department_ids)).size} khoa (từ {plan.rows} dòng).{plan.unmatched_groups.length ? ` Chương không khớp danh mục: ${plan.unmatched_groups.join("; ")}.` : ""}{plan.unmatched_departments.length ? ` Khoa không khớp: ${plan.unmatched_departments.join("; ")}.` : ""} Chương/khoa không khớp sẽ bị bỏ qua.</p>
          <div className="tc-actions">
            <button type="button" className="button secondary" disabled={busy || !plan.pairs.length} onClick={() => runPlan(true)}>Xem trước theo bảng</button>
            {planTotal ? <button type="button" className="button primary" disabled={busy || !planTotal.new} onClick={() => runPlan(false)}>Chia {planTotal.new.toLocaleString("vi-VN")} mục mới</button> : null}
          </div>
          {planTotal ? <p>{planTotal.pairs.toLocaleString("vi-VN")} cặp kỹ thuật–khoa; đã có {planTotal.existing.toLocaleString("vi-VN")}, sẽ thêm {planTotal.new.toLocaleString("vi-VN")}. Số quyết định/ngày hiệu lực ở dưới áp cho toàn bộ bảng.</p> : null}
        </div>
      ) : null}
      <label className="field">Hoặc chọn từng chương (nhóm kỹ thuật)</label>
      <select value={group === null ? "" : `g:${group}`} onChange={(e) => { setGroup(e.target.value ? e.target.value.slice(2) : null); setResult(null); }} aria-label="Chương" className="tc-select">
        <option value="">— Chọn chương —</option>
        {groups.map((g) => <option key={g.group_name} value={`g:${g.group_name}`}>{g.group_name || "(chưa có chương)"} — {g.techniques.toLocaleString("vi-VN")} kỹ thuật, {g.approved_any.toLocaleString("vi-VN")} đã duyệt cho ít nhất một khoa</option>)}
      </select>
      <label className="field">Khoa/phòng thực hiện ({picked.size} đã chọn)</label>
      <div className="tc-actions" style={{ flexWrap: "wrap", maxHeight: 180, overflowY: "auto" }}>
        {departments.map((d) => <label key={d.id} className="inline-check"><input type="checkbox" checked={picked.has(d.id)} onChange={() => toggle(d.id)} />{d.name}</label>)}
      </div>
      <label className="field">Số quyết định phê duyệt (để trống nếu chỉ đề xuất, chờ phê duyệt sau)</label>
      <input value={ref} onChange={(e) => { setRef(e.target.value); setResult(null); }} aria-label="Số quyết định" placeholder="Ví dụ 123/QĐ-BV" />
      {ref.trim() ? <><label className="field">Ngày hiệu lực</label><VnDateInput aria-label="Ngày hiệu lực" value={effective} onChange={(e) => setEffective(e.target.value)} /></> : null}
      <div className="tc-actions" style={{ marginTop: 8 }}>
        <button type="button" className="button secondary" disabled={busy} onClick={() => run(true)}>Xem trước</button>
        {result ? <button type="button" className="button primary" disabled={busy || !result.new} onClick={() => run(false)}>Chia {result.new.toLocaleString("vi-VN")} mục mới</button> : null}
      </div>
      {result ? <p className="subline">{result.techniques.toLocaleString("vi-VN")} kỹ thuật × {result.departments} khoa = {result.pairs.toLocaleString("vi-VN")} cặp; đã có {result.existing.toLocaleString("vi-VN")}, sẽ thêm {result.new.toLocaleString("vi-VN")} ở trạng thái {result.status === "APPROVED" ? "ĐÃ PHÊ DUYỆT" : "chờ phê duyệt"}.</p> : null}
    </details>
  );
}

export function TechniqueApprovalsClient({ departments, canManage }: { departments: Dept[]; canManage: boolean }) {
  const [rows, setRows] = useState<ApprovalRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("PROPOSED");
  const [dept, setDept] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [approving, setApproving] = useState<ApprovalRow | null>(null);
  const [ref, setRef] = useState("");
  const [effective, setEffective] = useState("");
  const [busy, setBusy] = useState(false);
  const dq = useDebounced(q);
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page) });
      if (status) sp.set("status", status);
      if (dept) sp.set("department_id", dept);
      if (dq) sp.set("q", dq);
      const json = await call(`/api/technique-catalog/approvals?${sp}`, "GET");
      setRows(json.approvals); setTotal(json.total);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page, status, dept, dq]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, dept, dq]);

  async function act(row: ApprovalRow, action: string, extra: Record<string, unknown> = {}) {
    setBusy(true); setMsg(null);
    try {
      await call(`/api/technique-catalog/approvals/${row.id}`, "PATCH", { action, ...extra });
      setApproving(null); setRef(""); setEffective(""); setMsg({ tone: "success", text: "Đã cập nhật." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  return (
    <>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      {canManage ? <AssignByGroupPanel departments={departments} onDone={load} /> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã hoặc tên kỹ thuật..." aria-label="Tìm" /></label>
            <div className="tc-chips" role="group" aria-label="Trạng thái">{[["PROPOSED", "Chờ duyệt"], ["APPROVED", "Đã duyệt"], ["SUSPENDED", "Tạm dừng"], ["REVOKED", "Thu hồi"], ["", "Tất cả"]].map(([v, l]) => <button key={v || "ALL"} type="button" className={`tc-chip${status === v ? " active" : ""}`} aria-pressed={status === v} onClick={() => setStatus(v)}>{l}</button>)}</div>
            <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Khoa" className="tc-select"><option value="">Tất cả khoa</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          </div>
        </div>
        <ResultCount total={total} loading={loading} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Kỹ thuật</th><th>Khoa</th><th>Trạng thái</th><th>Số quyết định</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><span className="code-pill">{r.technique?.code}</span> {r.technique?.name}</td>
                  <td>{deptName.get(r.department_id) || "—"}</td>
                  <td><span className={`status-badge ${APPROVAL_TONE[r.status]}`}>{APPROVAL_STATUS_LABEL[r.status]}</span></td>
                  <td>{r.approval_ref || "—"}{r.effective_date ? <span className="subline">Hiệu lực {r.effective_date}</span> : null}</td>
                  {canManage ? (
                    <td><div className="tc-actions">
                      {(r.status === "PROPOSED" || r.status === "SUSPENDED") ? <button type="button" className="button small primary" disabled={busy} onClick={() => { setApproving(r); setRef(r.approval_ref || ""); }}>Phê duyệt</button> : null}
                      {r.status === "PROPOSED" ? <button type="button" className="button small danger" disabled={busy} onClick={() => { if (window.confirm("Từ chối đề xuất này?")) act(r, "reject"); }}>Từ chối</button> : null}
                      {r.status === "APPROVED" ? <button type="button" className="button small secondary" disabled={busy} onClick={() => { if (window.confirm("Tạm dừng phê duyệt này?")) act(r, "suspend"); }}>Tạm dừng</button> : null}
                      {(r.status === "APPROVED" || r.status === "SUSPENDED") ? <button type="button" className="button small danger" disabled={busy} onClick={() => { if (window.confirm("Thu hồi phê duyệt này? Khoa sẽ không còn được thực hiện kỹ thuật này.")) act(r, "revoke"); }}>Thu hồi</button> : null}
                      {r.status === "REVOKED" ? <button type="button" className="button small secondary" disabled={busy} onClick={() => act(r, "reopen")}>Đề xuất lại</button> : null}
                    </div></td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Không có mục nào.</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>
      {approving ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head"><h2>Phê duyệt kỹ thuật cho khoa</h2></div>
            <div className="modal-body">
              <p className="scope-note"><strong>{approving.technique?.code}</strong> — {approving.technique?.name} · {deptName.get(approving.department_id)}</p>
              <div className="form-grid two">
                <label><span>Số quyết định phê duyệt *</span><input value={ref} onChange={(e) => setRef(e.target.value)} /></label>
                <label><span>Ngày hiệu lực</span><VnDateInput aria-label="Ngày hiệu lực" value={effective} onChange={(e) => setEffective(e.target.value)} /></label>
              </div>
            </div>
            <div className="modal-footer"><button type="button" className="button secondary" onClick={() => setApproving(null)}>Hủy</button><button type="button" className="button primary" disabled={busy || !ref.trim()} onClick={() => act(approving, "approve", { approval_ref: ref, effective_date: effective || undefined })}>Phê duyệt</button></div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ───────── Chuẩn hóa TT23 ───────── */
export function TechniqueTt23Client({ progress, canManage }: { progress: { group_name: string | null; total: number; converted: number; not_applicable: number }[]; canManage: boolean }) {
  const [items, setItems] = useState<TechniqueItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const router = useRouter();
  const [showDone, setShowDone] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const json = await call(`/api/technique-catalog?tt23_status=NOT_CONVERTED&page=${page}`, "GET");
      setItems(json.items); setTotal(json.total);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setLoading(false);
  }, [page]);
  useEffect(() => { load(); }, [load]);

  async function convert(it: TechniqueItem) {
    setMsg(null);
    try {
      await call(`/api/technique-catalog/${it.id}`, "PATCH", { tt23_code: drafts[it.id], tt23_status: "CONVERTED" });
      setMsg({ tone: "success", text: `Đã chuyển đổi ${it.code}.` }); await load(); router.refresh();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }
  async function markNa(it: TechniqueItem) {
    setMsg(null);
    if (!window.confirm(`Đánh dấu ${it.code} là "Không áp dụng" Phụ lục 2 TT23?`)) return;
    try { await call(`/api/technique-catalog/${it.id}`, "PATCH", { tt23_status: "NOT_APPLICABLE" }); await load(); router.refresh(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }

  const rowInfo = (p: (typeof progress)[number]) => { const done = Number(p.converted) + Number(p.not_applicable); const pct = conversionPercent(done, Number(p.total)); return { done, pct }; };
  const renderRow = (p: (typeof progress)[number]) => {
    const { done, pct } = rowInfo(p);
    return (
      <div className="tc-progress-row" key={p.group_name ?? "__none"}>
        <span className="tc-progress-name">{p.group_name || "Chưa phân chương"}</span>
        <span className="progress-track"><span style={{ width: `${pct}%` }} /></span>
        <span className="tc-progress-num">{done}/{p.total} · {pct.toLocaleString("vi-VN")}%</span>
      </div>
    );
  };
  const pendingGroups = progress.filter((p) => rowInfo(p).pct < 100).sort((x, y) => rowInfo(x).pct - rowInfo(y).pct);
  const doneGroups = progress.filter((p) => rowInfo(p).pct >= 100);
  const sum = progress.reduce((s, p) => ({ total: s.total + Number(p.total), done: s.done + Number(p.converted) + Number(p.not_applicable) }), { total: 0, done: 0 });
  return (
    <>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="panel-title"><h2>Tiến độ chuyển đổi sang Phụ lục 2 Thông tư 23</h2><span>{sum.done}/{sum.total} kỹ thuật đã xử lý</span></div>
        <div className="tc-progress">
          {progress.length ? (
            <>
              {pendingGroups.length ? pendingGroups.map(renderRow) : <div className="empty-state compact">Tất cả {progress.length} chương đã xử lý xong.</div>}
              {doneGroups.length ? <button type="button" className="tc-expand" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>{showDone ? "▾ Ẩn" : "▸ Xem"} {doneGroups.length} chương đã hoàn tất</button> : null}
              {showDone ? doneGroups.map(renderRow) : null}
            </>
          ) : <div className="empty-state compact">Chưa có kỹ thuật nào trong danh mục.</div>}
        </div>
      </section>
      <section className="panel">
        <div className="panel-title"><h2>Kỹ thuật chưa chuyển đổi</h2><span>{total} kỹ thuật</span></div>
        <ResultCount total={total} loading={loading} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Mã</th><th>Tên kỹ thuật</th><th>Chương</th>{canManage ? <th>Mã Phụ lục 2 TT23</th> : null}</tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td><span className="code-pill">{it.code}</span></td>
                  <td>{it.name}</td>
                  <td>{it.group_name || "—"}</td>
                  {canManage ? <td><div className="tc-actions"><input className="tc-inline-input" value={drafts[it.id] ?? ""} placeholder="Nhập mã TT23" onChange={(e) => setDrafts({ ...drafts, [it.id]: e.target.value })} aria-label={`Mã TT23 cho ${it.code}`} /><button type="button" className="button small primary" disabled={!(drafts[it.id] || "").trim()} onClick={() => convert(it)}>Chuyển đổi</button><button type="button" className="button small secondary" onClick={() => markNa(it)}>Không áp dụng</button></div></td> : null}
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !items.length ? <div className="empty-state">Đã chuyển đổi hết danh mục.</div> : null}
        </div>
        <Pager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>
    </>
  );
}

/* ───────── Phân quyền bác sĩ ───────── */
type Priv = { id: string; technique_id: string; status: "GRANTED" | "REVOKED"; decision_ref: string | null; granted_at: string; note?: string | null; department_approval: string | null; technique: { code: string; name: string } };
// Cấu hình phạm vi hành nghề mặc định của khoa/phòng (dùng khi hồ sơ bác sĩ chưa tự đặt chức danh) và thống kê danh mục TT 32/2023 đã nhập.
function PracticeScopePanel({ departments, canManage }: { departments: Dept[]; canManage: boolean }) {
  const [info, setInfo] = useState<{ professions: { code: string; label: string }[]; stats: { profession: string; specialty: string; items: number; matched: number }[]; departments: { department_id: string; profession: string; specialty: string }[] } | null>(null);
  const [dept, setDept] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { call("/api/technique-catalog/practice-scope", "GET").then(setInfo).catch((e) => setMsg({ tone: "error", text: e.message })); }, []);
  useEffect(() => { setPicked((info?.departments ?? []).filter((d) => d.department_id === dept).map((d) => `${d.profession}|${d.specialty}`)); }, [dept, info]);
  const options = useMemo(() => {
    const out: { key: string; label: string }[] = [];
    for (const p of info?.professions ?? []) {
      if (p.code !== "BS_CHUYEN_KHOA") out.push({ key: `${p.code}|`, label: p.label });
      else for (const x of new Set((info?.stats ?? []).filter((s) => s.profession === p.code && s.specialty).map((s) => s.specialty))) out.push({ key: `${p.code}|${x}`, label: `${p.label}: ${x}` });
    }
    return out;
  }, [info]);
  const total = (info?.stats ?? []).reduce((a, b) => a + Number(b.items), 0);
  const matched = (info?.stats ?? []).reduce((a, b) => a + Number(b.matched), 0);
  async function save() {
    setBusy(true); setMsg(null);
    try {
      const scopes = picked.map((k) => { const [profession, specialty] = k.split("|"); return { profession, specialty }; });
      await call("/api/technique-catalog/practice-scope/departments", "PUT", { department_id: dept, scopes });
      setInfo((cur) => cur ? { ...cur, departments: [...cur.departments.filter((d) => d.department_id !== dept), ...scopes.map((x) => ({ department_id: dept, ...x }))] } : cur);
      setMsg({ tone: "success", text: "Đã lưu phạm vi hành nghề của khoa/phòng." });
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  return (
    <section className="panel">
      <div className="panel-head"><h3>Phạm vi hành nghề theo khoa/phòng (TT 32/2023)</h3></div>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <div className="scope-note">{total ? `Danh mục phạm vi đã nhập: ${total} mục, ${matched} mục (${Math.round((matched / total) * 1000) / 10}%) khớp Phụ lục 1 TT23 theo mã TT43 hoặc tên.` : "Chưa nhập danh mục phạm vi hành nghề. SYSTEM_ADMIN nhập ở tab Nhập dữ liệu nguồn (Phụ lục V–XVIII TT 32/2023)."} Kỹ thuật ngoài phạm vi chỉ cảnh báo và yêu cầu ghi lý do, không chặn cứng.</div>
      <div className="tc-grant">
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Khoa/phòng" className="tc-select tc-select-wide">
          <option value="">Chọn khoa/phòng...</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      {dept ? (
        <>
          <select multiple value={picked} onChange={(e) => setPicked([...e.target.selectedOptions].map((o) => o.value))} disabled={!canManage} aria-label="Chức danh/chuyên khoa của khoa" className="tc-select tc-select-wide tc-multi">
            {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
          {canManage ? <div className="tc-grant"><button type="button" className="button primary" disabled={busy} onClick={save}>Lưu phạm vi của khoa</button></div> : null}
        </>
      ) : null}
    </section>
  );
}

export function TechniquePrivilegesClient({ initialCredentialId = "", credentials, departments, canManage }: { initialCredentialId?: string; credentials: { id: string; full_name: string; department_id: string | null; professional_title: string | null; practice_profession?: string | null; practice_specialties?: string[] | null }[]; departments: Dept[]; canManage: boolean }) {
  const [cid, setCid] = useState(initialCredentialId);
  const [credQ, setCredQ] = useState("");
  const [techQ, setTechQ] = useState("");
  const dTechQ = useDebounced(techQ);
  const [privs, setPrivs] = useState<Priv[]>([]);
  const [deptId, setDeptId] = useState<string | null>(null);
  const [options, setOptions] = useState<{ id: string; technique: { code: string; name: string } | null; technique_id: string }[]>([]);
  const [pick, setPick] = useState("");
  const [decision, setDecision] = useState("");
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const deptName = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);
  const cred = credentials.find((c) => c.id === cid);
  // Phạm vi hành nghề (TT 32/2023): chức danh/chuyên khoa của hồ sơ, trạng thái từng kỹ thuật và lý do khi giao ngoài phạm vi.
  const [scopeInfo, setScopeInfo] = useState<{ professions: { code: string; label: string }[]; stats: { profession: string; specialty: string; items: number; matched: number }[] } | null>(null);
  const [profession, setProfession] = useState("");
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [justification, setJustification] = useState("");
  useEffect(() => { call("/api/technique-catalog/practice-scope", "GET").then(setScopeInfo).catch(() => {}); }, []);
  useEffect(() => { setProfession(cred?.practice_profession ?? ""); setSpecialties(cred?.practice_specialties ?? []); setStatuses({}); }, [cred]);
  const specialtyList = useMemo(() => [...new Set((scopeInfo?.stats ?? []).filter((x) => x.profession === "BS_CHUYEN_KHOA" && x.specialty).map((x) => x.specialty))], [scopeInfo]);
  async function saveScope() {
    setBusy(true); setMsg(null);
    try {
      await call("/api/technique-catalog/practice-scope/credentials", "PUT", { credential_id: cid, profession, specialties });
      if (cred) { cred.practice_profession = profession || null; cred.practice_specialties = specialties; }
      setStatuses({}); setMsg({ tone: "success", text: "Đã lưu phạm vi hành nghề." });
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  const load = useCallback(async () => {
    if (!cid) { setPrivs([]); setOptions([]); return; }
    try {
      const json = await call(`/api/technique-catalog/privileges?credential_id=${cid}`, "GET");
      setPrivs(json.privileges); setDeptId(json.department_id);
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
  }, [cid]);
  useEffect(() => { load(); }, [load]);
  // Danh sách kỹ thuật khoa đã được duyệt: tìm theo mã/tên (không chỉ 50 dòng đầu).
  useEffect(() => {
    if (!cid || !deptId) { setOptions([]); return; }
    let live = true;
    (async () => {
      try {
        const sp = new URLSearchParams({ status: "APPROVED", department_id: deptId, page: "1" });
        if (dTechQ.trim()) sp.set("q", dTechQ.trim());
        const ap = await call(`/api/technique-catalog/approvals?${sp}`, "GET");
        if (!live) return;
        setOptions(ap.approvals);
        const ids = (ap.approvals as { technique_id: string }[]).map((a) => a.technique_id).slice(0, 200).join(",");
        const chk = ids ? await call(`/api/technique-catalog/practice-scope/check?credential_id=${cid}&technique_ids=${ids}`, "GET").catch(() => null) : null;
        if (live) setStatuses(chk?.statuses ?? {});
      } catch (e: any) { if (live) setMsg({ tone: "error", text: e.message }); }
    })();
    return () => { live = false; };
  }, [cid, deptId, dTechQ, privs.length]);

  const grantedIds = new Set(privs.filter((p) => p.status === "GRANTED").map((p) => p.technique_id));
  async function grant() {
    setBusy(true); setMsg(null);
    try {
      await call("/api/technique-catalog/privileges", "POST", { technique_id: pick, credential_id: cid, decision_ref: decision || undefined, scope_justification: justification || undefined });
      setPick(""); setDecision(""); setJustification(""); setMsg({ tone: "success", text: "Đã cấp quyền kỹ thuật." }); await load();
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }
  async function revoke(p: Priv) {
    setBusy(true); setMsg(null);
    try { await call(`/api/technique-catalog/privileges/${p.id}`, "PATCH", {}); setMsg({ tone: "success", text: "Đã thu hồi quyền." }); await load(); } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  return (
    <>
      {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={credQ} onChange={(e) => setCredQ(e.target.value)} placeholder="Tìm bác sĩ theo tên hoặc khoa..." aria-label="Tìm bác sĩ" /></label>
            <select value={cid} onChange={(e) => { setCid(e.target.value); setMsg(null); setTechQ(""); }} aria-label="Chọn bác sĩ" className="tc-select tc-select-wide">
              <option value="">Chọn bác sĩ / nhân viên y tế...</option>
              {credentials.filter((c) => c.id === cid || !credQ.trim() || `${c.full_name} ${c.department_id ? deptName.get(c.department_id) || "" : ""}`.toLowerCase().includes(credQ.trim().toLowerCase())).map((c) => <option key={c.id} value={c.id}>{c.full_name}{c.department_id ? ` — ${deptName.get(c.department_id) || ""}` : ""}</option>)}
            </select>
            {cred ? <Link className="button tertiary small" href={`/practitioner-credentials?q=${encodeURIComponent(cred.full_name)}`}>Xem hồ sơ năng lực →</Link> : null}
          </div>
        </div>
        {!cid ? <div className="empty-state">Chọn một người để xem và cấp quyền thực hiện kỹ thuật.</div> : null}
        {cid && !deptId ? <div className="alert error tc-margin">Hồ sơ này chưa gắn khoa/phòng nên chưa thể cấp quyền kỹ thuật. Cập nhật khoa ở Hồ sơ năng lực hành nghề.</div> : null}
        {cid ? (
          <details className="tc-details">
            <summary>Phạm vi hành nghề: {(scopeInfo?.professions ?? []).find((x) => x.code === profession)?.label || "theo phạm vi của khoa"}{profession === "BS_CHUYEN_KHOA" && specialties.length ? ` (${specialties.join(", ")})` : ""} — bấm để xem/sửa</summary>
          <div className="tc-grant">
            <select value={profession} onChange={(e) => setProfession(e.target.value)} disabled={!canManage} aria-label="Chức danh hành nghề" className="tc-select tc-select-wide">
              <option value="">Chức danh hành nghề: theo phạm vi của khoa</option>
              {(scopeInfo?.professions ?? []).map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
            </select>
            {profession === "BS_CHUYEN_KHOA" ? <select multiple value={specialties} onChange={(e) => setSpecialties([...e.target.selectedOptions].map((o) => o.value))} disabled={!canManage} aria-label="Chuyên khoa được cấp chứng chỉ" className="tc-select tc-select-wide">{specialtyList.map((x) => <option key={x} value={x}>{x}</option>)}</select> : null}
            {canManage ? <button type="button" className="button" disabled={busy} onClick={saveScope}>Lưu phạm vi hành nghề</button> : null}
          </div>
          </details>
        ) : null}
        {cid && deptId && canManage ? (
          <div className="tc-grant">
            <label className="search-box"><input value={techQ} onChange={(e) => setTechQ(e.target.value)} placeholder="Tìm kỹ thuật theo mã hoặc tên..." aria-label="Tìm kỹ thuật cần cấp" /></label>
            <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Kỹ thuật" className="tc-select tc-select-wide">
              <option value="">Chọn kỹ thuật khoa {cred ? deptName.get(deptId) : ""} đã được duyệt...</option>
              {options.filter((o) => !grantedIds.has(o.technique_id)).map((o) => <option key={o.id} value={o.technique_id}>{o.technique?.code} — {o.technique?.name}{statuses[o.technique_id] === "OUT_OF_SCOPE" ? " (ngoài phạm vi hành nghề)" : ""}</option>)}
            </select>
            {statuses[pick] === "OUT_OF_SCOPE" ? <input className="tc-inline-input" value={justification} onChange={(e) => setJustification(e.target.value)} placeholder="Lý do giao kỹ thuật ngoài phạm vi (bắt buộc)" aria-label="Lý do ngoài phạm vi" /> : null}
            <input className="tc-inline-input" value={decision} onChange={(e) => setDecision(e.target.value)} placeholder="Số quyết định phân quyền" aria-label="Số quyết định" />
            <button type="button" className="button primary" disabled={busy || !pick} onClick={grant}>Cấp quyền</button>
          </div>
        ) : null}
        {cid ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Kỹ thuật</th><th>Quyền</th><th>Hiệu lực</th><th>Số quyết định</th>{canManage ? <th>Thao tác</th> : null}</tr></thead>
              <tbody>
                {privs.map((p) => {
                  const effective = p.status === "GRANTED" && p.department_approval === "APPROVED";
                  return (
                    <tr key={p.id}>
                      <td><span className="code-pill">{p.technique.code}</span> {p.technique.name}{p.note?.includes("Ngoài phạm vi hành nghề") ? <span className="subline">{p.note}</span> : null}</td>
                      <td><span className={`status-badge ${p.status === "GRANTED" ? "success" : "muted"}`}>{p.status === "GRANTED" ? "Đã cấp" : "Đã thu hồi"}</span></td>
                      <td>{p.status !== "GRANTED" ? "—" : effective ? <span className="status-badge success">Có hiệu lực</span> : <span className="status-badge danger" title="Khoa không còn được duyệt kỹ thuật này">Khoa chưa còn được duyệt</span>}</td>
                      <td>{p.decision_ref || "—"}</td>
                      {canManage ? <td>{p.status === "GRANTED" ? <button type="button" className="button small danger" disabled={busy} onClick={() => { if (window.confirm(`Thu hồi quyền ${p.technique.code} của người này?`)) revoke(p); }}>Thu hồi</button> : null}</td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!privs.length ? <div className="empty-state">Chưa cấp quyền kỹ thuật nào.</div> : null}
          </div>
        ) : null}
      </section>
      <details className="tc-details tc-details-panel"><summary>Cấu hình phạm vi hành nghề mặc định của khoa/phòng</summary><PracticeScopePanel departments={departments} canManage={canManage} /></details>
    </>
  );
}

function conversionPercent(done: number, total: number) {
  if (!total) return 0;
  return done === total ? 100 : Math.min(99.99, Math.round(done / total * 10000) / 100);
}
