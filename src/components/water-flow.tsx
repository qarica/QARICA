"use client";

import { useEffect, useRef } from "react";
import { startWaterFlow, type WaterFlowOptions } from "@/lib/water-flow-gl";

// Nước trong ảnh sóng chảy thật theo thân dải nước (cách làm ở src/lib/water-flow-gl.ts).
// Máy không có WebGL, hoặc người dùng bật giảm chuyển động, thì giữ ảnh tĩnh nền CSS bên dưới.
export function WaterFlow({ className, ...o }: WaterFlowOptions & { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { src, mirror, amp, speed } = o;
  const crop = o.crop?.join(",");
  const dir = o.dir?.join(",");
  const swirl = o.swirl?.join(",");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const num = (s?: string) => s?.split(",").map(Number);
    return startWaterFlow(canvas, {
      src,
      mirror,
      amp,
      speed,
      crop: num(crop) as WaterFlowOptions["crop"],
      dir: num(dir) as WaterFlowOptions["dir"],
      swirl: num(swirl) as WaterFlowOptions["swirl"],
    });
  }, [src, mirror, amp, speed, crop, dir, swirl]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
