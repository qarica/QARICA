// Nước chảy thật trên ảnh sóng của QARICA (anh Vinh 26/12/2026: "Dòng nước chảy như thật mà",
// rồi "E tự tìm trên mạng đi"). Mạng của máy dựng bị chặn mọi kho video miễn phí, nên em làm nước
// chảy thật ngay trên ảnh: lúc tải ảnh, đọc hình dải nước rồi tính hướng dòng chảy ở từng điểm
// (dọc theo thân dải nước). Mỗi khung hình, vân nước bên trong trôi theo hướng đó bằng kỹ thuật
// "flow map" hai pha (hai lớp vân lệch nhau nửa chu kỳ, hoà vào nhau nên không thấy chỗ nối),
// thêm vệt sáng lấp lánh trôi theo dòng. Viền dải nước và giọt nước giữ nguyên nên hình không vỡ.
// Không phụ thuộc React để màn chờ, màn đăng nhập và bản xem trước dùng chung.

export type WaterFlowOptions = {
  src: string;
  /** Lật ngang ảnh (dải nước bên phải). */
  mirror?: boolean;
  /** Độ gợn của mặt nước, 1 là mặc định. */
  amp?: number;
  /** Phần ảnh dùng: [x, y, rộng, cao] theo tỉ lệ 0..1. */
  crop?: [number, number, number, number];
  /** Hướng chảy chung, theo toạ độ ảnh (x sang phải, y xuống dưới). */
  dir?: [number, number];
  /** Thay cho dir: nước xoáy theo chiều kim đồng hồ quanh điểm này (toạ độ ảnh 0..1). */
  swirl?: [number, number];
  /** Số chu kỳ trôi mỗi giây. */
  speed?: number;
};

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";

const FRAG = `precision mediump float;varying vec2 v;
uniform sampler2D tex;uniform sampler2D flw;uniform float t;uniform float amp;uniform float mir;uniform float spd;uniform vec4 crop;uniform vec2 isz;
vec3 S(vec2 d){return texture2D(tex,clamp(crop.xy+d*crop.zw,0.,1.)).rgb;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 uv=v;if(mir>.5)uv.x=1.-uv.x;
vec2 iu=crop.xy+uv*crop.zw;
vec4 f=texture2D(flw,clamp(iu,0.,1.));
vec2 dir=f.rg*2.-1.;float m=f.b;
float w=sin(uv.x*18.-t*1.5)*.004+sin(uv.x*7.+uv.y*5.-t*.85)*.003;
vec2 base=uv+vec2(sin(uv.y*22.+t*1.1)*.002,w)*amp;
float jit=n(iu*9.)*.6;
float ph=t*spd+jit;float p0=fract(ph),p1=fract(ph+.5);
vec2 L=dir*.07/crop.zw;
vec3 c0=S(base-L*p0),c1=S(base-L*p1);
vec3 fl=c0*(1.-abs(1.-2.*p0))+c1*(1.-abs(1.-2.*p1));
vec3 c=mix(S(base),fl,m);
vec2 P=iu*vec2(isz.x/isz.y,1.)*40.;vec2 D=dir*vec2(isz.x/isz.y,1.)*2.6;
float g0=n(P-D*p0)*n(P*2.1-D*p0*2.1+7.3),g1=n(P-D*p1+19.7)*n(P*2.1-D*p1*2.1+3.1);
float g=g0*(1.-abs(1.-2.*p0))+g1*(1.-abs(1.-2.*p1));
c+=vec3(.1,.11,.12)*smoothstep(.36,.55,g)*m*(1.-c.r*.5);
gl_FragColor=vec4(min(c,vec3(1.)),1.);}`;

/** Đọc ảnh, tính hướng dòng chảy (R,G) và độ "sâu trong lòng nước" (B) ở lưới nhỏ. */
function flowField(img: HTMLImageElement, o: WaterFlowOptions): { data: Uint8Array; w: number; h: number } | null {
  const W = 160;
  const H = Math.max(8, Math.round((W * img.naturalHeight) / img.naturalWidth));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  if (!cx) return null;
  cx.drawImage(img, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const N = W * H;
  // Độ "là nước": ảnh nền trắng, nước xanh nên kênh đỏ thấp hơn hẳn.
  let a = new Float32Array(N);
  for (let i = 0; i < N; i++) a[i] = Math.min(1, Math.max(0, (246 - px[i * 4]) / 46));
  const blur = (src: Float32Array, r: number) => {
    const tmp = new Float32Array(N);
    const out = new Float32Array(N);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let s = 0;
        let c = 0;
        for (let k = -r; k <= r; k++) {
          const xx = x + k;
          if (xx >= 0 && xx < W) {
            s += src[y * W + xx];
            c++;
          }
        }
        tmp[y * W + x] = s / c;
      }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let s = 0;
        let c = 0;
        for (let k = -r; k <= r; k++) {
          const yy = y + k;
          if (yy >= 0 && yy < H) {
            s += tmp[yy * W + x];
            c++;
          }
        }
        out[y * W + x] = s / c;
      }
    return out;
  };
  a = blur(blur(a, 2), 2);
  // Ten-xơ cấu trúc: hướng ngang qua dải nước là hướng gradient, dòng chảy vuông góc với nó.
  let jxx = new Float32Array(N);
  let jxy = new Float32Array(N);
  let jyy = new Float32Array(N);
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx = a[i + 1] - a[i - 1];
      const gy = a[i + W] - a[i - W];
      jxx[i] = gx * gx;
      jxy[i] = gx * gy;
      jyy[i] = gy * gy;
    }
  const R = Math.max(4, Math.round(W / 18));
  jxx = blur(blur(jxx, R), R);
  jxy = blur(blur(jxy, R), R);
  jyy = blur(blur(jyy, R), R);
  const inner = blur(a.map((v) => Math.max(0, (v - 0.35) / 0.65)), 3);
  const dir = o.dir ?? [1, 0];
  const data = new Uint8Array(N * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const th = 0.5 * Math.atan2(2 * jxy[i], jxx[i] - jyy[i]) + Math.PI / 2;
      let tx = Math.cos(th);
      let ty = Math.sin(th);
      // Hướng chảy: theo chiều chung, hoặc xoáy quanh một điểm.
      let rx = dir[0];
      let ry = dir[1];
      if (o.swirl) {
        const dx = x / W - o.swirl[0];
        const dy = ((y / H - o.swirl[1]) * H) / W;
        rx = -dy;
        ry = dx;
      }
      if (tx * rx + ty * ry < 0) {
        tx = -tx;
        ty = -ty;
      }
      data[i * 4] = Math.round((tx * 0.5 + 0.5) * 255);
      data[i * 4 + 1] = Math.round((ty * 0.5 + 0.5) * 255);
      data[i * 4 + 2] = Math.round(Math.min(1, inner[i] * 1.6) * 255);
      data[i * 4 + 3] = 255;
    }
  return { data, w: W, h: H };
}

/** Bắt đầu vẽ nước chảy vào canvas. Trả về hàm dừng. Không có WebGL thì không vẽ gì. */
export function startWaterFlow(canvas: HTMLCanvasElement, o: WaterFlowOptions): () => void {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false });
  if (!gl) return () => {};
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
  if (!vs || !fs || !prog) return () => {};
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const [cx, cy, cw, ch] = o.crop ?? [0, 0, 1, 1];
  const uT = gl.getUniformLocation(prog, "t");
  gl.uniform1f(gl.getUniformLocation(prog, "amp"), o.amp ?? 1);
  gl.uniform1f(gl.getUniformLocation(prog, "mir"), o.mirror ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(prog, "spd"), o.speed ?? 0.42);
  gl.uniform4f(gl.getUniformLocation(prog, "crop"), cx, cy, cw, ch);
  gl.uniform1i(gl.getUniformLocation(prog, "tex"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "flw"), 1);

  const texture = (unit: number) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };

  let raf = 0;
  let alive = true;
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
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    if (!alive) return;
    const field = flowField(img, o);
    if (!field) return;
    texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    texture(1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, field.w, field.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, field.data);
    gl.uniform2f(gl.getUniformLocation(prog, "isz"), img.naturalWidth, img.naturalHeight);
    canvas.dataset.ready = "1";
    raf = requestAnimationFrame(frame);
  };
  img.src = o.src;
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
  };
}
