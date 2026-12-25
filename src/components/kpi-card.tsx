"use client";
import Link from "next/link";
import { Icon } from "@/components/icon";

export type KpiTone = "blue" | "green" | "amber" | "red" | "purple";
// arrow (mặc định true): ▲/▼ chỉ đúng nghĩa cho trend tăng/giảm thật (vd %
// so với tháng trước, xem Dashboard). Khi "down"/"up" chỉ dùng để tô màu 1
// badge đếm số (vd "3 ≥7 ngày quá hạn" ở trang Việc của tôi) chứ không phải
// trend thật, truyền arrow:false để không hiện mũi tên sai nghĩa.
export type KpiTrend = { tone: "up" | "down" | "flat"; text: string; arrow?: boolean };
export type KpiFooter = { text: string; href: string };

export function KpiCard({
  icon, tone = "blue", label, value, trend, visual, caption, urgent, footer, href, active,
}: {
  icon: string;
  tone?: KpiTone;
  label: string;
  value: React.ReactNode;
  trend?: KpiTrend;
  visual?: React.ReactNode;
  caption?: React.ReactNode;
  urgent?: boolean;
  footer?: KpiFooter;
  href?: string;
  // active: ô đang được dùng làm bộ lọc (khuôn Kho hóa chất - bấm ô chỉ số để lọc danh sách bên dưới).
  active?: boolean;
}) {
  // Ô có giá trị 0 không tô đỏ: màu cảnh báo chỉ dùng khi thật sự có việc cần xử lý.
  const isZero = value === 0 || (typeof value === "string" && /^\s*0(\s*%|\s*\/\s*\d+)?\s*$/.test(value));
  const className = `kpi-tile tone-${tone}${urgent && !isZero ? " urgent" : ""}${isZero ? " is-zero" : ""}${active ? " is-active" : ""}`;
  const showArrow = trend?.arrow !== false;
  const body = <>
    <div className="kpi-tile-top">
      <span className={`kpi-icon ${tone}`}><Icon name={icon} size={18} /></span>
      <span className="kpi-tile-label">{label}</span>
      {footer ? <Link className="kpi-tile-foot" href={footer.href}>{footer.text}</Link> : null}
    </div>
    <div className="kpi-tile-main">
      <div className="kpi-tile-value">{value}</div>
      {visual ? <div className="kpi-tile-visual">{visual}</div> : null}
    </div>
    {caption ? <div className="kpi-tile-caption">{caption}</div> : null}
    {trend ? <span className={`kpi-trend ${trend.tone}`}>{showArrow ? (trend.tone === "up" ? "▲ " : trend.tone === "down" ? "▼ " : "") : ""}{trend.text}</span> : null}
  </>;
  return href
    ? <Link href={href} className={`${className} kpi-tile-link`} aria-current={active ? "true" : undefined}>{body}</Link>
    : <article className={className}>{body}</article>;
}
