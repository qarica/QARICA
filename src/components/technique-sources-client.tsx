"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SOURCE_TARGETS, SOURCE_TARGET_LABEL, REFERENCE_TARGETS, type SourceTarget } from "@/lib/technique-sources";

type Stats = Record<string, number>;
type HisRow = { id: string; code: string; name: string | null; ref_code: string | null; price_bhyt: number | null; price_fee: number | null; department_name: string | null; matched_appendix: number | null; tt23_codes: string | null; in_byt: boolean; in_portal: boolean; missing_price: boolean; fee_below_bhyt: boolean };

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
      <div className="table-wrap">
        <table>
          <thead><tr><th>Mã</th><th>Tên kỹ thuật</th><th>Chi tiết</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td><span className="code-pill">{r.code}</span></td><td>{r.name || "—"}</td><td>{r.detail || "—"}</td></tr>)}</tbody>
        </table>
        {!loading && !rows.length ? <div className="empty-state">Không có kỹ thuật nào trong danh sách này.</div> : null}
        {loading ? <div className="empty-state compact">Đang tải...</div> : null}
      </div>
      <div className="tc-pager">
        <span>{total} kết quả · trang {page}/{Math.max(1, Math.ceil(total / 50))}</span>
        <button type="button" className="button small secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
        <button type="button" className="button small secondary" disabled={page >= Math.ceil(total / 50)} onClick={() => setPage(page + 1)}>Sau</button>
      </div>
    </section>
  );
}

const ISSUES: { key: string; label: string }[] = [
  { key: "", label: "Tất cả kỹ thuật HIS" },
  { key: "not_byt", label: "Chưa được BYT phê duyệt" },
  { key: "not_portal", label: "Chưa áp cổng giám định BHYT" },
  { key: "missing_price", label: "Thiếu giá BHYT hoặc viện phí" },
  { key: "fee_below_bhyt", label: "Giá viện phí thấp hơn giá BHYT" },
  { key: "pl1_unmapped", label: "Mã Phụ lục 1 chưa có mã Phụ lục 2" },
  { key: "unmatched", label: "Chưa gán được mã TT23" },
];

export function TechniqueCompareClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [rows, setRows] = useState<HisRow[]>([]);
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

  const s = stats;
  const his = s?.his_total ?? 0;
  const empty = s && !s.pl2_total && !s.pl1_total && !his;
  const cards = s ? [
    { label: "Kỹ thuật PL2 TT23 đã có trên HIS", value: pct(s.pl2_in_his, s.pl2_total), sub: `${s.pl2_in_his}/${s.pl2_total}` },
    { label: "Kỹ thuật HIS đã gán mã TT23", value: pct(s.his_on_pl2, his), sub: `${s.his_on_pl2}/${his}` },
    { label: "HIS đã được BYT phê duyệt", value: pct(s.his_in_byt, his), sub: `${s.his_in_byt}/${his}` },
    { label: "HIS đã áp cổng giám định BHYT", value: pct(s.his_in_portal, his), sub: `${s.his_in_portal}/${his}` },
    { label: "Mã PL1 đã ánh xạ sang PL2", value: pct(s.pl1_mapped, s.pl1_total), sub: `${s.pl1_mapped}/${s.pl1_total}` },
    { label: "Kỹ thuật BYT duyệt trong danh mục TT23 PL1", value: pct(s.byt_total, s.pl1_total), sub: `${s.byt_total}/${s.pl1_total}` },
    { label: "Dòng cổng BHYT thuộc kỹ thuật BYT duyệt", value: pct(s.portal_in_byt, s.portal_total), sub: `${s.portal_in_byt}/${s.portal_total}` },
    { label: "Kỹ thuật BYT duyệt có mã dùng chung đã áp cổng", value: pct(s.byt_claimable - s.byt_claimable_not_portal, s.byt_claimable), sub: `${s.byt_claimable - s.byt_claimable_not_portal}/${s.byt_claimable}` },
  ] : [];
  const alerts = s ? [
    { key: "not_byt", label: "Chưa BYT phê duyệt", n: his - s.his_in_byt },
    { key: "not_portal", label: "Chưa lên cổng BHYT", n: his - s.his_in_portal },
    { key: "missing_price", label: `Thiếu giá (BHYT ${s.his_missing_bhyt_price} · viện phí ${s.his_missing_fee_price})`, n: Math.max(s.his_missing_bhyt_price, s.his_missing_fee_price) },
    { key: "fee_below_bhyt", label: "Viện phí < giá BHYT", n: s.his_fee_below_bhyt },
    { key: "pl1_unmapped", label: "Mã PL1 chưa có mã PL2", n: s.his_pl1_unmapped },
    { key: "unmatched", label: "Chưa gán mã TT23", n: s.his_unmatched },
  ] : [];

  return (
    <>
      {msg ? <div className="alert error">{msg}</div> : null}
      {empty ? <div className="scope-note">Chưa có dữ liệu đối chiếu. Vào tab <strong>Nhập dữ liệu nguồn</strong> để tải Phụ lục 1, Phụ lục 2 TT23 và danh sách BYT, cổng BHYT, HIS.</div> : null}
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
            <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mã hoặc tên kỹ thuật HIS..." aria-label="Tìm" /></label>
            <select value={issue} onChange={(e) => setIssue(e.target.value)} aria-label="Vấn đề cần xử lý" className="tc-select tc-select-wide">{ISSUES.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}</select>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Mã HIS</th><th>Tên kỹ thuật</th><th>Mã TT23 (PL2)</th><th>BYT duyệt</th><th>Cổng BHYT</th><th>Giá BHYT</th><th>Giá viện phí</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><span className="code-pill">{r.code}</span></td>
                  <td>{r.name || "—"}{r.department_name ? <span className="subline">{r.department_name}</span> : null}</td>
                  <td>{r.tt23_codes || (r.matched_appendix === 1 ? <span className="status-badge warning">PL1, chưa có PL2</span> : <span className="status-badge danger">Chưa gán</span>)}</td>
                  <td><span className={`status-badge ${r.in_byt ? "success" : "danger"}`}>{r.in_byt ? "Đã duyệt" : "Chưa"}</span></td>
                  <td><span className={`status-badge ${r.in_portal ? "success" : "danger"}`}>{r.in_portal ? "Đã áp" : "Chưa"}</span></td>
                  <td>{money(r.price_bhyt)}</td>
                  <td className={r.fee_below_bhyt ? "text-danger" : ""}>{money(r.price_fee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !rows.length ? <div className="empty-state">Không có kỹ thuật nào khớp bộ lọc.</div> : null}
          {loading ? <div className="empty-state compact">Đang tải...</div> : null}
        </div>
        <div className="tc-pager">
          <span>{total} kết quả · trang {page}/{Math.max(1, Math.ceil(total / 50))}</span>
          <button type="button" className="button small secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
          <button type="button" className="button small secondary" disabled={page >= Math.ceil(total / 50)} onClick={() => setPage(page + 1)}>Sau</button>
        </div>
      </section>
      <ExceptionList stats={stats} />
    </>
  );
}

export function TechniqueSourceImportClient({ canManage, canReference }: { canManage: boolean; canReference: boolean }) {
  const [target, setTarget] = useState<SourceTarget>(canManage ? "HIS" : "PL2");
  const [sheet, setSheet] = useState("");
  const [preview, setPreview] = useState<{ sheets?: string[]; sheet?: string; columns: string[]; total: number; skipped: number; sample: Record<string, unknown>[] } | null>(null);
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
      const res = await fetch("/api/technique-catalog/sources/import", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (json.sheets && !sheet) setSheet(json.sheet || "");
      if (!res.ok) { if (json.sheets) setPreview({ sheets: json.sheets, sheet: json.sheet, columns: [], total: 0, skipped: 0, sample: [] }); throw new Error(json.error || "Import không thành công."); }
      if (mode === "preview") setPreview(json);
      else {
        setPreview(null); setSheet(""); if (fileRef.current) fileRef.current.value = "";
        setMsg({ tone: "success", text: target === "MAPPING" ? `Đã ánh xạ ${json.inserted} cặp mã, ${json.missing} cặp không tìm thấy mã tương ứng.` : `Import xong: thêm ${json.inserted}, cập nhật ${json.updated}, bỏ qua ${json.skipped} dòng thiếu dữ liệu.` });
      }
    } catch (e: any) { setMsg({ tone: "error", text: e.message }); }
    setBusy(false);
  }

  return (
    <section className="panel">
      <div className="panel-title"><h2>Nhập dữ liệu nguồn đối chiếu</h2><span>Excel (.xlsx) hoặc CSV, hàng 1 là tiêu đề cột</span></div>
      {!targets.length ? <div className="empty-state">Tài khoản không có quyền nhập dữ liệu.</div> : (
        <div className="tc-import">
          <label><span>Loại nguồn</span>
            <select value={target} onChange={(e) => { setTarget(e.target.value as SourceTarget); setPreview(null); setMsg(null); setSheet(""); }}>
              {targets.map((t) => <option key={t} value={t}>{SOURCE_TARGET_LABEL[t]}</option>)}
            </select>
          </label>
          <label><span>File</span><input ref={fileRef} type="file" accept=".xlsx,.csv" onChange={() => { setPreview(null); setMsg(null); setSheet(""); }} /></label>
          <div className="scope-note">
            {target === "PL1" || target === "PL2" ? "Cột cần có: Mã, Tên kỹ thuật. Tùy chọn: Chương/Nhóm, Loại PTTT." : null}
            {target === "MAPPING" ? "Cột cần có: Mã Phụ lục 1 và Mã Phụ lục 2 (mỗi dòng một cặp). Phải nhập Phụ lục 1 và 2 trước." : null}
            {target === "SHARED_CODES" ? "Danh mục mã dùng chung của Bộ (QĐ 2010/QĐ-BYT). Cột cần có: Mã DVKT dùng chung (MA_DICH_VU) và Mã kỹ thuật theo TT23; nên có Mã tương đương, Tên chương, Tên dịch vụ. Mỗi sheet nhập một lần." : null}
            {target === "BYT_APPROVED" || target === "BHYT_PORTAL" ? "Cột cần có: Mã. Nên có Mã TT23 (hoặc mã tương đương) để ghép chính xác; ô có nhiều mã cách nhau bằng dấu chấm phẩy sẽ được tách thành từng mã. Tùy chọn: Tên, Số quyết định, Ngày." : null}
            {target === "HIS" ? "Cột cần có: Mã. Nên có Mã TT23/mã tương đương, Giá BHYT, Giá viện phí; tùy chọn: Tên, Khoa. Không đưa dữ liệu bệnh nhân vào file." : null}
            {" "}Nhập lại cùng mã sẽ cập nhật, không xóa dòng nào.
          </div>
          <div className="tc-actions">
            <button type="button" className="button secondary" disabled={busy} onClick={() => send("preview")}>Xem trước</button>
            <button type="button" className="button primary" disabled={busy || !preview?.columns.length} onClick={() => send("commit")}>Nhập dữ liệu</button>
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
