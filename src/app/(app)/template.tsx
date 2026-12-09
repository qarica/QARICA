// Template được dựng lại ở mỗi lần đổi trang → tờ giấy lật chạy lại cho mọi màn hình trong khu vực đăng nhập.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-flip-stage"><div className="page-flip-sheet" aria-hidden="true" />{children}</div>;
}
