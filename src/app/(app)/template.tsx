import { PageTurn } from "@/components/page-turn";

// Hiệu ứng bóc trang nằm trong client component gắn key theo đường dẫn nên chạy ở MỌI lần đổi màn hình trong khu vực đăng nhập
// (template.tsx một mình chỉ dựng lại khi đổi mục cấp 1).
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-flip-stage">
    <PageTurn />
    {children}
  </div>;
}
