"use client";

import { Fragment, useEffect, useState } from "react";
import { NumberedPager as Pager, ResultCount } from "@/components/numbered-pager";
import { DrugPayDetail } from "./pay-conditions";
import type { DrugPayHit } from "@/lib/bhyt-pay-conditions-meta";

type IcdPat = { icd: string; note: string | null };
type Drug = { code: string; active: string; brands: string[]; his_names: string[]; routes: { route: string; hits: DrugPayHit[] }[]; star: boolean; icd_allow: IcdPat[]; icd_deny: IcdPat[]; icd_items: string[] };
type Res = { items: Drug[]; total: number; total_all: number; total_with_condition: number; rows: number; page: number; pageSize: number };

const showIcd = (s: string) => s.replace("~", "–");
const hasCond = (d: Drug) => d.star || d.routes.some((r) => r.hits.length);

function IcdCodes({ title, tone, rows }: { title: string; tone: "success" | "danger"; rows: IcdPat[] }) {
  if (!rows.length) return null;
  return (
    <div className="tc-icd-group">
      <span className={`status-badge ${tone}`}>{title} ({rows.length})</span>
      <ul className={`tc-icd-list${rows.some((r) => r.note) ? "" : " tc-icd-list--codes"}`}>{rows.map((r) => <li key={r.icd}><span className="code-pill">{showIcd(r.icd)}</span>{r.note ? <span className="tc-icd-note">{r.note}</span> : null}</li>)}</ul>
    </div>
  );
}

/** Danh mục thuốc của cơ sở (chỉ xem): tìm theo hoạt chất, tên thuốc, tên HIS, mã; mỗi thuốc mở ra điều kiện thanh toán và ICD. */
export function BhytDrugCatalogPanel() {
  const [q, setQ] = useState("");
  const [onlyCond, setOnlyCond] = useState(false);
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Res | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [openKey, setOpenKey] = useState("");

  useEffect(() => { setPage(1); }, [q, onlyCond]);
  useEffect(() => {
    const t = setTimeout(async () => {
      setBusy(true); setErr("");
      try {
        const r = await fetch(`/api/bhyt-review/drugs?q=${encodeURIComponent(q.trim())}&page=${page}${onlyCond ? "&cond=1" : ""}`);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Không đọc được danh mục thuốc.");
        setRes(j);
      } catch (e: any) { setErr(e.message); setRes(null); }
      setBusy(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, onlyCond, page]);

  const items = res?.items ?? [];
  return (
    <section className="panel">
      <div className="panel-head"><h2>Danh mục thuốc của bệnh viện</h2></div>
      <div className="panel-body">
        <p className="scope-note">Chỉ để xem. Danh mục nạp ở Cấu hình &gt; Dữ liệu tham chiếu, gộp theo hoạt chất. Mở từng thuốc để xem ghi chú điều kiện thanh toán của danh mục thuốc BHYT và mẫu ICD trong bộ quy tắc của bệnh viện.</p>
        <div className="tc-actions bhyt-drug-filters">
          <label className="search-box"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Hoạt chất, tên thuốc, tên trên HIS, mã…" aria-label="Tìm thuốc" /></label>
          <label className="inline-check"><input type="checkbox" checked={onlyCond} onChange={(e) => setOnlyCond(e.target.checked)} /> Chỉ thuốc có điều kiện thanh toán</label>
        </div>
        {res ? <p className="subline">{res.total_all.toLocaleString("vi-VN")} hoạt chất từ {res.rows.toLocaleString("vi-VN")} dòng danh mục; {res.total_with_condition.toLocaleString("vi-VN")} hoạt chất có điều kiện thanh toán{q.trim() ? " (theo chữ đang tìm)" : ""}.</p> : null}
        <ResultCount total={res?.total ?? 0} loading={busy} />
        {err ? <div className="alert error">{err}</div> : null}
        <div className="table-wrap"><table className="bhyt-drug-table bhyt-drug-catalog">
          <thead><tr><th>STT</th><th>Hoạt chất</th><th>Tên thuốc, đường dùng</th><th>Điều kiện thanh toán</th><th>ICD (quy tắc BV)</th><th></th></tr></thead>
          <tbody>{items.map((d, i) => {
            const key = `${d.code}|${d.active}`;
            const open = openKey === key;
            return (
              <Fragment key={key}>
                <tr>
                  <td>{((res?.page ?? 1) - 1) * (res?.pageSize ?? 30) + i + 1}</td>
                  <td>{d.active}<span className="subline">{d.code}</span></td>
                  <td>{d.brands.length ? d.brands.join(", ") : "—"}<span className="subline">{d.routes.map((r) => r.route).join(", ")}</span></td>
                  <td>{d.routes.some((r) => r.hits.length) ? <span className="status-badge warning">Có điều kiện</span> : null}{d.star ? <span className="status-badge info">Hội chẩn (*)</span> : null}{hasCond(d) ? null : <span className="status-badge muted">Không có ghi chú</span>}</td>
                  <td>{d.icd_allow.length || d.icd_deny.length ? <span className="subline">{d.icd_allow.length} chỉ định{d.icd_deny.length ? ` · ${d.icd_deny.length} chống chỉ định` : ""}</span> : <span className="subline">Chưa có</span>}</td>
                  <td><button type="button" className="tc-expand" aria-expanded={open} onClick={() => setOpenKey(open ? "" : key)}>{open ? "Thu gọn ▴" : "Chi tiết ▾"}</button></td>
                </tr>
                {open ? (
                  <tr className="tc-variants"><td colSpan={6}>
                    <dl className="tc-detail">
                      <div className="tc-detail-wide"><dt>Điều kiện thanh toán BHYT</dt><dd>{d.routes.map((r) => <div key={r.route} className="bhyt-drug-route">{d.routes.length > 1 ? <span className="subline">Đường dùng {r.route}</span> : null}<DrugPayDetail hits={r.hits} star={d.star} /></div>)}</dd></div>
                      <div className="tc-detail-wide"><dt>ICD chỉ định / chống chỉ định (quy tắc BHYT của bệnh viện)</dt><dd>{d.icd_allow.length || d.icd_deny.length ? (
                        <div className="tc-icd"><IcdCodes title="Chỉ định" tone="success" rows={d.icd_allow} /><IcdCodes title="Chống chỉ định" tone="danger" rows={d.icd_deny} /><span className="subline">Theo quy tắc của: {d.icd_items.join(", ")}</span></div>
                      ) : "Bộ quy tắc ICD của bệnh viện chưa có mẫu ICD cho thuốc này."}</dd></div>
                      {d.his_names.length ? <div className="tc-detail-wide"><dt>Tên trên HIS</dt><dd>{d.his_names.join("; ")}</dd></div> : null}
                    </dl>
                  </td></tr>
                ) : null}
              </Fragment>
            );
          })}</tbody>
        </table></div>
        {!busy && res && !items.length ? <div className="empty-state compact">{res.rows ? "Không có thuốc khớp bộ lọc." : "Chưa nạp danh mục thuốc của bệnh viện (Cấu hình > Dữ liệu tham chiếu)."}</div> : null}
        {res ? <Pager page={page} total={res.total} pageSize={res.pageSize} onPage={setPage} /> : null}
      </div>
    </section>
  );
}
