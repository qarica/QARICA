// Template được dựng lại ở mỗi lần đổi trang → hiệu ứng lật trang chạy lại cho mọi màn hình trong khu vực đăng nhập.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-flip-stage"><div className="page-flip">{children}</div></div>;
}
