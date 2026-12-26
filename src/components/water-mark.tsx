import type { CSSProperties } from "react";
import Image from "next/image";

// Logo QARICA có nước thật cuộn vào (anh Vinh 26/12/2026: "chân thật như thật, kiểu như sóng nước ở
// sidebar topbar"). Dùng chính 2 ảnh nước của khung QARICA (/brand/water-wave-header.jpg dải nước,
// /brand/water-wave-sidebar.jpg con sóng cuộn): hai dải nước chảy vào từ trái và phải, hai con sóng
// cuộn xoáy quanh logo thành vòng, rồi logo hiện ra (~2,4 giây; anh muốn chậm, mềm). Ảnh nền trắng hoà vào nền sáng bằng multiply.
// Logo: chữ Q dải lụa xanh anh gửi 26/12 ("Lấy cái này"), tách nền: /brand/qarica-q-song.png.
// Chuyển động bằng CSS (không JS); gợn nước trên vòng sóng bằng bộ lọc SVG nhỏ.
export function WaterMark({ size }: { size: number }) {
  return (
    <span className="lx-mark" style={{ "--m": `${size}px` } as CSSProperties}>
      <svg className="lx-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="lx-ripple" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves="2" seed="7">
            <animate attributeName="baseFrequency" dur="8s" values="0.018 0.03;0.022 0.036;0.018 0.03" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="7" />
        </filter>
      </svg>
      <span className="lx-w lx-w-l" aria-hidden="true" />
      <span className="lx-w lx-w-r" aria-hidden="true" />
      <span className="lx-c lx-c-a" aria-hidden="true" />
      <span className="lx-c lx-c-b" aria-hidden="true" />
      <Image className="lx-logo" src="/brand/qarica-q-song.png" alt="" width={size} height={size} priority aria-hidden="true" />
    </span>
  );
}
