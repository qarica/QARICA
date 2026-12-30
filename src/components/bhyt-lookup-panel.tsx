"use client";

import { useEffect, useState } from "react";
import { ISSUE_LABEL, STATUS_LABEL, type FindingStatus, type IssueType } from "@/lib/bhyt-review";
import { TENDER_STATUS_LABEL, type TenderSummary } from "@/lib/bhyt-vtyt-tender";
import { PAY_TONE_LABEL as TONE_LABEL, paymentConditionRows, type PaymentConditionTech } from "@/lib/bhyt-payment-condition-view";

type Tech = PaymentConditionTech;
type IcdHit = { code: string; allow: RuleRow[]; deny: RuleRow[] };
type RuleRow = { item_code: string | null; item_name: string | null; rule_type: "ALLOW" | "DENY"; icd_prefix: string; note: string | null; basis: string | null };
type FindRow = { id: string; review_date: string; case_ref: string; patient_code: string | null; issue_type: IssueType; status: FindingStatus; amount_at_risk: number | null; description: string; item_code: string | null; item_name: string | null };
type Result = { techniques: Tech[]; rules: RuleRow[]; findings: FindRow[]; vtyt?: TenderSummary[]; icd?: IcdHit | null };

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

  const empty = res && !res.techniques.length && !res.rules.length && !res.findings.length && !(res.vtyt?.length) && !(res.icd && (res.icd.allow.length || res.icd.deny.length));
  return (
    <section className="panel">
      <div className="panel-head"><h2>Tra cứu nhanh</h2></div>
      <div className="panel-body">
        <p className="scope-note">Chỉ để xem, <strong>không ghi gì vào sổ rà soát</strong>. Gõ mã hoặc tên dịch vụ kỹ thuật để xem 5 điều kiện thanh toán BHYT (khoa được thực hiện, mã và giá, chỉ định ICD...); gõ mã ICD (vd I10) để xem dịch vụ nào được chỉ định hay chống chỉ định với mã đó; gõ mã người bệnh hoặc mã ca để xem các ca đã ghi nhận. Riêng tra theo mã người bệnh/mã ca có kết quả sẽ được ghi nhật ký truy vết (ai tra mã nào), không ghi nội dung.</p>
        <label className="search-box"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mã/tên dịch vụ, mã ICD, mã người bệnh, mã ca…" aria-label="Tra cứu" /></label>
        {busy ? <p className="tiny" role="status">Đang tra cứu…</p> : null}
        {err ? <div className="alert error">{err}</div> : null}
        {empty ? <div className="empty-state compact">Không tìm thấy kết quả cho “{res?.techniques.length === 0 ? q.trim() : q}”.</div> : null}
        {res?.techniques.length ? (
          <>
            <h3>Danh mục kỹ thuật</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Mã</th><th>Tên kỹ thuật</th><th>Khoa được thực hiện</th><th>Giá BHYT (NQ)</th></tr></thead>
              <tbody>{res.techniques.map((t) => <tr key={t.code}><td>{t.code}</td><td>{t.name}<span className="subline">{t.group_name ?? ""}</span></td><td>{t.approved.length ? t.approved.join(", ") : <span className="text-danger">Chưa khoa nào được duyệt</span>}{t.proposed.length ? <span className="subline">Đề xuất, chưa duyệt: {t.proposed.join(", ")}</span> : null}</td><td>{t.price_bhyt_max ? <>{money(t.price_bhyt)} đến {money(t.price_bhyt_max)}<span className="subline">Tùy mã tương đương, xem điều kiện 3</span></> : money(t.price_bhyt)}</td></tr>)}</tbody>
            </table></div>
            {res.techniques.map((t) => (
              <details key={`dk-${t.code}`} className="bhyt-pay-conditions" open={res.techniques.length === 1}>
                <summary>5 điều kiện thanh toán BHYT: {t.code} {t.name}</summary>
                <div className="table-wrap"><table className="bhyt-pay-table" data-ui-keep="">
                  <thead><tr><th>Điều kiện</th><th>Trạng thái</th></tr></thead>
                  <tbody>{paymentConditionRows(t).map((r) => <tr key={r.title}><td className="bhyt-pay-cond"><strong>{r.title.replace(/^\d+\.\s*/, "")}</strong><span className="bhyt-pay-detail">{r.detail}</span></td><td><span className={`status-badge ${r.tone === "neutral" ? "muted" : r.tone}`}>{TONE_LABEL[r.tone]}</span></td></tr>)}</tbody>
                </table></div>
              </details>
            ))}
            <p className="subline">Căn cứ: TT 35/2016/TT-BYT Điều 3 (đã sửa bởi TT 39/2024/TT-BYT). Bảng dựng từ dữ liệu đã nạp vào QARICA, chỉ để tra cứu, không kết luận xuất toán.</p>
          </>
        ) : null}
        {res?.icd && (res.icd.allow.length || res.icd.deny.length) ? (
          <>
            <h3>Dịch vụ theo mã ICD {res.icd.code}</h3>
            <div className="table-wrap"><table>
              <thead><tr><th>Dịch vụ</th><th>Loại</th><th>Mẫu ICD</th><th>Căn cứ / ghi chú</th></tr></thead>
              <tbody>{[...res.icd.allow, ...res.icd.deny].map((r, i) => <tr key={`icd-${i}`}><td>{r.item_name ?? r.item_code}{r.item_code && r.item_name ? <span className="subline">{r.item_code}</span> : null}</td><td><span className={`status-badge ${r.rule_type === "DENY" ? "danger" : "success"}`}>{r.rule_type === "DENY" ? "Chống chỉ định" : "Chỉ định"}</span></td><td>{r.icd_prefix}</td><td>{[r.basis, r.note].filter(Boolean).join(" · ") || "—"}</td></tr>)}</tbody>
            </table></div>
            <p className="subline">Mã {res.icd.code} khớp với {res.icd.allow.length} dịch vụ được chỉ định và {res.icd.deny.length} dịch vụ chống chỉ định trong bộ quy tắc ICD của bệnh viện (hiện tối đa 60 dòng mỗi loại).</p>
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
