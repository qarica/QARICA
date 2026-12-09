"use client";
import { usePathname } from "next/navigation";

// key theo đường dẫn → mỗi lần đổi màn hình (kể cả trong cùng một mục) phần tử được dựng lại và hiệu ứng bóc trang chạy lại từ đầu.
export function PageTurn() {
  const pathname = usePathname();
  return <div key={pathname} className="page-flip-turn" aria-hidden="true"><div className="pf-rot"><div className="pf-shadow" /><div className="pf-front" /><div className="pf-back" /><div className="pf-roll" /></div></div>;
}
