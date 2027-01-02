"use client";
import type { QtktSummary } from "@/lib/technique-qtkt-summary";

/** Tóm tắt quy trình kỹ thuật của Bộ Y tế: mỗi quy trình một dòng, bấm mở mới thấy chỉ định, chống chỉ định, các bước.
 * Dùng chung cho Tra cứu (Rà soát chi phí BHYT) và Chi tiết kỹ thuật (Danh mục kỹ thuật). */
export function QtktSummaryList({ items, className = "pay-sheet-qtkt" }: { items: QtktSummary[]; className?: string }) {
  return (
    <div className={className}>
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
