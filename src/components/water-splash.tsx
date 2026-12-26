"use client";

import { useEffect, useRef } from "react";

// Nước bắn động trên nền tối cho màn đăng nhập và màn chờ tải (anh Vinh gửi video mẫu 26/12/2026:
// "Kiểu nước động như vậy"). Vẽ bằng canvas 2D, không dùng ảnh/video ngoài.
// Cách vẽ: mỗi lượt bắn là một mảng nước gồm nhiều hạt mềm cộng dồn thành "trường" (metaball);
// chỗ trường vượt ngưỡng là nước. Mảng nước tự giãn ra, rách thành sợi rồi thành giọt khi các hạt
// tách xa nhau. Chỉ tô viền sáng + phản quang và lòng nước gần trong suốt, giống nước quay chậm trên nền tối.
// Người dùng bật "giảm chuyển động" thì chỉ vẽ một khung tĩnh.

type P = { x: number; y: number; vx: number; vy: number; r: number };
type Burst = { t0: number; life: number; ps: P[] };
type Preset = { ox: number; oy: number; ang: number; spread: number };

// Điểm bắn (tỉ lệ theo khung), hướng bắn (radian, trục y hướng xuống) và độ xoè.
const PRESETS: Preset[] = [
  { ox: -0.02, oy: 0.92, ang: -0.55, spread: 1.0 },
  { ox: 1.02, oy: 0.18, ang: Math.PI - 0.35, spread: 0.9 },
  { ox: 0.42, oy: 1.04, ang: -Math.PI / 2 + 0.25, spread: 1.1 },
  { ox: 1.02, oy: 0.86, ang: Math.PI + 0.6, spread: 0.95 },
  { ox: -0.02, oy: 0.2, ang: 0.3, spread: 0.85 },
];

const THRESH = 0.47;
const RIM = 0.085;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSprite(): HTMLCanvasElement {
  const n = 64;
  const c = document.createElement("canvas");
  c.width = n;
  c.height = n;
  const g = c.getContext("2d");
  if (!g) return c;
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = (x + 0.5) / (n / 2) - 1;
      const dy = (y + 0.5) / (n / 2) - 1;
      const d2 = dx * dx + dy * dy;
      const f = d2 >= 1 ? 0 : (1 - d2) * (1 - d2) * 0.75;
      const i = (y * n + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(f * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function makeBurst(p: Preset, w: number, h: number, t0: number, density: number, rand: () => number): Burst {
  const S = Math.min(w, h);
  const ox = p.ox * w;
  const oy = p.oy * h;
  const V = Math.hypot(w, h) * (0.75 + rand() * 0.25);
  const ps: P[] = [];
  const fingers = 5 + Math.floor(rand() * 5);
  const phase = rand() * Math.PI * 2;
  const n = Math.round(520 * density);
  for (let k = 0; k < n; k++) {
    const u = rand() - 0.5;
    const a = p.ang + u * p.spread;
    // Vận tốc lệch theo góc tạo các "ngón" nước, cộng nhiễu để mép mảng nước rách tự nhiên.
    const finger = 1 + 0.22 * Math.sin(u * fingers * Math.PI * 2 + phase);
    const f = Math.pow(rand(), 0.7);
    const v = V * (0.12 + 0.88 * f) * finger * (0.92 + rand() * 0.16) * (1 - Math.abs(u) * 0.45);
    const r = S * (0.005 + rand() * 0.011) * (1.15 - f * 0.55);
    const off = S * 0.03 * (rand() - 0.5);
    ps.push({ x: ox + off, y: oy + off, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r });
  }
  // Giọt nhỏ bay nhanh ra trước mảng nước.
  const nd = Math.round(70 * density);
  for (let k = 0; k < nd; k++) {
    const a = p.ang + (rand() - 0.5) * p.spread * 1.3;
    const v = V * (0.7 + rand() * 0.6);
    ps.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: S * (0.0035 + rand() * 0.004) });
  }
  return { t0, life: 2.9 + rand() * 0.5, ps };
}

function step(b: Burst, dt: number, S: number) {
  const drag = Math.exp(-1.6 * dt);
  const g = S * 0.32 * dt;
  for (const q of b.ps) {
    q.vx *= drag;
    q.vy = q.vy * drag + g;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
  }
}

// Chạy hiệu ứng trên một canvas, trả về hàm dừng. Tách khỏi React để kiểm tra/xem trước độc lập.
export function startWaterSplash(canvas: HTMLCanvasElement, density = 1, firstDelay = 0.15, start = 0): () => void {
  const ctx = canvas.getContext("2d");
  const field = document.createElement("canvas");
  const fctx = field.getContext("2d", { willReadFrequently: true });
  const out = document.createElement("canvas");
  const octx = out.getContext("2d");
  if (!ctx || !fctx || !octx) return () => {};
  const sprite = makeSprite();
  const canBlur = "filter" in ctx;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const rand = seeded(20261226);
  let w = 0;
  let h = 0;
  let q = 0.5;
  let fw = 1;
  let fh = 1;
  let dens = density;
  let bursts: Burst[] = [];
  let clock = 0;
  let nextAt = firstDelay;
  let idx = start;
  let count = 0;
  let raf = 0;
  let last = 0;
  let outImg: ImageData | null = null;

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = Math.max(1, box.width);
    h = Math.max(1, box.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Trường tính ở độ phân giải thấp (tối đa ~450 nghìn điểm) để mượt cả trên điện thoại.
    q = Math.min(0.75, Math.sqrt(450000 / (w * h)));
    fw = Math.max(1, Math.round(w * q));
    fh = Math.max(1, Math.round(h * q));
    field.width = out.width = fw;
    field.height = out.height = fh;
    outImg = octx.createImageData(fw, fh);
    dens = density * Math.min(1, Math.max(0.5, (w * h) / (1280 * 720)));
  };

  const render = () => {
    const S = Math.min(w, h);
    if (bursts.length === 0) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.globalCompositeOperation = "source-over";
    fctx.clearRect(0, 0, fw, fh);
    fctx.globalCompositeOperation = "lighter";
    for (const b of bursts) {
      const age = clock - b.t0;
      if (age < 0) continue;
      const fade = age > b.life * 0.7 ? Math.max(0, 1 - (age - b.life * 0.7) / (b.life * 0.3)) : 1;
      const thin = (1 - 0.35 * Math.min(1, age / b.life)) * Math.sqrt(fade);
      if (thin <= 0.02) continue;
      for (const p of b.ps) {
        const R = p.r * 2 * thin * q;
        if (R < 0.6) continue;
        const x = p.x * q;
        const y = p.y * q;
        if (x < -R || y < -R || x > fw + R || y > fh + R) continue;
        // Hạt kéo dài theo hướng bay: mảng nước thành sợi mảnh như nước quay chậm.
        const sp = Math.hypot(p.vx, p.vy);
        const len = 1 + Math.min(3.2, sp / (S * 0.45));
        const ang = Math.atan2(p.vy, p.vx);
        const c = Math.cos(ang);
        const s2 = Math.sin(ang);
        const sx = len;
        const sy = 1 / Math.sqrt(len);
        fctx.setTransform(c * sx, s2 * sx, -s2 * sy, c * sy, x, y);
        fctx.drawImage(sprite, -R, -R, R * 2, R * 2);
      }
    }
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    const src = fctx.getImageData(0, 0, fw, fh).data;
    const img = outImg;
    if (!img) return;
    const o = img.data;
    const lo = THRESH - RIM / 2;
    for (let y = 1; y < fh - 1; y++) {
      for (let x = 1; x < fw - 1; x++) {
        const i = (y * fw + x) * 4;
        const v = src[i + 3] / 255;
        if (v < lo - 0.04) {
          o[i + 3] = 0;
          continue;
        }
        // Viền sáng quanh mép nước.
        let rim = 1 - Math.abs(v - THRESH) / (RIM / 2 + 0.04);
        if (rim < 0) rim = 0;
        let a = rim * 0.97;
        if (v > THRESH) {
          // Lòng nước: gần trong suốt, sáng lên ở mặt hướng về nguồn sáng (trên-trái).
          const gx = src[i + 7] - src[i - 1];
          const gy = src[i + fw * 4 + 3] - src[i - fw * 4 + 3];
          const lit = Math.max(0, -(gx + gy)) / 255;
          const shade = Math.max(0, gx + gy) / 255;
          a = Math.max(a, 0.045 + Math.min(0.42, lit * 1.7) + Math.min(0.1, shade * 0.5));
        }
        if (a > 1) a = 1;
        o[i] = 232;
        o[i + 1] = 242;
        o[i + 2] = 255;
        o[i + 3] = Math.round(a * 255);
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    if (canBlur) ctx.filter = "blur(0.5px)";
    ctx.drawImage(out, 0, 0, w, h);
    if (canBlur) ctx.filter = "none";
  };

  const advance = (dt: number) => {
    const S = Math.min(w, h);
    clock += dt;
    while (clock >= nextAt) {
      bursts.push(makeBurst(PRESETS[idx % PRESETS.length], w, h, nextAt, dens, rand));
      idx++;
      count++;
      nextAt += count === 1 ? 1.4 : 2.4;
    }
    bursts = bursts.filter((b) => clock - b.t0 < b.life);
    let rest = dt;
    while (rest > 0) {
      const d = Math.min(rest, 1 / 60);
      for (const b of bursts) step(b, d, S);
      rest -= d;
    }
  };

  const loop = (t: number) => {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!document.hidden) {
      advance(dt);
      render();
    }
    raf = requestAnimationFrame(loop);
  };

  resize();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { resize(); render(); }) : null;
  ro?.observe(canvas);

  if (reduce) {
    // Khung tĩnh: một lượt bắn ở lúc xoè đẹp nhất.
    bursts = [makeBurst(PRESETS[start % PRESETS.length], w, h, 0, dens, rand)];
    const S = Math.min(w, h);
    for (let i = 0; i < 48; i++) step(bursts[0], 1 / 60, S);
    clock = 0.8;
    render();
  } else {
    raf = requestAnimationFrame(loop);
  }
  const onVis = () => { last = 0; };
  document.addEventListener("visibilitychange", onVis);
  return () => {
    cancelAnimationFrame(raf);
    ro?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
  };
}

export function WaterSplash({ className, density = 1, firstDelay = 0.15, start = 0 }: { className?: string; density?: number; firstDelay?: number; start?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return startWaterSplash(canvas, density, firstDelay, start);
  }, [density, firstDelay, start]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
