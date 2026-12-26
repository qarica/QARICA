import Image from "next/image";
import { WaterSplash } from "@/components/water-splash";

// Splash hiển thị trong lúc route/layout gốc đang tải (Next.js Suspense fallback tự
// động bọc children của app/layout.tsx). Đây KHÔNG phải màn hình splash gốc của hệ
// điều hành khi mở PWA đã cài đặt - màn hình đó do Android/Chrome tự dựng từ
// icon + tên + background_color trong manifest (xem src/app/manifest.ts).
// Nước bắn động trên nền tối theo video mẫu anh gửi 26/12/2026, giữ logo Q xanh cũ.
// Trước khi JS chạy chỉ thấy nền tối + logo (canvas trống), không lỗi giao diện.
export default function RootLoading() {
  return (
    <div className="lx-scene lx-loading" role="status" aria-label="Đang tải QARICA">
      <WaterSplash className="lx-splash" firstDelay={0.05} start={2} />
      <div className="lx-loading-brand">
        <Image src="/brand/qarica-q-xanh.svg" alt="" width={84} height={84} priority aria-hidden="true" />
        <strong>QARICA</strong>
        <span className="lx-streak" aria-hidden="true" />
        <span className="lx-tag">Quality · Safety · Improvement</span>
      </div>
    </div>
  );
}
