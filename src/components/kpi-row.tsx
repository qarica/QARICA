import { KpiCard, type KpiTone } from "@/components/kpi-card";

// Một dãy ô chỉ số theo đúng ô chuẩn KpiCard (cùng chữ, cỡ, màu với mọi menu khác). Các khối tổng quan trước đây tự vẽ
// ô riêng (nhãn in hoa, chú thích in hoa, icon to) nên lệch format — gom về một chỗ để chỉ có một kiểu ô chỉ số.
export type KpiRowItem = { label: string; value: React.ReactNode; note?: React.ReactNode; icon: string; tone: KpiTone; href?: string; urgent?: boolean };

export function KpiRow({ items }: { items: KpiRowItem[] }) {
  return <section className="kpi-row">{items.map((x) => <KpiCard key={x.label} icon={x.icon} tone={x.tone} label={x.label} value={x.value} caption={x.note} href={x.href} urgent={x.urgent} />)}</section>;
}
