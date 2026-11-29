// Trang Lịch không còn hàng tab riêng phía trên tiêu đề (phản hồi: "bị rối 2 dòng nút") — chỉ còn 1 thanh tab ngang của nhóm
// Kế hoạch & Điều hành (NavGroupBar). Công việc định kỳ / Bộ lịch nền & nguồn / Gantt tiến độ là nút ở đầu trang Lịch.
// Giữ track minmax(0,1fr) để trang con không tràn ngang trên mobile.
export default function CalendarModuleLayout({ children }: { children: React.ReactNode }) {
  return <div className="calendar-module-shell">
    <style>{`.calendar-module-shell{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}`}</style>
    {children}
  </div>;
}
