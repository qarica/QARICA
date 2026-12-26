import { WaterMark } from "@/components/water-mark";

// Splash hiển thị trong lúc route/layout gốc đang tải (Next.js Suspense fallback tự
// động bọc children của app/layout.tsx). Đây KHÔNG phải màn hình splash gốc của hệ
// điều hành khi mở PWA đã cài đặt - màn hình đó do Android/Chrome tự dựng từ
// icon + tên + background_color trong manifest (xem src/app/manifest.ts).
// 26/12/2026: nước thật (ảnh sóng của khung QARICA) chảy từ 2 phía, cuộn thành vòng quanh logo,
// nền xanh biển sáng (anh Vinh). Chỉ dùng CSS nên chạy ngay cả trước khi JS tải xong.
export default function RootLoading() {
  return (
    <div className="lx-scene lx-loading" role="status" aria-label="Đang tải QARICA">
      <div className="lx-loading-brand">
        <WaterMark size={120} />
        <strong className="lx-word">QARICA</strong>
        <span className="lx-streak" aria-hidden="true" />
        <span className="lx-tag lx-word">Quality · Safety · Improvement</span>
      </div>
    </div>
  );
}
