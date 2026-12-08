// Biểu đồ tròn (donut) cho báo cáo Quản lý HSBA. Dùng CSS donut chung của TQM (tqm-donut*), mỗi lát luôn kèm nhãn + số
// ở chú thích nên không chỉ dựa vào màu để phân biệt.
export type PieSegment = { label: string; value: number; color: string };

export function HsbaPie({ segments, centerValue, centerLabel, emptyText = "Chưa có dữ liệu trong giai đoạn này." }: {
  segments: PieSegment[];
  centerValue: string;
  centerLabel: string;
  emptyText?: string;
}) {
  const shown = segments.filter((s) => s.value > 0);
  const total = shown.reduce((sum, s) => sum + s.value, 0);
  if (!total) return <div className="empty-state compact">{emptyText}</div>;
  let offset = 0;
  const gradient = shown
    .map((s) => {
      const start = offset;
      offset += (s.value / total) * 360;
      return `${s.color} ${start}deg ${offset}deg`;
    })
    .join(",");
  return (
    <div className="tqm-donut-wrap">
      <div className="tqm-donut" style={{ background: `conic-gradient(${gradient})` }} role="img" aria-label={`${centerLabel}: ${centerValue}`}>
        <div className="tqm-donut-hole"><strong>{centerValue}</strong><span>{centerLabel}</span></div>
      </div>
      <div className="tqm-donut-legend">
        {shown.map((s) => (
          <div key={s.label}>
            <i style={{ background: s.color }} />
            <span>{s.label}</span>
            <strong>{s.value} <small>({Math.round((s.value / total) * 100)}%)</small></strong>
          </div>
        ))}
      </div>
    </div>
  );
}
