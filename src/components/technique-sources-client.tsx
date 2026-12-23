"use client";
import { NumberedPager, ResultCount } from "@/components/numbered-pager";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { SOURCE_TARGETS, SOURCE_TARGET_LABEL, REFERENCE_TARGETS, type SourceTarget } from "@/lib/technique-sources";
import { HIS_DIFF_LABEL, type HisDiff, type HisLineView } from "@/lib/technique-his-lines";

type Stats = Record<string, number>;
type ScopeRow = { id: string; code: string; name: string | null; technique_class: string | null; equiv_code: string | null; his_code: string | null; his_name: string | null; his_price_bhyt: number | null; nq_price_min: number | null; nq_price_max: number | null; nq_price_count: number; variants_total: number; variants_on_portal: number; has_shared: boolean; on_his: boolean; on_portal: boolean; not_portal_reason: "no_shared" | "no_price" | "ready" | null; price_mismatch: boolean; gt_possible?: boolean; his_lines?: number; his_gt_lines?: number };
const REASON_LABEL: Record<string, string> = { no_shared: "Chưa có mã dùng chung QĐ 2010", no_price: "Chưa có giá BHYT theo NQ (PL III.1)", ready: "Đủ điều kiện, cần đẩy bổ sung lên cổng" };
const priceText = (min: number | null, max: number | null, n: number) => (n <= 0 || min === null ? "—" : min === max ? money(min) : `${money(min)} – ${money(max)} (${n} mức)`);

type Variant = { equiv_code: string; variant_name: string | null; in_shared: boolean; price_bhyt: number | null; on_portal: boolean };

// Mọi dòng HIS của kỹ thuật (danh sách chính chỉ hiện dòng giá cao nhất): gây mê / gây tê, giá BHYT so với NQ, giá viện phí, dấu dòng sửa trên QARICA.
function HisLines({ code, colSpan }: { code: string; colSpan: number }) {
  const [lines, setLines] = useState<HisLineView[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { getJson(`/api/technique-catalog/compare/his-lines?code=${encodeURIComponent(code)}`).then((j) => setLines(j.lines)).catch((e) => setErr(e.message)); }, [code]);
  const kindLabel = (k: HisLineView["anesthesia"]) => (k === "GT" ? <span className="status-badge warning">Gây tê (_GT)</span> : k === "GM" ? <span className="status-badge">Gây mê</span> : <span className="subline">—</span>);
  return (
    <tr className="tc-variants"><td colSpan={colSpan}>
      <strong className="tc-sub-title">Các dòng trên HIS{lines ? ` (${lines.length})` : ""}</strong>
      {err ? <span className="text-danger">{err}</span> : !lines ? "Đang tải..." : !lines.length ? <span className="subline">Chưa có dòng HIS nào cho kỹ thuật này.</span> : (
        <table>
          <thead><tr><th>Mã HIS</th><th>Tên trên HIS</th><th>Mã tương đương</th><th>Loại giá</th><th>Giá BHYT</th><th>Giá gây mê theo NQ</th><th>Giá viện phí</th><th>Khoa</th><th>Cần xem</th></tr></thead>
          <tbody>{lines.map((l) => (
            <tr key={l.id}>
              <td><span className="code-pill">{l.code}</span>{l.shown_in_list ? <span className="subline">Đang hiện ở danh sách</span> : null}{l.qarica_only ? <span className="subline text-danger">Chỉ có trên QARICA</span> : l.edited_on_qarica ? <span className="subline text-danger">Đã sửa trên QARICA</span> : null}</td>
              <td>{l.name || "—"}</td>
              <td>{l.ref_code ? <span className="code-pill">{l.ref_code}</span> : "—"}</td>
              <td>{kindLabel(l.anesthesia)}</td>
              <td className="tc-num">{money(l.price_bhyt)}</td>
              <td className="tc-num">{money(l.nq_price)}</td>
              <td className="tc-num">{money(l.price_fee)}</td>
              <td>{l.department_name || "—"}</td>
              <td>{l.flags.length ? l.flags.map((f) => <span key={f} className="subline text-danger">{f}</span>) : <span className="subline">Không</span>}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
      <span className="subline">Giá BHYT chỉ có 2 mức: gây mê (mã không có đuôi) và gây tê (đuôi _GT). Bảng giá NQ không có giá gây tê nên dòng _GT không so được với NQ.</span>
    </td></tr>
  );
}

// Kỹ thuật nhiều biến thể: bấm mở danh sách mã tương đương, tên cụ thể, giá BHYT theo NQ và trạng thái áp cổng của từng biến thể.
function VariantRows({ code, colSpan }: { code: string; colSpan: number }) {
  const [vars, setVars] = useState<Variant[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { getJson(`/api/technique-catalog/compare/variants?code=${encodeURIComponent(code)}`).then((j) => setVars(j.variants)).catch((e) => setErr(e.message)); }, [code]);
  return (
    <tr className="tc-variants"><td colSpan={colSpan}>
      {err ? <span className="text-danger">{err}</span> : !vars ? "Đang tải..." : (
        <table>
          <thead><tr><th>Mã tương đương</th><th>Biến thể (tên cụ thể)</th><th>Giá BHYT theo NQ</th><th>Mã dùng chung QĐ 2010</th><th>Cổng BHYT</th></tr></thead>
          <tbody>{vars.map((v) => (
            <tr key={v.equiv_code}>
              <td><span className="code-pill">{v.equiv_code}</span></td>
              <td>{v.variant_name || "—"}</td>
              <td className="tc-num">{money(v.price_bhyt)}</td>
              <td>{v.in_shared ? "Có" : "Chưa có"}</td>
              <td>{v.on_portal ? <span className="status-badge success">Đã áp</span> : <span className="status-badge danger">Chưa áp</span>}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </td></tr>
  );
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "—");
const money = (n: number | null) => (n === null || n === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(Number(n)));

async function getJson(url: string) {
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Không tải được dữ liệu.");
  return json;
}

type ExceptionRow = { id: string; code: string; name: string | null; detail: string | null };
const EXCEPTION_KINDS = [
  { key: "portal_not_byt", label: "Đã áp cổng BHYT nhưng BYT chưa duyệt" },
  { key: "claimable_not_portal", label: "BYT đã duyệt, có mã dùng chung nhưng chưa áp cổng BHYT" },
];

function ExceptionList({ stats }: { stats: Stats | null }) {
  const [kind, setKind] = useState(EXCEPTION_KINDS[0].key);
  const [rows, setRows] = useState<ExceptionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  useEffect(() => { setPage(1); }, [kind]);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    getJson(`/api/technique-catalog/compare/exceptions?kind=${kind}&page=${page}`)
      .then((j) => { if (alive) { setRows(j.rows); setTotal(j.total); setErr(""); } })
      .catch((e) => { if (alive) setErr(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [kind, page]);
  const counts: Record<string, number | undefined> = stats
    ? { portal_not_byt: stats.portal_total - stats.portal_in_byt, claimable_not_portal: stats.byt_claimable_not_portal }
    : {};
  return (
    <section className="panel">
      <div className="panel-title"><h2>Ngoại lệ theo nguyên tắc BYT duyệt → HIS → cổng BHYT</h2><span>So khóa mã CC.NNNN ở mức Phụ lục 1</span></div>
      <div className="tc-alerts">
        {EXCEPTION_KINDS.map((k) => (
          <button type="button" key={k.key} className={`tc-alert${kind === k.key ? " active" : ""}${counts[k.key] === 0 ? " zero" : ""}`} onClick={() => setKind(k.key)}>
            <strong>{counts[k.key] ?? "—"}</strong><span>{k.label}</span>
          </button>
        ))}
      </div>
      {err ? <div className="alert error">{err}</div> : null}
      <ResultCount total={total} loading={loading} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Mã</th><th>Tên kỹ thuật</th><th>Chi tiết</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td><span className="code-pill">{r.code}</span></td><td>{r.name || "—"}</td><td>{r.detail || "—"}</td></tr>)}</tbody>
        </table>
        {!loading && !rows.length ? <div className="empty-state">Không có kỹ thuật nào trong danh sách này.</div> : null}
        {loading ? <div className="empty-state compact">Đang tải...</div> : null}
      </div>
      <NumberedPager page={page} total={total} pageSize={50} onPage={setPage} />
    </section>
  );
}

const ISSUES: { key: string; label: string }[] = [
  { key: "", label: "Tất cả kỹ thuật BYT đã duyệt" },
  { key: "on_portal", label: "Đã áp cổng BHYT" },
  { key: "not_portal", label: "Chưa áp cổng BHYT" },
  { key: "no_shared", label: "Chưa áp cổng: chưa có mã dùng chung QĐ 2010" },
  { key: "no_price", label: "Chưa áp cổng: có mã dùng chung, chưa có giá BHYT theo NQ" },
  { key: "ready", label: "Chưa áp cổng: đủ mã và giá, cần đẩy bổ sung" },
  { key: "portal_no_price", label: "Đã áp cổng nhưng chưa có giá BHYT theo NQ" },
  { key: "price_mismatch", label: "Giá BHYT trên HIS lệch giá theo NQ" },
  { key: "price_mismatch_gt", label: "Lệch giá NQ: nghi giá GT (gây tê), cần đối chiếu bảng giá GT" },
  { key: "price_mismatch_other", label: "Lệch giá NQ: không nghi giá GT, cần đối chiếu mã/giá trên HIS" },
  { key: "portal_not_his", label: "Đã áp cổng, chưa có trên HIS" },
];

export function TechniqueCompareClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<ScopeRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [issue, setIssue] = useState("");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { const t = setTimeout(() => setDq(q), 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { getJson("/api/technique-catalog/compare").then((j) => setStats(j.stats)).catch((e) => setMsg(e.message)); }, []);
  useEffect(() => { setPage(1); }, [issue, dq]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page) });
      if (issue) sp.set("issue", issue);
      if (dq) sp.set("q", dq);
      const j = await getJson(`/api/technique-catalog/compare/rows?${sp}`);
      setRows(j.rows); setTotal(j.total);
    } catch (e: any) { setMsg(e.message); }
    setLoading(false);
  }, [page, issue, dq]);
  useEffect(() => { load(); }, [load]);

  const [open, setOpen] = useState("");
  const [showExc, setShowExc] = useState(false);
  const s = stats;
  const scope = s?.scope_total ?? 0;
  const empty = s && !s.pl2_total && !s.pl1_total && !scope;
  const cards = s ? [
    { label: "Kỹ thuật BYT đã phê duyệt (phạm vi quản lý)", value: String(scope), sub: `${pct(scope, s.pl1_total)} Phụ lục 1 TT23 (${scope}/${s.pl1_total})` },
    { label: "Đã áp cổng giám định BHYT", value: pct(s.scope_on_portal, scope), sub: `${s.scope_on_portal}/${scope}` },
    { label: "Đã áp cổng và có giá BHYT theo NQ", value: pct(s.scope_portal_priced, scope), sub: `${s.scope_portal_priced}/${scope}` },
    { label: "Biến thể (mã tương đương) đã áp cổng", value: pct(s.scope_variants_on_portal, s.scope_variants_total), sub: `${s.scope_variants_on_portal}/${s.scope_variants_total} biến thể, ${s.scope_multi_variant} kỹ thuật nhiều biến thể` },
    { label: "Đã có trên HIS", value: pct(s.scope_on_his, scope), sub: `${s.scope_on_his}/${scope}` },
    { label: "Mã PL1 đã ánh xạ sang PL2", value: pct(s.pl1_mapped, s.pl1_total), sub: `${s.pl1_mapped}/${s.pl1_total}` },
  ] : [];
  // Chưa áp cổng: tách theo nguyên nhân để biết việc cần làm (xin mã dùng chung, xin giá theo NQ, hay chỉ cần đẩy bổ sung).
  const alerts = s ? [
    { key: "no_shared", label: "Chưa áp cổng: chưa có mã dùng chung QĐ 2010", n: s.scope_no_shared },
    { key: "no_price", label: "Chưa áp cổng: chưa có giá BHYT theo NQ", n: s.scope_no_price },
    { key: "ready", label: "Chưa áp cổng: đủ điều kiện, cần đẩy bổ sung", n: s.scope_ready },
    { key: "portal_no_price", label: "Đã áp cổng nhưng chưa có giá theo NQ", n: s.scope_portal_no_price },
    { key: "price_mismatch_gt", label: "Lệch giá NQ: nghi giá GT (gây tê)", n: s.scope_price_mismatch_gt ?? 0 },
    { key: "price_mismatch_other", label: "Lệch giá NQ: không nghi giá GT", n: (s.scope_price_mismatch ?? 0) - (s.scope_price_mismatch_gt ?? 0) },
  ] : [];

  return (
    <>
      {msg ? <div className="alert error">{msg}</div> : null}
      {empty ? <div className="scope-note">Chưa có dữ liệu đối chiếu. Vào tab <strong>Nhập dữ liệu nguồn</strong> để tải Phụ lục 1, Phụ lục 2 TT23 và danh sách BYT, cổng BHYT, HIS.</div> : null}
      {s ? <div className="scope-note">Phạm vi là {scope} kỹ thuật BYT đã phê duyệt, lấy mã và tên theo TT23 làm gốc rồi ánh xạ ra mã tương đương, HIS và giá; kỹ thuật được duyệt bổ sung sau sẽ cập nhật sau. Chỉ xét giá thanh toán BHYT, không xét giá viện phí.{!s.nq_total ? " Chưa nhập Bảng giá BHYT theo Nghị quyết (Phụ lục III.1) ở tab Nhập dữ liệu nguồn nên chưa xác định được giá." : ""}</div> : null}
      <div className="tc-kpis">{cards.map((c) => <div className="tc-kpi" key={c.label}><span>{c.label}</span><strong>{c.value}</strong><em>{c.sub}</em></div>)}</div>
      <div className="tc-alerts">
        {alerts.map((a) => (
          <button type="button" key={a.key} className={`tc-alert${issue === a.key ? " active" : ""}${a.n ? "" : " zero"}`} onClick={() => setIssue(issue === a.key ? "" : a.key)}>
            <strong>{a.n}</strong><span>{a.label}</span>
          </button>
        ))}
      </div>
      <section className="panel">
        <div className="toolbar">
          <div className="toolbar-left">
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã hoặc tên kỹ thuật (BYT, mã tương đương hoặc mã HIS)..." aria-label="Tìm" /></label>
            <select value={issue} onChange={(e) => setIssue(e.target.value)} aria-label="Vấn đề cần xử lý" className="tc-select tc-select-wide">{ISSUES.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}</select>
          </div>
        </div>
        <ResultCount total={total} loading={loading} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Mã TT23 (PL1)</th><th>Tên kỹ thuật theo TT23</th><th>Mã tương đương</th><th>Cổng BHYT</th><th>Giá BHYT theo NQ</th><th>Trên HIS (mã, tên, giá BHYT)</th></tr></thead>
            <tbody>
              {rows.map((r) => (<Fragment key={r.id}>
                <tr>
                  <td><span className="code-pill">{r.code}</span>{r.variants_total > 1 || (r.his_lines ?? 0) > 1 ? <button type="button" className="tc-expand" onClick={() => setOpen(open === r.code ? "" : r.code)} aria-expanded={open === r.code}>{open === r.code ? "▾" : "▸"} {[(r.his_lines ?? 0) > 1 ? `${r.his_lines} dòng HIS` : "", r.variants_total > 1 ? `${r.variants_total} biến thể` : ""].filter(Boolean).join(" · ")}</button> : null}</td>
                  <td>{r.name || "—"}{r.technique_class ? <span className="subline">{r.technique_class}</span> : null}</td>
                  <td>{r.equiv_code ? <span className="code-pill">{r.equiv_code}</span> : <span className="subline">Chưa có mã dùng chung</span>}</td>
                  <td>{r.on_portal ? <><span className="status-badge success">Đã áp</span>{r.variants_total > 1 ? <span className="subline">{r.variants_on_portal}/{r.variants_total} biến thể</span> : null}</> : <><span className="status-badge danger">Chưa áp</span>{r.not_portal_reason ? <span className="subline">{REASON_LABEL[r.not_portal_reason]}</span> : null}</>}</td>
                  <td className="tc-num">{priceText(r.nq_price_min, r.nq_price_max, r.nq_price_count)}</td>
                  <td>{r.on_his ? <><span className="code-pill">{r.his_code}</span>{r.his_name ? <span className="subline">{r.his_name}</span> : null}<span className={`subline${r.price_mismatch ? " text-danger" : ""}`}>Giá BHYT: {money(r.his_price_bhyt)}{r.price_mismatch ? (r.gt_possible ? " (lệch giá NQ, nghi giá GT)" : " (lệch giá NQ)") : ""}</span>{(r.his_lines ?? 0) > 1 ? <span className="subline">Còn {(r.his_lines ?? 0) - 1} dòng HIS khác{r.his_gt_lines ? `, trong đó ${r.his_gt_lines} dòng gây tê` : ""}: bấm mở để xem</span> : null}</> : <span className="subline">Chưa có trên HIS</span>}</td>
                </tr>
                {open === r.code ? <>{(r.his_lines ?? 0) > 0 ? <HisLines code={r.code} colSpan={6} /> : null}{r.variants_total > 1 ? <VariantRows code={r.code} colSpan={6} /> : null}</> : null}
              </Fragment>))}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Không có kỹ thuật nào khớp bộ lọc.</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <NumberedPager page={page} total={total} pageSize={50} onPage={setPage} />
      </section>
      <details className="tc-fold" onToggle={(e) => setShowExc((e.currentTarget as HTMLDetailsElement).open)}><summary>Xem danh sách ngoại lệ</summary>{showExc ? <ExceptionList stats={stats} /> : null}</details>
    </>
  );
}

export function TechniqueSourceImportClient({ canManage, canReference }: { canManage: boolean; canReference: boolean }) {
  const [target, setTarget] = useState<SourceTarget>(canManage ? "HIS" : "PL2");
  const [sheet, setSheet] = useState("");
  const [preview, setPreview] = useState<{ sheets?: string[]; sheet?: string; columns: string[]; total: number; skipped: number; sample: Record<string, unknown>[]; control?: {message:string;blocked:boolean}; hisDiff?: HisDiff | null } | null>(null);
  const [keepEdited, setKeepEdited] = useState(true);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const targets = SOURCE_TARGETS.filter((t) => (REFERENCE_TARGETS.includes(t) ? canReference : canManage));

  async function send(mode: "preview" | "commit") {
    const file = fileRef.current?.files?.[0];
    if (!file) { setMsg({ tone: "error", text: "Chưa chọn file." }); return; }
    setBusy(true); setMsg(null);
    try {
      const fd = new FormData();
      fd.set("target", target); fd.set("mode", mode); fd.set("file", file); if (sheet) fd.set("sheet", sheet);
      if (target === "HIS") fd.set("keep_edited", keepEdited ? "1" : "0");
      const res = await fetch("/api/technique-catalog/sources/import", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (json.sheets && !sheet) setSheet(json.sheet || "");
      if (!res.ok) { if (json.sheets) setPreview({ sheets: json.sheets, sheet: json.sheet, columns: [], total: 0, skipped: 0, sample: [] }); throw new Error(json.error || "Import không thành công."); }
      if (mode === "preview") setPreview(json);
      else {
        setPreview(null); setSheet(""); if (fileRef.current) fileRef.current.value = "";
        setMsg({ tone: "success", text: target === "MAPPING" ? `Đã ánh xạ ${json.inserted} cặp mã, ${json.missing} cặp không tìm thấy mã tương ứng.` : `Import xong: thêm ${json.inserted}, cập nhật ${json.updated}, bỏ qua ${json.skipped} dòng thiếu dữ liệu.${json.outOfScope ? ` ${json.outOfScope} dòng ngoài danh sách BYT đã duyệt không được lưu.` : ""}${json.kept ? ` Giữ nguyên ${json.kept} dòng đã sửa trên QARICA.` : ""}` });
      }
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  return (
    <section className="panel">
      <div className="panel-title"><h2>Nhập dữ liệu nguồn đối chiếu</h2><span>Excel (.xlsx) hoặc CSV, hàng 1 là tiêu đề cột</span></div>
      {!targets.length ? <div className="empty-state">Tài khoản không có quyền nhập dữ liệu.</div> : (
        <div className="tc-import">
          <label><span>Bước 1 — Loại nguồn</span>
            <select value={target} onChange={(e) => { setTarget(e.target.value as SourceTarget); setPreview(null); setMsg(null); setSheet(""); }}>
              {targets.map((t) => <option key={t} value={t}>{SOURCE_TARGET_LABEL[t]}</option>)}
            </select>
          </label>
          <label><span>Bước 2 — Chọn file</span><input ref={fileRef} type="file" accept=".xlsx,.csv" onChange={() => { setPreview(null); setMsg(null); setSheet(""); }} /></label>
          <div className="scope-note">
            {target === "PL1" || target === "PL2" ? "Cột cần có: Mã, Tên kỹ thuật. Tùy chọn: Chương/Nhóm, Loại PTTT." : null}
            {target === "MAPPING" ? "Cột cần có: Mã Phụ lục 1 và Mã Phụ lục 2 (mỗi dòng một cặp). Phải nhập Phụ lục 1 và 2 trước." : null}
            {target === "NQ_PRICE" ? "Bảng giá thanh toán BHYT theo Nghị quyết (Phụ lục III.1). Cột cần có: Mã tương đương và Mức giá; nên có Mã kỹ thuật TT23, Tên dịch vụ. Chỉ nhập mục A (dịch vụ do quỹ BHYT thanh toán), mục B tự động bị bỏ qua." : null}
            {target === "SHARED_CODES" ? "Danh mục mã dùng chung của Bộ (QĐ 2010/QĐ-BYT). Cột cần có: Mã DVKT dùng chung (MA_DICH_VU) và Mã kỹ thuật theo TT23; nên có Mã tương đương, Tên chương, Tên dịch vụ. Mỗi sheet nhập một lần." : null}
            {target === "BYT_APPROVED" || target === "BHYT_PORTAL" ? "Cột cần có: Mã. Nên có Mã TT23 (hoặc mã tương đương) để ghép chính xác; ô có nhiều mã cách nhau bằng dấu chấm phẩy sẽ được tách thành từng mã. Tùy chọn: Tên, Số quyết định, Ngày." : null}
            {target === "PRACTICE_SCOPE" ? "Phạm vi hành nghề theo Thông tư 32/2023/TT-BYT (Phụ lục V–XVIII). Chọn file có nhiều sheet, mỗi sheet là một chức danh hoặc chuyên khoa, cột DANH MỤC KỸ THUẬT và (nếu có) cột Số TT theo TT 43/21. Dữ liệu dùng chung, chỉ SYSTEM_ADMIN nhập." : null}
            {target === "HIS" ? "Cột cần có: Mã. Nên có Mã TT23/mã tương đương, Giá BHYT, Giá viện phí; tùy chọn: Tên, Khoa. Không đưa dữ liệu bệnh nhân vào file." : null}
            {" "}Nhập lại cùng mã sẽ cập nhật, không xóa dòng nào.
          </div>
          <div className="tc-actions">
            <button type="button" className="button secondary" disabled={busy} onClick={() => send("preview")}>Bước 3 — Xem trước</button>
            <button type="button" className="button primary" disabled={busy || !preview?.columns.length || preview?.control?.blocked} onClick={() => { const d = preview?.hisDiff; const extra = d ? ` ${d.changedCount} dòng sẽ đổi mã/giá/tên.${d.editedChangedCount ? (keepEdited ? ` ${d.editedChangedCount} dòng đã sửa trên QARICA sẽ được giữ nguyên.` : ` ${d.editedChangedCount} dòng đã sửa trên QARICA sẽ bị ghi đè.`) : ""}` : ""; if (window.confirm(`Nhập ${preview?.total ?? 0} dòng vào "${SOURCE_TARGET_LABEL[target]}"? Dòng trùng mã sẽ được cập nhật.${extra} ${preview?.control?.message || ""}`)) send("commit"); }}>Bước 4 — Nhập dữ liệu</button>
          </div>
          {msg ? <div className={`alert ${msg.tone}`}>{msg.text}</div> : null}
          {preview?.sheets && preview.sheets.length > 1 ? (
            <label><span>Sheet trong file</span>
              <select value={sheet} onChange={(e) => { setSheet(e.target.value); setPreview(null); }}>{preview.sheets.map((n) => <option key={n} value={n}>{n}</option>)}</select>
              <small>Đổi sheet rồi bấm Xem trước lại.</small>
            </label>
          ) : null}
          {preview && preview.columns.length ? (
            <div>
              <p className="scope-note">Đọc được <strong>{preview.total}</strong> dòng hợp lệ ({preview.skipped} dòng thiếu dữ liệu). Cột nhận diện: {preview.columns.join(", ")}.</p>
              {preview.control && <p role="status" className={preview.control.blocked?"alert error":"scope-note"}>{preview.control.message}</p>}
              {preview.hisDiff ? <HisDiffPanel diff={preview.hisDiff} keepEdited={keepEdited} onKeepEdited={setKeepEdited} /> : null}
              <div className="table-wrap"><table>
                <thead><tr>{preview.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>{preview.sample.map((r, i) => <tr key={i}>{preview.columns.map((c) => <td key={c}>{String(r[c] ?? "")}</td>)}</tr>)}</tbody>
              </table></div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}

const cell = (field: string, v: string | number | null) => (v === null || v === undefined || v === "" ? "(trống)" : field === "price_bhyt" || field === "price_fee" ? money(Number(v)) : String(v));

// Xem trước khi nhập lại file HIS: dòng nào sẽ đổi mã/giá/tên (dòng đã sửa trên QARICA lên đầu), dòng mới, và dòng có trên QARICA mà không có trong file.
function HisDiffPanel({ diff, keepEdited, onKeepEdited }: { diff: HisDiff; keepEdited: boolean; onKeepEdited: (v: boolean) => void }) {
  return (
    <div className="tc-his-diff">
      <div className="tc-alerts">
        <div className={`tc-alert${diff.changedCount ? "" : " zero"}`}><strong>{diff.changedCount}</strong><span>Dòng sẽ đổi mã, giá hoặc tên</span></div>
        <div className={`tc-alert${diff.editedChangedCount ? " active" : " zero"}`}><strong>{diff.editedChangedCount}</strong><span>Trong đó đã sửa trên QARICA sau lần nhập HIS gần nhất</span></div>
        <div className="tc-alert zero"><strong>{diff.unchangedCount}</strong><span>Dòng giữ nguyên</span></div>
        <div className={`tc-alert${diff.added ? "" : " zero"}`}><strong>{diff.added}</strong><span>Dòng mới{diff.addedOutOfScope ? ` (${diff.addedOutOfScope} dòng ngoài danh sách BYT không lưu)` : ""}</span></div>
        <div className={`tc-alert${diff.missingCount ? "" : " zero"}`}><strong>{diff.missingCount}</strong><span>Có trên QARICA, không có trong file (không bị xóa)</span></div>
      </div>
      {diff.editedChangedCount ? (
        <label className="inline-check"><input type="checkbox" checked={keepEdited} onChange={(e) => onKeepEdited(e.target.checked)} /> Giữ nguyên {diff.editedChangedCount} dòng đã sửa trên QARICA (bỏ cả dòng đó khỏi lần nhập này)</label>
      ) : null}
      {diff.changed.length ? (
        <div className="table-wrap"><table>
          <thead><tr><th>Mã HIS</th><th>Tên</th><th>Thay đổi</th></tr></thead>
          <tbody>{diff.changed.map((c) => (
            <tr key={c.code}>
              <td><span className="code-pill">{c.code}</span>{c.edited_on_qarica ? <span className="subline text-danger">{c.qarica_only ? "Chỉ có trên QARICA" : "Đã sửa trên QARICA"}{keepEdited ? ", sẽ giữ nguyên" : ", sẽ bị ghi đè"}</span> : null}</td>
              <td>{c.name || "—"}</td>
              <td>{c.fields.map((f) => <span key={f.field} className="subline">{HIS_DIFF_LABEL[f.field]}: {cell(f.field, f.old)} → {cell(f.field, f.new)}</span>)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      ) : null}
      {diff.changedCount > diff.changed.length ? <p className="subline">Đang hiện {diff.changed.length}/{diff.changedCount} dòng thay đổi.</p> : null}
      {diff.missing.length ? (
        <details className="tc-fold"><summary>Xem {diff.missingCount} dòng có trên QARICA mà không có trong file</summary>
          <div className="table-wrap"><table>
            <thead><tr><th>Mã HIS</th><th>Tên</th><th>Mã tương đương</th></tr></thead>
            <tbody>{diff.missing.map((m) => <tr key={m.code}><td><span className="code-pill">{m.code}</span>{m.qarica_only ? <span className="subline text-danger">Chỉ có trên QARICA</span> : m.edited_on_qarica ? <span className="subline text-danger">Đã sửa trên QARICA</span> : null}</td><td>{m.name || "—"}</td><td>{m.ref_code || "—"}</td></tr>)}</tbody>
          </table></div>
        </details>
      ) : null}
    </div>
  );
}
