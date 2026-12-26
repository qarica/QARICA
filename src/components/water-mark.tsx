import type { CSSProperties } from "react";
import Image from "next/image";

// Logo QARICA có nước thật cuộn vào (anh Vinh 26/12/2026: "chân thật như thật, kiểu như sóng nước ở
// sidebar topbar"). Dùng chính 2 ảnh nước của khung QARICA (/brand/water-wave-header.jpg dải nước,
// /brand/water-wave-sidebar.jpg con sóng cuộn): hai dải nước chảy vào từ trái và phải, hai con sóng
// cuộn xoáy quanh logo thành vòng, rồi logo hiện ra. Ảnh nền trắng hoà vào nền sáng bằng multiply.
// Logo: chữ Q dải lụa xanh anh gửi 26/12 ("Lấy cái này"), tách nền: /brand/qarica-q-song.png.
// Toàn bộ là CSS, không JS.
export function WaterMark({ size }: { size: number }) {
  return (
    <span className="lx-mark" style={{ "--m": `${size}px` } as CSSProperties}>
      <span className="lx-w lx-w-l" aria-hidden="true" />
      <span className="lx-w lx-w-r" aria-hidden="true" />
      <span className="lx-c lx-c-a" aria-hidden="true" />
      <span className="lx-c lx-c-b" aria-hidden="true" />
      <Image className="lx-logo" src="/brand/qarica-q-song.png" alt="" width={size} height={size} priority aria-hidden="true" />
    </span>
  );
}
