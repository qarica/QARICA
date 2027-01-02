"use client";

import { SHEET_GROUP_LABEL, SHEET_STATUS_LABEL, type CompanionVtyt, type PaySheet, type SheetCheck, type SheetStatus } from "@/lib/bhyt-pay-sheet";
import { DrugPayDetail, DvktPayDetail, VtytPayDetail } from "./pay-conditions";
import type { IcdHint } from "@/lib/bhyt-icd-guidance";

const TONE: Record<SheetStatus, string> = { PASS: "success", FAIL: "danger", UNKNOWN: "warning", NO_BASIS: "warning", INFO: "info" };
const VERDICT: Record<PaySheet["verdict"], { tone: string; label: string }> = {
  OK: { tone: "success", label: "Đủ điều kiện" }, FAIL: { tone: "danger", label: "Thiếu điều kiện" }, UNKNOWN: { tone: "warning", label: "Chưa kiểm được đủ" }, REQUIRE: { tone: "info", label: "Điều kiện cần có" },
};
const money = (v: number | null | undefined) => (v === null || v === undefined ? "—" : new Intl.NumberFormat("vi-VN").format(v) + " đ");
const KIND_LABEL = { DVKT: "DVKT", THUOC: "Thuốc", VTYT: "VTYT" } as const;

/** Mở tab Quy tắc và thêm sẵn một dòng cho mục chưa có quy tắc ICD (màn Rà soát chi phí BHYT lắng nghe sự kiện này). */
export const ADD_ICD_RULE_EVENT = "qarica:add-icd-rule";
export const askAddRule = (code: string, name: string) => {
  // Màn Rà soát chi phí BHYT nhận sự kiện (huỷ sự kiện = đã xử lý). Ở màn khác (Danh mục kỹ thuật) thì mở màn Rà soát, tab Cấu hình, kèm dòng cần thêm.
  const handled = !window.dispatchEvent(new CustomEvent(ADD_ICD_RULE_EVENT, { detail: { code, name }, cancelable: true }));
  if (!handled) window.location.href = `/bhyt-review?tab=config&addRule=${encodeURIComponent(code)}&addName=${encodeURIComponent(name.slice(0, 200))}`;
};

/** ICD gợi ý từ file của phòng: logic kết hợp nguyên văn, chẩn đoán phù hợp, điều kiện ngoài ICD, căn cứ, văn bản đã thay, mã đã huỷ theo TT 06/2026. */
function IcdHints({ hints }: { hints: IcdHint[] }) {
  return (
    <details className="pay-sheet-more" open={hints.length <= 2}>
      <summary>ICD gợi ý và điều kiện ngoài ICD ({hints.length} nguồn)</summary>
      <ol className="pay-sheet-hints">{hints.map((h, i) => (
        <li key={i}>
          <span className={`status-badge ${h.type === "DENY" ? "danger" : "info"}`}>{h.type === "DENY" ? "Chống chỉ định" : "Chỉ định"}</span>{h.scope ? <span className="subline"> {h.scope}</span> : null}
          {h.icdText ? <span className="pay-sheet-logic"><strong>ICD: </strong>{h.icdText}</span> : null}
          {h.indication ? <span className="pay-sheet-logic"><strong>Chẩn đoán phù hợp: </strong>{h.indication}</span> : null}
          {h.note ? <span className="pay-sheet-logic"><strong>Điều kiện ngoài ICD: </strong>{h.note}</span> : null}
          {h.reason ? <span className="subline">Lý do từ chối của BHXH: {h.reason}</span> : null}
          {h.issues?.length ? <span className="pay-sheet-warn">Lưu ý mã: {h.issues.join("; ")}.</span> : null}
          {h.usable === false ? <span className="pay-sheet-warn">Không dùng để kết luận: {h.condDiff ?? "căn cứ ghi trong file đã hết hiệu lực"}. Đối chiếu văn bản đang áp dụng.</span> : null}
          {h.outdated?.length ? <span className="pay-sheet-warn">Căn cứ đã thay: {h.outdated.map((o) => `${o.no}${o.replacedBy ? ` (thay bằng ${o.replacedBy})` : o.status === "partial" ? " (bị thay một phần)" : " (hết hiệu lực)"}`).join("; ")}.</span> : null}
          {h.condDiff && h.usable !== false ? <span className="pay-sheet-warn">{h.condDiff}</span> : null}
          {h.laws?.length ? <span className="subline">Hiệu lực: {h.laws.join("; ")}.</span> : null}
          {h.unverified?.length ? <span className="subline">Chưa đối chiếu được hiệu lực (QARICA chưa có bản gốc): {h.unverified.join("; ")}.</span> : null}
          {h.basis ? <span className="subline">Căn cứ ghi trong file: {h.basis}</span> : null}
          <span className="subline">Nguồn: {h.source}</span>
        </li>
      ))}</ol>
      <p className="subline">ICD gợi ý do phòng tổng hợp để mã hóa và đối chiếu, không phải nguyên văn văn bản. Dấu “+” là điều kiện đồng thời, “/” là một trong các trường hợp. Phần mềm chỉ cảnh báo, không tự kết luận xuất toán.</p>
    </details>
  );
}

function CheckBody({ c, onAddCompanion }: { c: SheetCheck; onAddCompanion?: (v: CompanionVtyt) => void }) {
  return (
    <>
      <span className="pay-sheet-detail">{c.detail}</span>
      {c.allow?.length ? <span className="pay-sheet-pills"><span className="subline">ICD chỉ định:</span>{c.allow.map((x) => <span key={`a-${x.icd}`} className="code-pill" title={x.note ?? undefined}>{x.icd.replace("~", "–")}</span>)}</span> : null}
      {c.deny?.length ? <span className="pay-sheet-pills"><span className="subline">Chống chỉ định:</span>{c.deny.map((x) => <span key={`d-${x.icd}`} className="code-pill danger" title={x.note ?? undefined}>{x.icd.replace("~", "–")}</span>)}</span> : null}
      {c.hints?.length ? <IcdHints hints={c.hints} /> : null}
      {c.dvktPay?.length ? <details className="pay-sheet-more"><summary>Nguyên văn điều kiện</summary><DvktPayDetail items={c.dvktPay} /></details> : null}
      {c.drugHits?.length || c.star ? <details className="pay-sheet-more"><summary>Nguyên văn điều kiện</summary><DrugPayDetail hits={c.drugHits} star={c.star} /></details> : null}
      {c.vtyt ? <details className="pay-sheet-more"><summary>Chi tiết mức thanh toán</summary><VtytPayDetail item={c.vtyt} /></details> : null}
      {c.companions?.length ? (
        <div className="table-wrap"><table className="pay-sheet-companions">
          <thead><tr><th>STT</th><th>Vật tư thanh toán riêng</th><th>Giá BHYT</th>{onAddCompanion ? <th></th> : null}</tr></thead>
          <tbody>{c.companions.map((v, i) => <tr key={`${v.code}-${i}`}><td data-label="STT">{i + 1}</td><td data-label="Vật tư">{v.name ?? v.code}<span className="subline">{v.code}{v.status === "EXPIRED" ? " · thầu đã hết hạn" : v.valid_to ? ` · thầu đến ${v.valid_to.split("-").reverse().join("/")}` : ""}</span>{v.payment_rule ? <span className="subline">{v.payment_rule}</span> : null}</td><td data-label="Giá BHYT">{money(v.price_bh)}</td>{onAddCompanion ? <td data-label=""><button type="button" className="button small secondary" onClick={() => onAddCompanion(v)}>Thêm vào ca</button></td> : null}</tr>)}</tbody>
        </table></div>
      ) : null}
      {c.action ? <span className="pay-sheet-action"><strong>Làm gì: </strong>{c.action}</span> : null}
      {c.addRule ? <button type="button" className="button small secondary" onClick={() => askAddRule(c.addRule!.code, c.addRule!.name)}>Thêm quy tắc ICD</button> : null}
      {c.source ? <span className="subline">Căn cứ: {c.source}</span> : null}
    </>
  );
}

/** Phiếu điều kiện thanh toán của một dòng: kết luận, các nhóm điều kiện, việc cần làm. */
export function PaySheetCard({ sheet, sub, open = true, onAddCompanion }: { sheet: PaySheet; sub?: string; open?: boolean; onAddCompanion?: (v: CompanionVtyt) => void }) {
  const v = VERDICT[sheet.verdict];
  return (
    <details className={`pay-sheet pay-sheet--${v.tone}`} open={open}>
      <summary>
        <span className="status-badge muted">{KIND_LABEL[sheet.kind]}</span>
        <strong className="pay-sheet-name">{sheet.name}</strong>
        <span className={`status-badge ${v.tone}`}>{v.label}</span>
        <span className="subline">{sheet.code}{sub ? ` · ${sub}` : ""}</span>
      </summary>
      <p className="pay-sheet-headline">{sheet.headline}</p>
      <ol className="pay-sheet-list">
        {sheet.checks.map((c, i) => (
          <li key={`${c.group}-${i}`} className={`pay-sheet-item pay-sheet-item--${TONE[c.status]}`}>
            <div className="pay-sheet-head"><strong>{SHEET_GROUP_LABEL[c.group]}</strong><span className={`status-badge ${TONE[c.status]}`}>{SHEET_STATUS_LABEL[c.status]}</span></div>
            <CheckBody c={c} onAddCompanion={onAddCompanion} />
          </li>
        ))}
      </ol>
      {sheet.qtkt?.length ? <QtktBlock items={sheet.qtkt} /> : null}
    </details>
  );
}

/** Quy trình kỹ thuật của Bộ Y tế (tóm tắt): để đối chiếu phương pháp ghi trong tường trình với đúng DVKT trước khi tính tiền. */
function QtktBlock({ items }: { items: NonNullable<PaySheet["qtkt"]> }) {
  return (
    <div className="pay-sheet-qtkt">
      {items.map((p) => (
        <details key={`${p.qd}-${p.no}`} className="pay-sheet-more">
          <summary>Quy trình kỹ thuật số {p.no} (QĐ {p.qd.split("/")[0]}): {p.title}</summary>
          <span className="subline">Căn cứ: QĐ {p.qd} năm {p.qd_year} ({p.qd_title}){p.page ? `, quy trình số ${p.no}, trang ${p.page}` : ""}. {p.note}</span>
          {p.performers || p.duration || p.place ? <span className="subline">{[p.performers && `Người thực hiện: ${p.performers}`, p.duration && `Thời gian: ${p.duration}`, p.place && `Nơi làm: ${p.place}`].filter(Boolean).join(" · ")}</span> : null}
          <strong>Chỉ định</strong>
          <ul>{p.indications.map((x, i) => <li key={i}>{x}</li>)}</ul>
          <strong>Chống chỉ định</strong>
          <ul>{p.contraindications.map((x, i) => <li key={i}>{x}</li>)}</ul>
          <strong>Các bước tiến hành</strong>
          <ol>{p.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
        </details>
      ))}
    </div>
  );
}
