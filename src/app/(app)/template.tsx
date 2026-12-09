// Hiệu ứng lật trang đã tắt theo yêu cầu (người dùng không cần). Giữ template để khung bọc trang không đổi.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-flip-stage">{children}</div>;
}
