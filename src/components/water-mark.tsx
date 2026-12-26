import type { CSSProperties } from "react";
import Image from "next/image";
import { WaterFlow } from "@/components/water-flow";

// Logo QARICA có nước thật cuộn vào (anh Vinh 26/12/2026: "chân thật như thật, kiểu như sóng nước ở
// sidebar topbar"). Dùng chính 2 ảnh nước của khung QARICA (/brand/water-wave-header.jpg dải nước,
// /brand/water-wave-sidebar.jpg con sóng cuộn): hai dải nước chảy vào từ trái và phải, hai con sóng
// cuộn xoáy quanh logo thành vòng, rồi logo hiện ra (~2,4 giây; anh muốn chậm, mềm). Ảnh nền trắng hoà vào nền sáng bằng multiply.
// Logo: chữ Q dải lụa xanh anh gửi 26/12 ("Lấy cái này"), tách nền: /brand/qarica-q-song.png.
// Chuyển động đường đi bằng CSS; mặt nước gợn và chảy bằng WebGL (water-flow.tsx).
// Phần ảnh con sóng cuộn trong water-wave-sidebar.jpg (khớp background-size 175%, vị trí 0 100% trong CSS).
const CURL: [number, number, number, number] = [0, 0.5714, 0.5714, 0.4286];
// Nước trong dải chảy về phía logo (đầu phải của ảnh); trong vòng xoáy, nước cuộn quanh tâm sóng.
const RIBBON: [number, number] = [1, 0.55];
const CURL_CENTER: [number, number] = [0.2, 0.7];

export function WaterMark({ size }: { size: number }) {
  return (
    <span className="lx-mark" style={{ "--m": `${size}px` } as CSSProperties}>
      <span className="lx-w lx-w-l" aria-hidden="true"><WaterFlow className="lx-flow" src="/brand/water-wave-header.jpg" dir={RIBBON} /></span>
      <span className="lx-w lx-w-r" aria-hidden="true"><WaterFlow className="lx-flow" src="/brand/water-wave-header.jpg" dir={RIBBON} mirror /></span>
      <span className="lx-c lx-c-a" aria-hidden="true"><WaterFlow className="lx-flow" src="/brand/water-wave-sidebar.jpg" amp={0.7} crop={CURL} swirl={CURL_CENTER} /></span>
      <span className="lx-c lx-c-b" aria-hidden="true"><WaterFlow className="lx-flow" src="/brand/water-wave-sidebar.jpg" amp={0.7} crop={CURL} swirl={CURL_CENTER} /></span>
      <Image className="lx-logo" src="/brand/qarica-q-song.png" alt="" width={size} height={size} priority aria-hidden="true" />
    </span>
  );
}
