"use client";

import { useEffect, useRef } from "react";

// Nước động cho màn đăng nhập và màn chờ tải QARICA.
// 26/12/2026 anh Vinh: "nước chuyển từ 2 phía xong cuộn lại hình thành logo và nền sáng hơn như nước biển".
// Mỗi chu kỳ: hai dòng nước chảy vào từ trái và phải, bị cuốn thành vòng xoáy quanh logo, vòng xoáy
// thu nhỏ lại thành vòng chữ Q, một nhánh tách ra thành nét đuôi Q; logo thật hiện lên, nước tan ra
// thành gợn sóng. Vẽ bằng canvas 2D (trường metaball: hạt mềm cộng dồn, vượt ngưỡng là nước; chỉ tô
// viền sáng và phản quang). Người dùng bật "giảm chuyển động" thì không vẽ nước, logo hiện ngay.

type P = { x: number; y: number; vx: number; vy: number; r: number; ts: number; side: 0 | 1; tail: number; off: number };
type Cycle = { t0: number; ps: P[] };
type Target = { cx: number; cy: number; size: number };

const THRESH = 0.47;
const RIM = 0.085;
// Nước cuộn thành một chữ Q lớn ôm quanh ô logo: vòng tròn ngay ngoài ô (bán kính 0,72 cạnh logo),
// nét đuôi chéo xuống bên phải (toạ độ theo mỗi trục, tỉ lệ cạnh logo).
const Q_RING = 0.72;
const Q_TAIL_A = 0.45;
const Q_TAIL_B = 1.0;

// Mốc thời gian một chu kỳ (giây).
const SPAWN = 0.45; // thời gian hai dòng nước chảy vào
// Logo hiện ra lúc ~1,6 giây (CSS .lx-logo trong login-water.css, animation-delay 1.6s).
const DISSOLVE_AT = 2.35; // nước bắt đầu tan
const DISSOLVE_FOR = 1.1;
const CYCLE_LIFE = DISSOLVE_AT + DISSOLVE_FOR;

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

function ringRadius(t: number, rq: number) {
  // Vòng xoáy lớn rồi thu nhanh về đúng vòng chữ Q (gần khít lúc ~1,8 giây).
  return rq * (1 + 1.6 * Math.exp(-Math.max(0, t - 0.6) * 2.6));
}

// tail: -1 = hạt thuộc vòng Q; 0..1 = vị trí trên nét đuôi Q; -2 = giọt văng tự do.
function makeCycle(t0: number, w: number, h: number, tg: Target, density: number, rand: () => number): Cycle {
  const rq = tg.size * Q_RING;
  const R0 = ringRadius(0.7, rq);
  const S = Math.min(w, h);
  const ps: P[] = [];
  const n = Math.round(320 * density);
  for (let side = 0 as 0 | 1; side <= 1; side = (side + 1) as 0 | 1) {
    const phase = rand() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const ts = Math.pow(rand(), 0.9) * SPAWN;
      // Trái vào ở mép dưới vòng xoáy, phải vào ở mép trên: cùng chiều quay ngược kim đồng hồ.
      const dir = side === 0 ? 1 : -1;
      const wave = Math.sin(ts * 14 + phase) * R0 * 0.22;
      const sx = side === 0 ? -0.05 * w : 1.05 * w;
      const sy = tg.cy + dir * R0 * 0.95 + wave + (rand() - 0.5) * R0 * 0.55;
      const ax = tg.cx - dir * 0.15 * R0;
      const ay = tg.cy + dir * R0 + (rand() - 0.5) * R0 * 0.35;
      const dx = ax - sx;
      const dy = ay - sy;
      const d = Math.hypot(dx, dy);
      const v = (d / 0.5) * (0.88 + rand() * 0.24);
      const r = S * (0.007 + Math.pow(rand(), 1.5) * 0.015);
      const roll = rand();
      const tail = roll < 0.14 ? rand() : roll < 0.24 ? -2 : -1;
      const spread = tail === -2 ? (rand() - 0.5) * 0.5 : (rand() - 0.5) * 0.05;
      const c = Math.cos(spread);
      const si = Math.sin(spread);
      const vx = (dx / d) * v;
      const vy = (dy / d) * v;
      ps.push({ x: sx, y: sy, vx: vx * c - vy * si, vy: vx * si + vy * c, r: tail === -2 ? r * 0.45 : r, ts, side, tail, off: (rand() - 0.5) * 0.14 });
    }
  }
  return { t0, ps };
}

function stepCycle(c: Cycle, now: number, dt: number, tg: Target) {
  const t = now - c.t0;
  const rq = tg.size * Q_RING;
  const R = ringRadius(t, rq);
  const omega = (2 * Math.PI) / 1.0; // một vòng mỗi giây, ngược kim đồng hồ
  const ta = tg.size * Q_TAIL_A;
  const tb = tg.size * Q_TAIL_B;
  const tailCap = Math.min(1, Math.max(0, (t - 1.2) / 0.5));
  const dis = t > DISSOLVE_AT ? (t - DISSOLVE_AT) / DISSOLVE_FOR : 0;
  const S = tg.size;
  for (const p of c.ps) {
    if (t < p.ts) continue;
    const age = t - p.ts;
    const dx = p.x - tg.cx;
    const dy = p.y - tg.cy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / dist;
    const uy = dy / dist;
    let ax = 0;
    let ay = 0;
    let drag = 0.5;
    if (p.tail === -2) {
      ay += S * 1.2; // giọt văng rơi nhẹ
      drag = 1.2;
    } else {
      const cap = Math.min(1, Math.max(0, (age - 0.22) / 0.35));
      if (cap > 0) {
        // Bám theo vòng xoáy: điểm đích trên vòng (lệch theo bề dày nét), vận tốc đích là vận tốc quay.
        const ang = Math.atan2(dy, dx) - omega * 0.06;
        const rr = R + p.off * rq * (R / rq);
        let txp = tg.cx + Math.cos(ang) * rr;
        let typ = tg.cy + Math.sin(ang) * rr;
        let tvx = Math.sin(ang) * rr * omega;
        let tvy = -Math.cos(ang) * rr * omega;
        if (p.tail >= 0 && tailCap > 0) {
          const f = ta + (tb - ta) * p.tail;
          const qx = tg.cx + f - p.off * rq * 0.7071;
          const qy = tg.cy + f + p.off * rq * 0.7071;
          txp = txp * (1 - tailCap) + qx * tailCap;
          typ = typ * (1 - tailCap) + qy * tailCap;
          tvx *= 1 - tailCap;
          tvy *= 1 - tailCap;
        }
        const K = 70 * cap;
        const D = 11 * cap;
        // Cộng sẵn lực hướng tâm của chuyển động tròn để vòng nước nằm đúng bán kính.
        const cen = omega * omega * rr * (p.tail >= 0 ? 1 - tailCap : 1) * cap;
        ax += (txp - p.x) * K + (tvx - p.vx) * D - Math.cos(ang) * cen;
        ay += (typ - p.y) * K + (tvy - p.vy) * D - Math.sin(ang) * cen;
        drag = 0.5 * (1 - cap);
      }
    }
    if (dis > 0) {
      // Tan ra thành gợn sóng lan ngoài.
      ax += ux * rq * 14 * dis;
      ay += uy * rq * 14 * dis;
    }
    const damp = Math.exp(-drag * dt);
    p.vx = p.vx * damp + ax * dt;
    p.vy = p.vy * damp + ay * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export type WaterFormOptions = { density?: number; firstDelay?: number; every?: number; target?: string };

// Chạy hiệu ứng trên một canvas, trả về hàm dừng. Tách khỏi React để kiểm tra/xem trước độc lập.
export function startWaterSplash(canvas: HTMLCanvasElement, opts: WaterFormOptions = {}): () => void {
  const density = opts.density ?? 1;
  const every = opts.every ?? 8;
  const ctx = canvas.getContext("2d");
  const field = document.createElement("canvas");
  const fctx = field.getContext("2d", { willReadFrequently: true });
  const out = document.createElement("canvas");
  const octx = out.getContext("2d");
  if (!ctx || !fctx || !octx) return () => {};
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  if (reduce) return () => {};
  const sprite = makeSprite();
  const canBlur = "filter" in ctx;
  const rand = seeded(20261226);
  let w = 0;
  let h = 0;
  let q = 0.5;
  let fw = 1;
  let fh = 1;
  let dens = density;
  let cycles: Cycle[] = [];
  let clock = 0;
  let nextAt = opts.firstDelay ?? 0.1;
  let raf = 0;
  let last = 0;
  let outImg: ImageData | null = null;
  const tg: Target = { cx: 0, cy: 0, size: 96 };

  const measure = () => {
    const box = canvas.getBoundingClientRect();
    const el = opts.target ? (canvas.parentElement?.closest(".lx-scene,.login-page") ?? document).querySelector<HTMLElement>(opts.target) : null;
    if (el && el.offsetWidth > 0) {
      const r = el.getBoundingClientRect();
      tg.cx = r.left + r.width / 2 - box.left;
      tg.cy = r.top + r.height / 2 - box.top;
      tg.size = el.offsetWidth;
    } else {
      tg.cx = w / 2;
      tg.cy = h / 2;
      tg.size = Math.min(w, h) * 0.18;
    }
  };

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
    dens = density * Math.min(1, Math.max(0.55, (w * h) / (1280 * 720)));
    measure();
  };

  const render = () => {
    if (cycles.length === 0) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.globalCompositeOperation = "source-over";
    fctx.clearRect(0, 0, fw, fh);
    fctx.globalCompositeOperation = "lighter";
    const S = Math.min(w, h);
    const rq = tg.size * Q_RING;
    for (const c of cycles) {
      const t = clock - c.t0;
      const R = ringRadius(t, rq);
      // Nước co lại khi vòng xoáy thu nhỏ, tan dần ở cuối.
      const condense = Math.max(0.6, Math.sqrt(R / ringRadius(0.7, rq)));
      const dis = t > DISSOLVE_AT ? Math.min(1, (t - DISSOLVE_AT) / DISSOLVE_FOR) : 0;
      const thin = condense * (1 - dis);
      if (thin <= 0.02) continue;
      // Lúc thành hình, mỗi hạt co lại để nét nước mảnh như nét chữ Q.
      const form = Math.min(1, Math.max(0, (t - 0.9) / 0.8));
      for (const p of c.ps) {
        if (t < p.ts) continue;
        const grow = Math.min(1, (t - p.ts) / 0.12);
        const fine = p.tail === -2 ? 1 : 1 - form + form * Math.min(1, (0.08 * rq) / p.r);
        const Rr = p.r * 2 * thin * grow * fine * q;
        if (Rr < 0.6) continue;
        const x = p.x * q;
        const y = p.y * q;
        if (x < -Rr * 4 || y < -Rr * 4 || x > fw + Rr * 4 || y > fh + Rr * 4) continue;
        const sp = Math.hypot(p.vx, p.vy);
        const len = 1 + Math.min(3, sp / (S * 0.5));
        const ang = Math.atan2(p.vy, p.vx);
        const co = Math.cos(ang);
        const si = Math.sin(ang);
        const sy = 1 / Math.sqrt(len);
        fctx.setTransform(co * len, si * len, -si * sy, co * sy, x, y);
        fctx.drawImage(sprite, -Rr, -Rr, Rr * 2, Rr * 2);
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
        let rim = 1 - Math.abs(v - THRESH) / (RIM / 2 + 0.04);
        if (rim < 0) rim = 0;
        let a = rim * 0.97;
        if (v > THRESH) {
          const gx = src[i + 7] - src[i - 1];
          const gy = src[i + fw * 4 + 3] - src[i - fw * 4 + 3];
          const lit = Math.max(0, -(gx + gy)) / 255;
          const shade = Math.max(0, gx + gy) / 255;
          a = Math.max(a, 0.08 + Math.min(0.45, lit * 1.8) + Math.min(0.1, shade * 0.5));
        }
        if (a > 1) a = 1;
        o[i] = 240;
        o[i + 1] = 248;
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
    measure();
    clock += dt;
    while (clock >= nextAt) {
      cycles.push(makeCycle(nextAt, w, h, tg, dens, rand));
      nextAt += every;
    }
    cycles = cycles.filter((c) => clock - c.t0 < CYCLE_LIFE);
    let rest = dt;
    const t1 = clock - dt;
    let tt = t1;
    while (rest > 0) {
      const d = Math.min(rest, 1 / 60);
      tt += d;
      for (const c of cycles) stepCycle(c, tt, d, tg);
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
  raf = requestAnimationFrame(loop);
  const onVis = () => { last = 0; };
  document.addEventListener("visibilitychange", onVis);
  return () => {
    cancelAnimationFrame(raf);
    ro?.disconnect();
    document.removeEventListener("visibilitychange", onVis);
  };
}

export function WaterSplash({ className, density = 1, firstDelay = 0.1, every = 8, target }: { className?: string } & WaterFormOptions) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    return startWaterSplash(canvas, { density, firstDelay, every, target });
  }, [density, firstDelay, every, target]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
