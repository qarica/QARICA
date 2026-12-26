"use client";

import { useEffect, useRef } from "react";

// Làm mặt nước trong ảnh sóng chảy thật (anh Vinh 26/12/2026: "Dòng nước đơ"): vẽ ảnh bằng WebGL,
// uốn toạ độ ảnh theo các sóng sin chạy dọc dải nước và cho vệt sáng trôi theo, nên nước gợn và
// chảy về phía logo thay vì đứng yên. Máy không có WebGL, hoặc người dùng bật giảm chuyển động,
// thì giữ ảnh tĩnh nền CSS bên dưới (canvas không vẽ gì).
const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision mediump float;varying vec2 v;uniform sampler2D tex;uniform float t;uniform float amp;uniform float mir;uniform vec4 crop;
void main(){vec2 uv=v;if(mir>.5)uv.x=1.-uv.x;
float w=sin(uv.x*18.-t*1.5)*.006+sin(uv.x*7.+uv.y*5.-t*.85)*.005;
float w2=sin(uv.y*22.+t*1.1)*.003+sin(uv.x*11.-t*1.9)*.002;
vec2 d=crop.xy+(uv+vec2(w2,w)*amp)*crop.zw;
vec4 c=texture2D(tex,clamp(d,0.,1.));
float s=sin(uv.x*26.-t*2.+uv.y*9.)*.5+.5;
c.rgb=mix(c.rgb,min(c.rgb*1.07,vec3(1.)),s*.6*(1.-c.r));
gl_FragColor=vec4(c.rgb,1.);}`;

export function WaterFlow({ src, mirror = false, amp = 1, crop = [0, 0, 1, 1], className }: { src: string; mirror?: boolean; amp?: number; crop?: [number, number, number, number]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [cx, cy, cw, ch] = crop;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false });
    if (!gl) return;
    const sh = (type: number, code: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT);
    const fs = sh(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "t");
    gl.uniform1f(gl.getUniformLocation(prog, "amp"), amp);
    gl.uniform1f(gl.getUniformLocation(prog, "mir"), mirror ? 1 : 0);
    gl.uniform4f(gl.getUniformLocation(prog, "crop"), cx, cy, cw, ch);

    let raf = 0;
    let alive = true;
    const img = new Image();
    img.decoding = "async";
    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const t0 = performance.now();
    const frame = (now: number) => {
      if (!alive) return;
      if (!document.hidden) {
        resize();
        gl.uniform1f(uT, (now - t0) / 1000);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      raf = requestAnimationFrame(frame);
    };
    img.onload = () => {
      if (!alive) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      canvas.dataset.ready = "1";
      raf = requestAnimationFrame(frame);
    };
    img.src = src;
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [src, mirror, amp, cx, cy, cw, ch]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
