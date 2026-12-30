"use client";

import { DecisionCell, useDecisionIndex } from "./technique-decision-cell";
import { Icon } from "@/components/icon";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NumberedPager as Pager, ResultCount } from "@/components/numbered-pager";
import { IcdDisclosure } from "./technique-icd";
import { DvktPayDisclosure } from "./pay-conditions";
import type { DvktPayView } from "@/lib/bhyt-pay-conditions-meta";
import type { TechniqueIcd } from "@/lib/technique-icd";
import { TT23_LOOKUP_LABEL, TT23_LOOKUP_STATUSES, TT23_LOOKUP_TONE, type Tt23LookupStatus } from "@/lib/technique-tt23-lookup";

type Row = {
  ref_id: string; code: string; name: string; chapter: string | null; technique_class: string | null;
  catalog_id: string | null; catalog_code: string | null; catalog_active: boolean | null;
  approved_count: number; proposed_count: number; approved_depts: string | null; lookup_status: Tt23LookupStatus; pl2_codes?: string | null; pl1_codes: string | null; shared_codes: string | null; equiv_codes: string | null;
  icd?: TechniqueIcd | null;
  pay_conditions?: DvktPayView[];
};

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

function CodeList({ value }: { value: string | null }) {
  // Mã dùng chung (MA_DICH_VU) và mã tương đương trên cổng BHYT gần như trùng nhau (khác nhau chủ yếu ở hậu tố _BS): gộp 1 cột, bỏ trùng.
  // Mặc định hiện 3 mã đầu; bấm "+n mã" để xem đủ (không chỉ rê chuột, vì màn cảm ứng không rê được).
  const [open, setOpen] = useState(false);
  const codes = Array.from(new Set((value ?? "").split(",").map((c) => c.trim()).filter(Boolean)));
  if (!codes.length) return <>-</>;
  const shown = open ? codes : codes.slice(0, 3);
  const hidden = codes.length - 3;
  return (
    <span>
      {shown.map((c) => <span key={c} className="record-code-pill" style={{ marginRight: 4, display: "inline-block" }}>{c}</span>)}
      {hidden > 0 ? (
        <button type="button" className="tc-more-codes" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? "Thu gọn" : `+${hidden} mã`}</button>
      ) : null}
    </span>
  );
}

export function Tt23LookupClient({ chaptersByAppendix }: { chaptersByAppendix: Record<1 | 2, string[]> }) {
  const decisions=useDecisionIndex();
  const [appendix, setAppendix] = useState<1 | 2>(1);
  const chapters = chaptersByAppendix[appendix];
  const [q, setQ] = useState("");
  const [chapter, setChapter] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [statsBox, setStatsBox] = useState<{ appendix: number; data: Record<string, number> } | null>(null);
  const stats = statsBox && statsBox.appendix === appendix ? statsBox.data : null;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const dq = useDebounced(q);

  useEffect(() => { setPage(1); }, [dq, chapter, status, appendix]);
  useEffect(() => { setChapter(""); }, [appendix]);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    const sp = new URLSearchParams({ page: String(page), appendix: String(appendix) });
    if (dq.trim()) sp.set("q", dq.trim());
    if (chapter) sp.set("chapter", chapter);
    if (status) sp.set("status", status);
    if (!stats) sp.set("stats", "1");
    fetch(`/api/technique-catalog/tt23?${sp}`)
      .then(async (r) => ({ ok: r.ok, json: await r.json().catch(() => ({})) }))
      .then(({ ok, json }) => {
        if (!alive) return;
        if (!ok) { setError(json.error || "Không tải được dữ liệu."); setRows([]); setTotal(0); return; }
        setError(""); setRows(json.items ?? []); setTotal(json.total ?? 0);
        if (json.stats) setStatsBox({ appendix, data: json.stats });
      })
      .catch(() => alive && setError("Không tải được dữ liệu."))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq, chapter, status, page, appendix]);

  const all = stats ? Object.values(stats).reduce((a, b) => a + b, 0) : 0;
  return (
    <section className="panel dvkt-lookup">
      <div className="panel-title"><h2>Bộ danh mục kỹ thuật theo Thông tư 23</h2></div>
      <div className="module-tabs" role="tablist" aria-label="Phụ lục TT23">
        <button type="button" role="tab" aria-selected={appendix === 1} className={appendix === 1 ? "active" : ""} onClick={() => setAppendix(1)}>Phụ lục 1 (mã chương.số)</button>
        <button type="button" role="tab" aria-selected={appendix === 2} className={appendix === 2 ? "active" : ""} onClick={() => setAppendix(2)}>Phụ lục 2 (mã số)</button>
      </div>
      <div className="tc-kpis">
        <div className="tc-kpi"><span>Tổng Phụ lục {appendix}</span><strong>{stats ? all.toLocaleString("vi-VN") : "…"}</strong></div>
        {TT23_LOOKUP_STATUSES.map((s) => (
          <div className="tc-kpi" key={s}><span>{TT23_LOOKUP_LABEL[s]}</span><strong>{stats ? (stats[s] ?? 0).toLocaleString("vi-VN") : "…"}</strong></div>
        ))}
      </div>
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-box"><Icon name="search" size={18}/><input type="search" placeholder="Tìm theo mã hoặc tên kỹ thuật (vd: 18.132, nội soi dạ dày)…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm kỹ thuật" /></div>
          <select value={chapter} onChange={(e) => setChapter(e.target.value)} aria-label="Chương" className="tc-select">
            <option value="">Tất cả chương</option>
            {chapters.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Tình trạng duyệt" className="tc-select">
            <option value="">Mọi tình trạng duyệt</option>
            {TT23_LOOKUP_STATUSES.map((s) => <option key={s} value={s}>{TT23_LOOKUP_LABEL[s]}</option>)}
          </select>
        </div>
      </div>
      {error ? <div className="alert error">{error}</div> : null}
      <ResultCount total={total} loading={loading} />
      <div className="table-wrap">
        <table className="tc-catalog-table">
          <thead><tr><th>Mã PL{appendix}</th><th className="tc-name-col">Tên kỹ thuật</th><th>QĐ QTKT</th><th>Mã dùng chung / tương đương</th><th>Chương</th><th>Loại</th><th>Tình trạng duyệt</th><th>Khoa được duyệt</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ref_id}>
                <td><span className="record-code-pill">{r.code}</span></td>
                <td className="tc-name-col">{r.name}{appendix === 2 ? <small style={{ display: "block" }}>{r.pl1_codes ? `Tương ứng PL1: ${r.pl1_codes}` : "Chưa ánh xạ sang PL1"}</small> : r.pl2_codes ? <small style={{display:"block"}}>Tương ứng PL2: {r.pl2_codes}</small> : null}<DvktPayDisclosure items={r.pay_conditions} /><IcdDisclosure icd={r.icd} /></td>
                <DecisionCell index={decisions} name={r.name} codes={[r.equiv_codes,r.shared_codes].filter(Boolean).join(",")} pl1={appendix===1?r.code:r.pl1_codes||""}/>
                <td><CodeList value={[r.equiv_codes, r.shared_codes].filter(Boolean).join(", ")} /></td>
                <td>{r.chapter || "-"}</td>
                <td>{r.technique_class || "-"}</td>
                <td>
                  <span className={`status-badge ${TT23_LOOKUP_TONE[r.lookup_status]}`}>{TT23_LOOKUP_LABEL[r.lookup_status]}</span>
                  {r.catalog_id && r.catalog_active === false ? <small> · ngưng dùng</small> : null}
                </td>
                <td>{r.lookup_status === "APPROVED" ? (r.approved_depts || "Trong danh mục viện") : r.catalog_id ? <Link href="/technique-catalog/phe-duyet">Đề xuất/duyệt</Link> : "-"}</td>
              </tr>
            ))}
            {!loading && !rows.length && !error ? <tr><td colSpan={8} className="empty-inline">Không có kỹ thuật phù hợp.</td></tr> : null}
            {loading && !rows.length ? <tr><td colSpan={8} className="empty-inline">Đang tải…</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} pageSize={50} onPage={setPage} />
    </section>
  );
}
