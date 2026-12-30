"use client";

import { useEffect, useState } from "react";
import { ISSUE_LABEL, STATUS_LABEL, type FindingStatus, type IssueType } from "@/lib/bhyt-review";
import type { TenderSummary } from "@/lib/bhyt-vtyt-tender";
import type { PaymentConditionTech } from "@/lib/bhyt-payment-condition-view";
import { PaySheetCard } from "./pay-sheet";
import { buildPaySheet, drugToSheet, techToSheet, vtytToSheet, type IcdPat as SheetIcdPat, type CompanionVtyt } from "@/lib/bhyt-pay-sheet";
import type { DvktPayView, DrugPayHit } from "@/lib/bhyt-pay-conditions-meta";
import type { DrugPayItem } from "@/lib/bhyt-drug-pay-conditions.generated";

type Tech = PaymentConditionTech & { pay_conditions?: DvktPayView[]; icd_allow?: SheetIcdPat[]; icd_deny?: SheetIcdPat[]; companions?: CompanionVtyt[] };
type IcdPat = { icd: string; note: string | null };
type DrugRow = { code: string; active: string; brands: string[]; his_names: string[]; routes: { route: string; hits: DrugPayHit[] }[]; star: boolean; icd_allow: IcdPat[]; icd_deny: IcdPat[]; icd_items: string[] };
type IcdHit = { code: string; allow: RuleRow[]; deny: RuleRow[] };
type RuleRow = { item_code: string | null; item_name: string | null; rule_type: "ALLOW" | "DENY"; icd_prefix: string; note: string | null; basis: string | null };
type FindRow = { id: string; review_date: string; case_ref: string; patient_code: string | null; issue_type: IssueType; status: FindingStatus; amount_at_risk: number | null; description: string; item_code: string | null; item_name: string | null };
type Result = { techniques: Tech[]; rules: RuleRow[]; findings: FindRow[]; vtyt?: TenderSummary[]; icd?: IcdHit | null; drugs?: DrugRow[]; drug_conditions?: DrugPayItem[] };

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

  const total = res ? res.techniques.length + (res.drugs?.length ?? 0) + (res.drug_conditions?.length ?? 0) + (res.vtyt?.length ?? 0) : 0;
  const empty = res && !res.techniques.length && !res.rules.length && !res.findings.length && !(res.vtyt?.length) && !(res.drugs?.length) && !(res.drug_conditions?.length) && !(res.icd && (res.icd.allow.length || res.icd.deny.length));
  return (
    <section className="panel">
      <div className="panel-head"><h2>Tra cứu nhanh</h2></div>
      <div className="panel-body">
        <p className="scope-note">Chỉ để xem, <strong>không ghi gì vào sổ rà soát</strong>. Gõ mã hoặc tên dịch vụ kỹ thuật, tên thuốc hay hoạt chất để xem điều kiện thanh toán BHYT (khoa được thực hiện, mã và giá, chỉ định ICD...); gõ mã ICD (vd I10) để xem dịch vụ nào được chỉ định hay chống chỉ định với mã đó; gõ mã người bệnh hoặc mã ca để xem các ca đã ghi nhận. Riêng tra theo mã người bệnh/mã ca có kết quả sẽ được ghi nhật ký truy vết (ai tra mã nào), không ghi nội dung.</p>
        <label className="search-box"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mã/tên dịch vụ, tên thuốc, mã ICD, mã người bệnh, mã ca…" aria-label="Tra cứu" /></label>
        {busy ? <p className="tiny" role="status">Đang tra cứu…</p> : null}
        {err ? <div className="alert error">{err}</div> : null}
        {empty ? <div className="empty-state compact">Không tìm thấy kết quả cho “{res?.techniques.length === 0 ? q.trim() : q}”.</div> : null}
        {res && (res.techniques.length || res.drugs?.length || res.drug_conditions?.length || res.vtyt?.length) ? (
          <>
            <h3>Phiếu điều kiện thanh toán BHYT</h3>
            <p className="subline">Mỗi phiếu trả lời: dòng này BHYT có trả không, cần đáp ứng gì, không đạt thì làm gì. Để kiểm theo một ca cụ thể (ICD, khoa, các dòng đi kèm), dùng Kiểm một ca.</p>
            {res.techniques.map((t) => <PaySheetCard key={`t-${t.code}`} sheet={buildPaySheet(techToSheet(t))} sub={`${t.group_name ?? ""}${t.price_bhyt_max ? ` · giá ${money(t.price_bhyt)} đến ${money(t.price_bhyt_max)}` : t.price_bhyt !== null ? ` · giá ${money(t.price_bhyt)}` : ""}`} open={total === 1} />)}
            {(res.drugs ?? []).map((d) => <PaySheetCard key={`d-${d.code}-${d.active}`} sheet={buildPaySheet(drugToSheet(d))} sub={d.brands.length ? `Tên thuốc: ${d.brands.join(", ")}` : undefined} open={total === 1} />)}
            {(res.drug_conditions ?? []).map((c) => <PaySheetCard key={`c-${c.list}-${c.stt}-${c.route}`} sheet={buildPaySheet({ kind: "THUOC", code: `${c.list === "TT20" ? "TT 20/2022" : "YHCT"} STT ${c.stt}`, name: c.name, in_catalog: false, hits: [{ ...c, route_note: null }], star: /\*\s*$/.test(c.name) })} sub={c.route} open={total === 1} />)}
            {(res.vtyt ?? []).map((v, i) => <PaySheetCard key={`v-${v.code}-${v.valid_from}-${i}`} sheet={buildPaySheet(vtytToSheet(v))} sub={`${v.supplier ?? ""}${v.tender_decision ? ` · ${v.tender_decision}` : ""}`} open={total === 1} />)}
            <p className="subline">Căn cứ: TT 35/2016/TT-BYT (sửa bởi TT 39/2024), TT 20/2022/TT-BYT (sửa bởi TT 37/2024, TT 01/2025), TT 04/2017/TT-BYT (sửa bởi TT 24/2025), bộ quy tắc ICD và danh mục của bệnh viện. Chỉ để tra cứu, không kết luận xuất toán.</p>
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
