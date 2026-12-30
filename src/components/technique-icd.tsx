import type { TechniqueIcd } from "@/lib/technique-icd";

/** Dòng tóm tắt dưới tên kỹ thuật: số mẫu ICD chỉ định / chống chỉ định theo quy tắc BHYT. */
export function IcdSummary({ icd }: { icd?: TechniqueIcd | null }) {
  if (!icd || (!icd.allow.length && !icd.deny.length)) return null;
  return <span className="subline tc-icd-summary">ICD theo quy tắc BHYT: {icd.allow.length} mẫu chỉ định{icd.deny.length ? ` · ${icd.deny.length} mẫu chống chỉ định` : ""}</span>;
}

/** Mẫu khoảng "C00~C97" hiển thị "C00–C97" (đến). */
const showIcd = (icd: string) => icd.replace("~", "–");

function IcdList({ title, tone, rows }: { title: string; tone: "success" | "danger"; rows: TechniqueIcd["allow"] }) {
  if (!rows.length) return null;
  return (
    <div className="tc-icd-group">
      <span className={`status-badge ${tone}`}>{title} ({rows.length})</span>
      <ul className={`tc-icd-list${rows.some((r) => r.note) ? "" : " tc-icd-list--codes"}`}>{rows.map((r, i) => <li key={`${r.icd}-${i}`}><span className="code-pill">{showIcd(r.icd)}</span>{r.note ? <span className="tc-icd-note">{r.note}</span> : null}</li>)}</ul>
    </div>
  );
}

/** Danh sách đầy đủ ICD chỉ định / chống chỉ định (màn Chi tiết). */
export function IcdDetail({ icd }: { icd?: TechniqueIcd | null }) {
  if (!icd || (!icd.allow.length && !icd.deny.length)) return <>Bộ quy tắc ICD của bệnh viện chưa có mẫu ICD chỉ định hay chống chỉ định cho kỹ thuật này. Điều kiện thanh toán theo văn bản ở mục ngay trên.</>;
  return (
    <div className="tc-icd">
      <IcdList title="Chỉ định" tone="success" rows={icd.allow} />
      <IcdList title="Chống chỉ định" tone="danger" rows={icd.deny} />
      <span className="subline">Từ bộ quy tắc ICD BHYT của bệnh viện, cùng nguồn với Rà soát chi phí BHYT &gt; Tra cứu.</span>
    </div>
  );
}

/** Bản gọn có nút mở (dùng ở bảng không có màn Chi tiết, vd Tra cứu TT23). */
export function IcdDisclosure({ icd }: { icd?: TechniqueIcd | null }) {
  if (!icd || (!icd.allow.length && !icd.deny.length)) return null;
  return (
    <details className="tc-icd-disclosure">
      <summary>ICD theo quy tắc BHYT: {icd.allow.length} chỉ định{icd.deny.length ? ` · ${icd.deny.length} chống chỉ định` : ""}</summary>
      <IcdDetail icd={icd} />
    </details>
  );
}
