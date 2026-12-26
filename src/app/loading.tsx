import Image from "next/image";
import { WaterSplash } from "@/components/water-splash";

// Splash hiển thị trong lúc route/layout gốc đang tải (Next.js Suspense fallback tự
// động bọc children của app/layout.tsx). Đây KHÔNG phải màn hình splash gốc của hệ
// điều hành khi mở PWA đã cài đặt - màn hình đó do Android/Chrome tự dựng từ
// icon + tên + background_color trong manifest (xem src/app/manifest.ts).
// 26/12/2026: nước chảy từ 2 phía cuộn lại thành logo Q, nền xanh biển sáng (anh Vinh).
// Trước khi JS chạy chỉ thấy nền xanh, logo hiện lên sau ~1,6 giây; canvas trống không lỗi giao diện.
export default function RootLoading() {
  return (
    <div className="lx-scene lx-loading" role="status" aria-label="Đang tải QARICA">
      <WaterSplash className="lx-splash" target=".lx-loading-brand .lx-logo" firstDelay={0} every={4.2} />
      <div className="lx-loading-brand">
        <Image className="lx-logo" src="/brand/qarica-q-xanh.svg" alt="" width={120} height={120} priority aria-hidden="true" />
        <strong className="lx-word">QARICA</strong>
        <span className="lx-streak" aria-hidden="true" />
        <span className="lx-tag lx-word">Quality · Safety · Improvement</span>
      </div>
    </div>
  );
}
