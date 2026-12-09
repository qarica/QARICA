// Template được dựng lại ở mỗi lần đổi trang → hiệu ứng bóc trang chạy lại cho mọi màn hình trong khu vực đăng nhập.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-flip-stage">
    <div className="page-flip-turn" aria-hidden="true"><div className="pf-shadow" /><div className="pf-front" /><div className="pf-back" /><div className="pf-roll" /></div>
    {children}
  </div>;
}
