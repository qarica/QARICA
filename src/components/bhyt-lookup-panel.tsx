"use client";

import { useEffect, useState } from "react";
import { ISSUE_LABEL, STATUS_LABEL, type FindingStatus, type IssueType } from "@/lib/bhyt-review";
import { TOPIC_ERROR_LABEL } from "@/lib/bhyt-topics";
import { TENDER_STATUS_LABEL, type TenderSummary } from "@/lib/bhyt-vtyt-tender";

type Tech = { code: string; name: string; group_name: string | null; price_bhyt: number | null; approved: string[]; proposed: string[] };
type RuleRow = { item_code: string | null; item_name: string | null; rule_type: "ALLOW" | "DENY"; icd_prefix: string; note: string | null; basis: string | null };
type TopicRow = { code: string | null; name: string; group_name: string | null; error_type: string | null; min_interval_days: number | null; legal_basis: string | null; payment_basis: string | null; deduction_reason: string | null };
type FindRow = { id: string; review_date: string; case_ref: string; patient_code: string | null; issue_type: IssueType; status: FindingStatus; amount_at_risk: number | null; description: string; item_code: string | null; item_name: string | null };
type Result = { techniques: Tech[]; rules: RuleRow[]; topics: TopicRow[]; findings: FindRow[]; vtyt?: TenderSummary[] };

const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
const dmy = (v: string) => v.split("-").reverse().join("/");

/** Tra cứu nhanh, chỉ đọc: một ô tìm duy nhất (mã/tên dịch vụ, mã người bệnh, mã ca). Không ghi gì vào sổ. */
export function BhytLookupPanel() {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRes(null); setErr(""); return; }
    const t = setTimeout(async () => {
      setBusy(true); setErr("");
      try {
        const r = await fetch(`/api/bhyt-review/lookup?q=${encodeURIComponent(term)}`);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Không tra cứu được.");
        setRes(j);
      } catch (e: any) { setErr(e.message); setRes(null); }
      setBusy(false);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const empty = res && !res.techniques.length && !res.rules.length && !res.topics.length && !res.findings.length && !(res.vtyt?.length);
  return (
    <section className="panel">
      <div className="panel-head"><h2>Tra cứu nhanh</h2></div>
      <div className="panel-body">
        <p className="scope-note">Chỉ để xem, <strong>không ghi gì vào sổ rà soát</strong>. Gõ mã hoặc tên dịch vụ kỹ thuật để biết khoa nào được thực hiện, giá, chỉ định ICD, quy tắc khoảng cách giữa các lần; gõ mã người bệnh hoặc mã ca để xem các ca đã ghi nhận. Riêng tra theo mã người bệnh/mã ca có kết quả sẽ được ghi nhật ký truy vết (ai tra mã nào), không ghi nội dung.</p>
        <label className="search-box"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mã/tên dịch vụ, mã người bệnh, mã ca…" aria-label="Tra cứu" /></label>
        {busy ? <p className="tiny" role="status">Đang tra cứu…</p> : null}
        {err ? <div className="alert error">{err}</div> : null}
        {empty ? <div className="empty-state compact">Không tìm thấy kết quả cho “{res?.techniques.length === 0 ? q.trim() : q}”.</div> : null}
        {res?.techniques.length ? (
          <>
            <h3>Danh mục kỹ thuật</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Mã</th><th>Tên kỹ thuật</th><th>Khoa được thực hiện</th><th>Giá BHYT (NQ)</th></tr></thead>
              <tbody>{res.techniques.map((t) => <tr key={t.code}><td>{t.code}</td><td>{t.name}<span className="subline">{t.group_name ?? ""}</span></td><td>{t.approved.length ? t.approved.join(", ") : <span className="text-danger">Chưa khoa nào được duyệt</span>}{t.proposed.length ? <span className="subline">Đề xuất, chưa duyệt: {t.proposed.join(", ")}</span> : null}</td><td>{money(t.price_bhyt)}</td></tr>)}</tbody>
            </table></div>
          </>
        ) : null}
        {res?.vtyt?.length ? (
          <>
            <h3>Vật tư y tế theo danh mục thầu</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Mã / tên vật tư</th><th>Đơn giá thầu / BHYT</th><th>Nhà thầu · hiệu lực</th><th>Quy định thanh toán</th></tr></thead>
              <tbody>{res.vtyt.map((v, i) => <tr key={`${v.code}-${v.valid_from}-${i}`}>
                <td>{v.code}<span className="subline">{v.name ?? ""}</span>{v.ma_hieu_lines.length ? <span className="subline">Mã hiệu: {v.ma_hieu_lines.join(" · ")}</span> : null}{v.facility_code ? <span className="subline">Cơ sở KCB: {v.facility_code}</span> : null}</td>
                <td>{money(v.price)}<span className="subline">BHYT: {money(v.price_bh)}{v.pay_ratio !== null ? ` · tỷ lệ ${v.pay_ratio}%` : ""}{v.unit ? ` / ${v.unit}` : ""}</span></td>
                <td>{v.supplier ?? "—"}<span className="subline">{v.valid_from ? dmy(v.valid_from) : "?"} → {v.valid_to ? dmy(v.valid_to) : "?"}{v.tender_decision ? ` · ${v.tender_decision}${v.tender_package ? ` (${v.tender_package})` : ""}` : ""}</span><span className={`status-badge ${v.status === "ACTIVE" ? "success" : v.status === "EXPIRED" ? "danger" : "warning"}`}>{TENDER_STATUS_LABEL[v.status]}</span></td>
                <td>{v.payment_rule ?? <span className="subline">Không có quy định riêng</span>}{v.dvkt_codes.length ? <span className="subline">DVKT liên quan: {v.dvkt_codes.join(", ")}</span> : null}</td>
              </tr>)}</tbody>
            </table></div>
            <p className="subline">Danh mục thầu chỉ để tra cứu và nhắc rà soát, chưa tự động kết luận sai sót. Một mã có thể có nhiều giai đoạn thầu với giá khác nhau.</p>
          </>
        ) : null}
        {res?.rules.length ? (
          <>
            <h3>Chỉ định / chống chỉ định theo ICD</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Dịch vụ</th><th>Loại</th><th>ICD</th><th>Căn cứ / ghi chú</th></tr></thead>
              <tbody>{res.rules.map((r, i) => <tr key={i}><td>{r.item_name ?? r.item_code}</td><td><span className={`status-badge ${r.rule_type === "DENY" ? "danger" : "success"}`}>{r.rule_type === "DENY" ? "Chống chỉ định" : "Chỉ định"}</span></td><td>{r.icd_prefix}</td><td>{[r.basis, r.note].filter(Boolean).join(" · ") || "—"}</td></tr>)}</tbody>
            </table></div>
          </>
        ) : null}
        {res?.topics.length ? (
          <>
            <h3>Chuyên đề giám định liên quan</h3>
            <ul>{res.topics.map((t, i) => <li key={i}><strong>{t.name}</strong>{t.error_type ? ` (${(TOPIC_ERROR_LABEL as Record<string, string>)[t.error_type] ?? t.error_type})` : ""}{t.min_interval_days ? ` · tối thiểu ${t.min_interval_days} ngày giữa các lần` : ""}{[t.legal_basis, t.payment_basis, t.deduction_reason].filter(Boolean).length ? <span className="subline">{[t.legal_basis, t.payment_basis, t.deduction_reason].filter(Boolean).join(" — ")}</span> : null}</li>)}</ul>
          </>
        ) : null}
        {res?.findings.length ? (
          <>
            <h3>Ca đã ghi nhận trong sổ</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Ngày</th><th>Mã ca</th><th>Sai lệch</th><th>Tiền nguy cơ</th><th>Trạng thái</th></tr></thead>
              <tbody>{res.findings.map((f) => <tr key={f.id}><td>{dmy(f.review_date)}</td><td>{f.case_ref}{f.patient_code ? <span className="subline">Mã BN: {f.patient_code}</span> : null}</td><td>{ISSUE_LABEL[f.issue_type]}<span className="subline">{f.description}</span></td><td>{money(f.amount_at_risk)}</td><td>{STATUS_LABEL[f.status]}</td></tr>)}</tbody>
            </table></div>
          </>
        ) : null}
      </div>
    </section>
  );
}
