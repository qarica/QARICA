import { DVKT_PAY_DM_LABEL, DVKT_PAY_SOURCE, DRUG_PAY_SOURCE, STAR_DRUG_NOTE, type DrugPayHit } from "@/lib/bhyt-pay-conditions-meta";
import type { DvktPayView } from "@/lib/bhyt-pay-conditions-meta";
import { vtytPayConditions, type VtytCondInput } from "@/lib/bhyt-vtyt-pay-caps";

export type { DvktPayView };

const label = (it: Pick<DvktPayView, "dm" | "stt">) => `Danh mục ${it.dm} TT 35 mục ${it.stt}`;

/** Dòng tóm tắt dưới tên kỹ thuật. Không thuộc mục nào thì không hiện gì (phần Chi tiết mới ghi rõ). */
export function DvktPaySummary({ items }: { items?: DvktPayView[] | null }) {
  if (!items?.length) return null;
  return <span className="subline tc-pay-summary">Có điều kiện thanh toán: {items.map(label).join(", ")}</span>;
}

/** Điều kiện thanh toán theo Danh mục 1, 2 TT 35/2016 (sửa bởi TT 39/2024): đủ chữ của văn bản, kèm tỷ lệ/mức giá của Danh mục 1. */
export function DvktPayDetail({ items }: { items?: DvktPayView[] | null }) {
  if (!items?.length) {
    return <>Không thuộc Danh mục 1, 2 nên không có điều kiện bệnh hay ICD riêng theo TT 35/2016 (sửa bởi TT 39/2024). Quỹ BHYT thanh toán theo điều kiện chung tại Điều 3.</>;
  }
  return (
    <div className="tc-pay">
      {items.map((it) => (
        <div key={`${it.dm}-${it.stt}`} className="tc-pay-item">
          <strong>{label(it)}: {it.name}</strong>
          <span className="subline">{DVKT_PAY_DM_LABEL[it.dm]} · {it.doc}</span>
          <ol className="tc-pay-parts">
            {it.parts.map((p, i) => (
              <li key={i}>
                <span className="tc-pay-cond">{p.cond}</span>
                {p.rate ? <span className="tc-pay-rate"><em>Tỷ lệ, mức giá thanh toán:</em> {p.rate}</span> : null}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <span className="subline">Nguồn: {DVKT_PAY_SOURCE}. QARICA ghép mục theo tên kỹ thuật, nên đối chiếu khi tên khác văn bản.</span>
    </div>
  );
}

/** Bản gọn có nút mở (Tra cứu TT23). */
export function DvktPayDisclosure({ items }: { items?: DvktPayView[] | null }) {
  if (!items?.length) return null;
  return (
    <details className="tc-icd-disclosure">
      <summary>Điều kiện thanh toán: {items.map(label).join(", ")}</summary>
      <DvktPayDetail items={items} />
    </details>
  );
}

/** Ghi chú điều kiện thanh toán của một thuốc (TT 20/2022 Phụ lục I hoặc danh mục thuốc YHCT), kèm nhắc thuốc dấu (*). */
export function DrugPayDetail({ hits, star }: { hits?: DrugPayHit[] | null; star?: boolean }) {
  return (
    <div className="tc-pay">
      {hits?.length ? hits.map((h, i) => (
        <div key={`${h.list}-${h.stt}-${i}`} className="tc-pay-item">
          <strong>{h.list === "TT20" ? "TT 20/2022" : "Thuốc YHCT"} STT {h.stt}: {h.name} ({h.route})</strong>
          <span className="tc-pay-cond">{h.note}</span>
          {h.route_note ? <span className="subline">{h.route_note}</span> : null}
          {h.caveat ? <span className="subline">{h.caveat}</span> : null}
          <span className="subline">Nguồn: {DRUG_PAY_SOURCE[h.list]}.</span>
        </div>
      )) : <span>Không có ghi chú điều kiện thanh toán riêng trong danh mục thuốc BHYT: quỹ thanh toán theo chỉ định trong hồ sơ đăng ký thuốc.</span>}
      {star ? <span className="tc-pay-cond">{STAR_DRUG_NOTE}</span> : null}
    </div>
  );
}

/** Điều kiện thanh toán VTYT: phần riêng theo danh mục thầu của bệnh viện, mức trần theo Phụ lục 01 và trần chung 45 tháng lương cơ sở. */
export function VtytPayDetail({ item }: { item: VtytCondInput }) {
  const lines = vtytPayConditions(item);
  return (
    <div className="tc-pay">
      {lines.map((l, i) => (
        <div key={`${l.label}-${i}`} className="tc-pay-item">
          <strong>{l.label}</strong>
          <span className="tc-pay-cond">{l.text}</span>
          <span className="subline">Nguồn: {l.source}.</span>
        </div>
      ))}
    </div>
  );
}
